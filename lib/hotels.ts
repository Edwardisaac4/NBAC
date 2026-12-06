/**
 * Partner hotels for /hotels: the room rates the NBAC travel desk has agreed
 * with each hotel, and the rules for a delegate's reservation enquiry, shared
 * by the form and app/api/hotels/enquiry.
 *
 * Rates are in naira, per room, per night, exactly as each hotel quoted them.
 * The terms differ per hotel (one includes taxes, one adds them), so every
 * hotel carries its own terms list rather than a shared footnote.
 *
 * To add a hotel, append to PARTNER_HOTELS and put its photos in
 * public/images/hotels/. Photos are the hotels' own; do not edit them.
 *
 * Kept free of server-only imports (lib/pricing pulls in crypto) so the
 * enquiry form can use it in the browser.
 */

/** Public mailbox of the NBAC travel desk (a cPanel inbox on nbac.com.ng). */
export const TRAVEL_DESK_EMAIL = 'travel@nbac.com.ng'

/**
 * Stay pre-filled in the enquiry form: the night before the conference
 * through the morning after it.
 */
export const DEFAULT_STAY = { checkIn: '2027-05-04', checkOut: '2027-05-07' } as const

export interface HotelRoom {
  name: string
  /** Naira, per room, per night. */
  rate: number
  photo: string
}

export interface PartnerHotel {
  id: string
  name: string
  address: string
  /** Short label on the card's photo, e.g. a booking code or how to book. */
  bookingNote: string
  exteriorPhoto: string
  rooms: HotelRoom[]
  terms: string[]
  /** Set when the hotel also takes NBAC bookings directly by email. */
  directBooking?: { email: string; instruction: string }
  /** Set when the hotel offers an online booking page with the NBAC rate. */
  bookingUrl?: string
}

export const PARTNER_HOTELS: PartnerHotel[] = [
  {
    id: 'radisson-blu-ikeja',
    name: 'Radisson Blu Hotel, Lagos Ikeja',
    address: '38/40 Isaac John Street, Ikeja GRA, Lagos',
    bookingNote: 'Booking code: NBAC 2027',
    exteriorPhoto: '/images/hotels/rb-exterior.jpg',
    rooms: [
      { name: 'Superior Room', rate: 350_000, photo: '/images/hotels/rb-superior.jpg' },
      { name: 'Executive Room', rate: 500_000, photo: '/images/hotels/rb-executive.jpg' },
      { name: 'Junior Suite', rate: 620_000, photo: '/images/hotels/rb-junior.jpg' },
      { name: 'One Bedroom Loft', rate: 700_000, photo: '/images/hotels/rb-loft.jpg' },
    ],
    terms: [
      'Rates for single occupancy; add ₦35,000 for double occupancy',
      'Breakfast, Wi-Fi and parking included',
      'VAT, state tax and service charge included',
      'Book by 5 March 2027; full payment once the hotel confirms availability',
    ],
    directBooking: {
      email: 'reservations.ikeja@radissonblu.com',
      instruction: 'use “NBAC 2027” as the email subject',
    },
  },
  {
    id: 'silkwood-ikeja',
    name: 'Silkwood Hotel Ikeja',
    address: '261 Sobo Arobiodu Street, Ikeja GRA, Lagos (formerly BON Hotel Ikeja Residence)',
    bookingNote: 'Booked through the NBAC travel desk',
    exteriorPhoto: '/images/hotels/sw-exterior.jpg',
    rooms: [
      { name: 'Classic Room', rate: 191_250, photo: '/images/hotels/sw-classic.jpg' },
      { name: 'Deluxe Room', rate: 199_750, photo: '/images/hotels/sw-deluxe.jpg' },
      { name: 'Executive Suite', rate: 399_500, photo: '/images/hotels/sw-executive.jpg' },
    ],
    terms: [
      'Bed and breakfast for one guest',
      'Plus 7.5% VAT, 5% Lagos State consumption tax and 10% service charge',
      'Double occupancy: add 50% of the room rate',
      'Full payment upfront; changes up to 48 hours before arrival',
    ],
  },
]

