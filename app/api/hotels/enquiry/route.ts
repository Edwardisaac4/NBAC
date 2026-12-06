import { NextResponse } from 'next/server'
import crypto from 'crypto'
import { sendEmail } from '@/lib/resend'
import {
  SENDERS,
  hotelEnquiryAlert,
  hotelEnquiryReceivedEmail,
  sendTeamAlert,
} from '@/lib/form-emails'
import {
  TRAVEL_DESK_EMAIL,
  enquiryProblem,
  type HotelEnquiry,
  type Occupancy,
} from '@/lib/hotels'

/**
 * POST /api/hotels/enquiry: a partner-hotel reservation enquiry from /hotels.
 *
 * Emails the enquiry to the travel desk, then a copy to the guest. Nothing is
 * stored, so the request only succeeds once the travel desk email has been
 * accepted for delivery; if it is not, the guest is told and can email the
 * desk instead.
 *
 * TRAVEL_ALERT_EMAIL overrides the desk inbox, for testing before
 * travel@nbac.com.ng exists. Leave it unset in production.
 */

function travelDeskInbox(): string {
  return process.env.TRAVEL_ALERT_EMAIL?.trim() || TRAVEL_DESK_EMAIL
}

// In-memory rate limiting: max 5 sent enquiries per 15 minutes per IP
const rateLimitMap = new Map<string, { count: number; resetTime: number }>()
const RATE_LIMIT_MAP_MAX = 1000

function isRateLimited(ip: string, limit = 5, windowMs = 15 * 60 * 1000): boolean {
  const now = Date.now()

  if (rateLimitMap.size >= RATE_LIMIT_MAP_MAX) {
    for (const [key, record] of rateLimitMap) {
      if (now > record.resetTime) rateLimitMap.delete(key)
    }
  }

  const record = rateLimitMap.get(ip)
  if (!record || now > record.resetTime) {
    rateLimitMap.set(ip, { count: 1, resetTime: now + windowMs })
    return false
  }
  if (record.count >= limit) return true
  record.count += 1
  return false
}

function generateReference(): string {
  return `NBAC27-HOTEL-${crypto.randomInt(100000, 999999)}`
}

/** A form field as a trimmed string; anything that is not a string is empty. */
function field(body: Record<string, unknown>, key: string): string {
  const value = body[key]
  return typeof value === 'string' ? value.trim() : ''
}

export async function POST(request: Request) {
  let body: Record<string, unknown>
  try {
    const parsed: unknown = await request.json()
    if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) throw new Error('not an object')
    body = parsed as Record<string, unknown>
  } catch {
    return NextResponse.json({ error: 'Invalid request.' }, { status: 400 })
  }

  const enquiry: HotelEnquiry = {
    fullName: field(body, 'fullName'),
    organisation: field(body, 'organisation'),
    email: field(body, 'email'),
    phone: field(body, 'phone'),
    hotelId: field(body, 'hotelId'),
    roomType: field(body, 'roomType'),
    checkIn: field(body, 'checkIn'),
    checkOut: field(body, 'checkOut'),
    rooms: field(body, 'rooms'),
    delegates: field(body, 'delegates'),
    occupancy: field(body, 'occupancy') as Occupancy,
    guestNames: field(body, 'guestNames'),
    specialRequests: field(body, 'specialRequests'),
  }

  const problem = enquiryProblem(enquiry)
  if (problem) return NextResponse.json({ error: problem }, { status: 400 })

  // Counted only for enquiries that will send email, so a delegate fixing a
  // typo is not locked out. The first x-forwarded-for value is safe to key on
  // because Vercel, the outermost proxy, replaces any caller-sent header with
  // the address it accepted the connection from. Revisit if a CDN goes in front.
  const ip = request.headers.get('x-forwarded-for')?.split(',')[0]?.trim() || 'unknown-ip'
  if (isRateLimited(ip)) {
    return NextResponse.json(
      { error: 'Too many enquiries from this connection. Please try again in a few minutes.' },
      { status: 429 },
    )
  }

  const reference = generateReference()
  const deskInbox = travelDeskInbox()

  const deskResult = await sendTeamAlert(hotelEnquiryAlert({ reference, enquiry }, deskInbox))
  if (!deskResult.success) {
    console.error(`[Hotel enquiry] ${reference} not sent to the travel desk:`, deskResult.error)
    return NextResponse.json(
      {
        error: `We couldn't send your enquiry just now. Please try again, or email it to ${TRAVEL_DESK_EMAIL}.`,
        fallback: 'email',
      },
      { status: 502 },
    )
  }

  const copy = hotelEnquiryReceivedEmail({ reference, enquiry })
  const guestResult = await sendEmail({
    to: enquiry.email,
    subject: copy.subject,
    html: copy.html,
    text: copy.text,
    fromName: SENDERS.travel,
    // Replies to the guest's copy go to the desk handling the booking.
    replyTo: deskInbox,
    tags: [{ name: 'type', value: 'hotel_enquiry_received' }],
    logContext: 'hotel-enquiry-guest',
  })
  if (!guestResult.success) {
    console.warn(`[Hotel enquiry] ${reference} guest copy failed:`, guestResult.error)
  }

  return NextResponse.json({ reference, confirmationSent: guestResult.success })
}