/** Hotel select value for a delegate with no preference. */
export const ANY_HOTEL = 'any'
export const ANY_HOTEL_LABEL = 'No preference: please advise'
const ANY_HOTEL_ROOM = 'Best available NBAC rate'

export function findHotel(id: string): PartnerHotel | undefined {
  return PARTNER_HOTELS.find((h) => h.id === id)
}

/** Room types offered in the enquiry form for the chosen hotel. */
export function roomOptions(hotelId: string): string[] {
  return findHotel(hotelId)?.rooms.map((r) => r.name) ?? [ANY_HOTEL_ROOM]
}

export function lowestRate(hotel: PartnerHotel): number {
  return Math.min(...hotel.rooms.map((r) => r.rate))
}

export function formatNaira(value: number): string {
  return new Intl.NumberFormat('en-NG', {
    style: 'currency',
    currency: 'NGN',
    minimumFractionDigits: 0,
    maximumFractionDigits: 0,
  }).format(value)
}

// ─── Enquiry ────────────────────────────────────────────────────────

export const OCCUPANCIES = ['Single', 'Double'] as const
export type Occupancy = (typeof OCCUPANCIES)[number]

/** Longest each text field may be. The form's maxLength attributes match. */
export const ENQUIRY_LIMITS = {
  fullName: 100,
  organisation: 200,
  email: 254,
  phone: 30,
  guestNames: 500,
  specialRequests: 2000,
} as const

const LIMIT_LABELS: Record<keyof typeof ENQUIRY_LIMITS, string> = {
  fullName: 'Full name',
  organisation: 'Organisation',
  email: 'Email',
  phone: 'Phone / WhatsApp',
  guestNames: 'Guest names',
  specialRequests: 'Special requests',
}

/** Bigger bookings than these go to the travel desk by email. */
const MAX_ROOMS = 50
const MAX_NIGHTS = 60

export interface HotelEnquiry {
  fullName: string
  organisation: string
  email: string
  phone: string
  hotelId: string
  roomType: string
  /** YYYY-MM-DD, as a date input gives it. */
  checkIn: string
  checkOut: string
  rooms: string
  delegates: string
  occupancy: Occupancy
  guestNames: string
  specialRequests: string
}

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

/**
 * YYYY-MM-DD as a UTC day number, or null if it is not a real date. Parsed
 * by hand: new Date('2027-05-04') is UTC but new Date('2027-05-04T00:00') is
 * local time, and mixing the two across a clock change gives a night count
 * that is off by one.
 */
function dayNumber(value: string): number | null {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value)
  if (!m) return null
  const year = Number(m[1])
  const month = Number(m[2]) - 1
  const day = Number(m[3])
  const date = new Date(Date.UTC(year, month, day))
  // Date.UTC rolls an impossible date over (31 February becomes 3 March), so
  // the API would otherwise accept it and count the wrong nights.
  if (date.getUTCFullYear() !== year || date.getUTCMonth() !== month || date.getUTCDate() !== day) {
    return null
  }
  return date.getTime() / 86_400_000
}

/** Nights between check-in and check-out, or null if either date is missing. */
export function stayNights(checkIn: string, checkOut: string): number | null {
  const a = dayNumber(checkIn)
  const b = dayNumber(checkOut)
  return a === null || b === null ? null : b - a
}

/** "4 May 2027". Falls back to the raw value if it is not a date. */
export function formatStayDate(value: string): string {
  const day = dayNumber(value)
  if (day === null) return value
  return new Intl.DateTimeFormat('en-GB', {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
    timeZone: 'UTC',
  }).format(new Date(day * 86_400_000))
}

/**
 * First problem with the enquiry, in words a delegate can act on, or null.
 * The form checks this before sending and the API checks it again, so the
 * list and limits only need changing here.
 */
export function enquiryProblem(e: HotelEnquiry): string | null {
  const required = [e.fullName, e.email, e.hotelId, e.checkIn, e.checkOut, e.rooms]
  if (required.some((v) => !v.trim())) return 'Please fill in the fields marked *.'
  for (const key of Object.keys(ENQUIRY_LIMITS) as (keyof typeof ENQUIRY_LIMITS)[]) {
    if (e[key].length > ENQUIRY_LIMITS[key]) {
      return `${LIMIT_LABELS[key]} is too long (${ENQUIRY_LIMITS[key]} characters at most).`
    }
  }
  if (!EMAIL_RE.test(e.email.trim())) return 'Please enter a valid email address.'
  if (e.hotelId !== ANY_HOTEL && !findHotel(e.hotelId)) return 'Please choose a hotel from the list.'
  if (!roomOptions(e.hotelId).includes(e.roomType)) return 'Please choose a room type from the list.'
  if (!(OCCUPANCIES as readonly string[]).includes(e.occupancy)) return 'Please choose single or double occupancy.'
  const nights = stayNights(e.checkIn, e.checkOut)
  if (nights === null || nights < 1) return 'Check-out must be after check-in.'
  if (nights > MAX_NIGHTS) {
    return `For stays longer than ${MAX_NIGHTS} nights, please email the travel desk directly.`
  }
  if (!isPositiveInteger(e.rooms)) return 'Please enter at least one room, as a whole number.'
  if (Number(e.rooms) > MAX_ROOMS) {
    return `For more than ${MAX_ROOMS} rooms, please email the travel desk directly.`
  }
  if (e.delegates.trim() && !isPositiveInteger(e.delegates)) {
    return 'Please enter the number of delegates as a whole number of at least 1, or leave it blank.'
  }
  return null
}

/** True for a whole number of 1 or more; false for 1.5, Infinity, 0 or text. */
function isPositiveInteger(value: string): boolean {
  const n = Number(value.trim())
  return Number.isInteger(n) && n >= 1
}

/**
 * Subject and plain-text body of the enquiry, for the fallback the form offers
 * when the site cannot send it: the delegate emails it from their own mail app.
 */
export function composeEnquiry(e: HotelEnquiry): { subject: string; body: string } {
  const hotelName = findHotel(e.hotelId)?.name ?? ANY_HOTEL_LABEL
  const nights = stayNights(e.checkIn, e.checkOut) ?? 0
  const or = (v: string) => v.trim() || '-'

  const subject = `NBAC 2027 Reservation Enquiry – ${hotelName} – ${e.fullName.trim()}`
  const body = [
    'Dear NBAC Travel Desk,',
    '',
    'Please reserve accommodation for NBAC 2027 at the NBAC rate, with the details below.',
    '',
    `Full name: ${e.fullName.trim()}`,
    `Organisation: ${or(e.organisation)}`,
    `Email: ${e.email.trim()}`,
    `Phone / WhatsApp: ${or(e.phone)}`,
    `Hotel: ${hotelName}`,
    `Room type: ${e.roomType}`,
    `Check-in: ${formatStayDate(e.checkIn)}`,
    `Check-out: ${formatStayDate(e.checkOut)} (${nights} night${nights === 1 ? '' : 's'})`,
    `Number of rooms: ${e.rooms}`,
    `Number of delegates: ${or(e.delegates)}`,
    `Occupancy: ${e.occupancy}`,
    `Guest names: ${or(e.guestNames)}`,
    `Special requests: ${or(e.specialRequests)}`,
    '',
    'Thank you.',
  ].join('\n')

  return { subject, body }
}

export function enquiryMailto(e: HotelEnquiry): string {
  const { subject, body } = composeEnquiry(e)
  return `mailto:${TRAVEL_DESK_EMAIL}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`
}
