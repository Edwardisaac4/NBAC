'use client'

import { useEffect, useRef, useState, type RefObject } from 'react'
import { AlertCircle, Check, CheckCircle2, Mail, Send } from 'lucide-react'
import {
  ANY_HOTEL,
  ANY_HOTEL_LABEL,
  DEFAULT_STAY,
  ENQUIRY_LIMITS,
  OCCUPANCIES,
  PARTNER_HOTELS,
  TRAVEL_DESK_EMAIL,
  enquiryMailto,
  enquiryProblem,
  findHotel,
  formatStayDate,
  roomOptions,
  stayNights,
  type HotelEnquiry,
  type Occupancy,
} from '@/lib/hotels'

// 16px type on mobile keeps iOS from zooming the page in on focus
const inputClass =
  'w-full bg-[#0b0f10] border border-nbac-border focus:border-nbac-gold rounded-lg px-4 py-3 text-base sm:text-sm text-nbac-text focus:outline-none transition-colors'
const labelClass =
  'block text-xs font-semibold uppercase tracking-wider text-nbac-muted mb-1.5'

interface HotelEnquiryFormProps {
  /** Controlled by the page so "Enquire about this hotel" on a card can set it. */
  hotelId: string
  onHotelChange: (hotelId: string) => void
  nameInputRef?: RefObject<HTMLInputElement | null>
}

/** offerEmail: the problem was on our side, so offer the mail-app route. */
type FormError = { text: string; offerEmail: boolean } | null
type Sent = { reference: string; confirmationSent: boolean; enquiry: HotelEnquiry }

/**
 * Reservation enquiry for a partner hotel. Sending it emails the travel desk
 * (see app/api/hotels/enquiry), then shows a confirmation with the reference.
 * If the site cannot send it, the delegate can email it from their own mail
 * app instead, already written out.
 */
export function HotelEnquiryForm({ hotelId, onHotelChange, nameInputRef }: HotelEnquiryFormProps) {
  const [fullName, setFullName] = useState('')
  const [organisation, setOrganisation] = useState('')
  const [email, setEmail] = useState('')
  const [phone, setPhone] = useState('')
  const [roomChoice, setRoomChoice] = useState('')
  const [checkIn, setCheckIn] = useState<string>(DEFAULT_STAY.checkIn)
  const [checkOut, setCheckOut] = useState<string>(DEFAULT_STAY.checkOut)
  const [rooms, setRooms] = useState('1')
  const [delegates, setDelegates] = useState('1')
  const [occupancy, setOccupancy] = useState<Occupancy>('Single')
  const [guestNames, setGuestNames] = useState('')
  const [specialRequests, setSpecialRequests] = useState('')

  const [sending, setSending] = useState(false)
  const [error, setError] = useState<FormError>(null)
  const [sent, setSent] = useState<Sent | null>(null)
  const sentRef = useRef<HTMLDivElement>(null)
  const errorRef = useRef<HTMLDivElement>(null)

  // The room list depends on the hotel, which a card can change from outside
  // the form, so the choice is kept only while it still belongs to that hotel.
  const roomList = roomOptions(hotelId)
  const roomType = roomList.includes(roomChoice) ? roomChoice : roomList[0]

  const enquiry: HotelEnquiry = {
    fullName, organisation, email, phone, hotelId, roomType,
    checkIn, checkOut, rooms, delegates, occupancy, guestNames, specialRequests,
  }

  // Bring the confirmation into view and move focus to it, so screen readers
  // announce it and keyboard users continue from there.
  useEffect(() => {
    if (!sent || !sentRef.current) return
    const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    sentRef.current.scrollIntoView({ behavior: reduceMotion ? 'auto' : 'smooth', block: 'start' })
    sentRef.current.focus({ preventScroll: true })
  }, [sent])

  // The message sits under the send button and can open below the fold.
  useEffect(() => {
    if (!error || !errorRef.current) return
    const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    errorRef.current.scrollIntoView({ behavior: reduceMotion ? 'auto' : 'smooth', block: 'nearest' })
  }, [error])

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (sending) return

    const problem = enquiryProblem(enquiry)
    if (problem) {
      setError({ text: problem, offerEmail: false })
      return
    }

    setError(null)
    setSending(true)
    try {
      const res = await fetch('/api/hotels/enquiry', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(enquiry),
      })
      const data = await res.json().catch(() => ({}))

      if (!res.ok || typeof data.reference !== 'string') {
        setError({
          text: data.error || `We couldn't send your enquiry just now. Please try again, or email it to ${TRAVEL_DESK_EMAIL}.`,
          // A 400 is something the delegate can fix in the form.
          offerEmail: res.status !== 400,
        })
        return
      }

      setSent({ reference: data.reference, confirmationSent: data.confirmationSent === true, enquiry })
    } catch {
      setError({
        text: `We couldn't reach our server. Check your connection and try again, or email your enquiry to ${TRAVEL_DESK_EMAIL}.`,
        offerEmail: true,
      })
    } finally {
      setSending(false)
    }
  }

  // Keeps the contact details for a second enquiry (another hotel, or rooms
  // for colleagues) and clears what is specific to the last one.
  const startAnother = () => {
    setGuestNames('')
    setSpecialRequests('')
    setSent(null)
  }

  if (sent) {
    return <EnquirySent sent={sent} containerRef={sentRef} onSendAnother={startAnother} />
  }

  return (
    <form onSubmit={handleSubmit} noValidate className="grid grid-cols-1 sm:grid-cols-2 gap-x-4 gap-y-5">
      <div>
        <label htmlFor="enq-name" className={labelClass}>Full name *</label>
        <input
          ref={nameInputRef}
          id="enq-name"
          type="text"
          required
          autoComplete="name"
          maxLength={ENQUIRY_LIMITS.fullName}
          value={fullName}
          onChange={(e) => setFullName(e.target.value)}
          className={inputClass}
        />
      </div>

      <div>
        <label htmlFor="enq-org" className={labelClass}>Organisation</label>
        <input
          id="enq-org"
          type="text"
          autoComplete="organization"
          maxLength={ENQUIRY_LIMITS.organisation}
          value={organisation}
          onChange={(e) => setOrganisation(e.target.value)}
          className={inputClass}
        />
      </div>

      <div>
        <label htmlFor="enq-email" className={labelClass}>Email *</label>
        <input
          id="enq-email"
          type="email"
          required
          autoComplete="email"
          maxLength={ENQUIRY_LIMITS.email}
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          className={inputClass}
        />
      </div>

      <div>
        <label htmlFor="enq-phone" className={labelClass}>Phone / WhatsApp</label>
        <input
          id="enq-phone"
          type="tel"
          autoComplete="tel"
          maxLength={ENQUIRY_LIMITS.phone}
          value={phone}
          onChange={(e) => setPhone(e.target.value)}
          className={inputClass}
        />
      </div>

      <div>
        <label htmlFor="enq-hotel" className={labelClass}>Hotel *</label>
        <select
          id="enq-hotel"
          required
          value={hotelId}
          onChange={(e) => onHotelChange(e.target.value)}
          className={inputClass}
        >
          {PARTNER_HOTELS.map((h) => (
            <option key={h.id} value={h.id}>{h.name}</option>
          ))}
          <option value={ANY_HOTEL}>{ANY_HOTEL_LABEL}</option>
        </select>
      </div>

      <div>
        <label htmlFor="enq-room" className={labelClass}>Room type</label>
        <select
          id="enq-room"
          value={roomType}
          onChange={(e) => setRoomChoice(e.target.value)}
          className={inputClass}
        >
          {roomList.map((r) => (
            <option key={r} value={r}>{r}</option>
          ))}
        </select>
      </div>

      <div>
        <label htmlFor="enq-checkin" className={labelClass}>Check-in *</label>
        <input
          id="enq-checkin"
          type="date"
          required
          value={checkIn}
          onChange={(e) => setCheckIn(e.target.value)}
          className={inputClass}
        />
      </div>

      <div>
        <label htmlFor="enq-checkout" className={labelClass}>Check-out *</label>
        <input
          id="enq-checkout"
          type="date"
          required
          min={checkIn || undefined}
          value={checkOut}
          onChange={(e) => setCheckOut(e.target.value)}
          className={inputClass}
        />
      </div>

      <div>
        <label htmlFor="enq-rooms" className={labelClass}>Number of rooms *</label>
        <input
          id="enq-rooms"
          type="number"
          required
          min={1}
          step={1}
          inputMode="numeric"
          value={rooms}
          onChange={(e) => setRooms(e.target.value)}
          className={inputClass}
        />
      </div>

      <div>
        <label htmlFor="enq-delegates" className={labelClass}>Number of delegates</label>
        <input
          id="enq-delegates"
          type="number"
          min={1}
          step={1}
          inputMode="numeric"
          value={delegates}
          onChange={(e) => setDelegates(e.target.value)}
          className={inputClass}
        />
      </div>

      <div>
        <span id="enq-occupancy" className={labelClass}>Occupancy</span>
        <div role="radiogroup" aria-labelledby="enq-occupancy" className="grid grid-cols-2 gap-2.5">
          {OCCUPANCIES.map((option) => {
            const isSelected = occupancy === option
            return (
              <label
                key={option}
                className={`cursor-pointer rounded-lg px-3 py-3 border text-xs font-medium transition-all flex items-center justify-between gap-2 has-[:focus-visible]:ring-2 has-[:focus-visible]:ring-nbac-gold/70 ${
                  isSelected
                    ? 'bg-nbac-panel border-nbac-gold text-nbac-gold-light ring-1 ring-nbac-gold/50'
                    : 'bg-nbac-panel/30 border-nbac-border/60 text-nbac-body hover:border-nbac-border hover:bg-nbac-panel/60'
                }`}
              >
                <input
                  type="radio"
                  name="occupancy"
                  value={option}
                  checked={isSelected}
                  onChange={() => setOccupancy(option)}
                  className="sr-only"
                />
                <span>{option}</span>
                {isSelected && <Check className="w-3.5 h-3.5 shrink-0 text-nbac-gold" aria-hidden="true" />}
              </label>
            )
          })}
        </div>
      </div>

      <div>
        <label htmlFor="enq-guests" className={labelClass}>Guest names</label>
        <input
          id="enq-guests"
          type="text"
          maxLength={ENQUIRY_LIMITS.guestNames}
          value={guestNames}
          onChange={(e) => setGuestNames(e.target.value)}
          placeholder="If different from yours"
          className={inputClass}
        />
      </div>

      <div className="sm:col-span-2">
        <label htmlFor="enq-requests" className={labelClass}>Special requests</label>
        <textarea
          id="enq-requests"
          rows={4}
          maxLength={ENQUIRY_LIMITS.specialRequests}
          value={specialRequests}
          onChange={(e) => setSpecialRequests(e.target.value)}
          placeholder="Airport pickup, late arrival, accessibility needs..."
          className={`${inputClass} leading-relaxed`}
        />
      </div>

      <div className="sm:col-span-2 pt-2">
        <button
          type="submit"
          disabled={sending}
          className="w-full sm:w-auto justify-center bg-nbac-emerald hover:bg-nbac-emerald-dark disabled:opacity-60 text-white font-sans font-bold text-xs uppercase tracking-widest px-10 py-4 rounded-full transition-colors flex items-center gap-2 shadow-lg shadow-nbac-emerald/20 cursor-pointer disabled:cursor-wait"
        >
          {sending ? (
            <>
              <span aria-hidden="true" className="w-4 h-4 rounded-full border-2 border-white border-t-transparent animate-spin" />
              Sending…
            </>
          ) : (
            <>
              Send enquiry
              <Send size={14} aria-hidden="true" />
            </>
          )}
        </button>
        <p className="mt-3 text-xs text-nbac-muted font-light">
          Your enquiry goes to the NBAC travel desk at {TRAVEL_DESK_EMAIL}, and we email you a copy.
        </p>

        {/* Always mounted, so screen readers announce each new message */}
        <div aria-live="polite">
          {error && (
            <div ref={errorRef} className="mt-4 p-4 rounded-lg text-xs bg-red-500/10 border border-red-500/30 text-red-400 flex items-start gap-2">
              <AlertCircle className="w-4 h-4 shrink-0" aria-hidden="true" />
              <div className="space-y-2">
                <p>{error.text}</p>
                {error.offerEmail && (
                  <a
                    href={enquiryMailto(enquiry)}
                    className="inline-flex items-center gap-1.5 font-semibold text-nbac-text underline underline-offset-2 hover:text-nbac-gold"
                  >
                    <Mail size={12} aria-hidden="true" />
                    Email it from your mail app instead
                  </a>
                )}
              </div>
            </div>
          )}
        </div>
      </div>
    </form>
  )
}

/** Confirmation shown in place of the form once the travel desk has the enquiry. */
function EnquirySent({
  sent,
  containerRef,
  onSendAnother,
}: {
  sent: Sent
  containerRef: RefObject<HTMLDivElement | null>
  onSendAnother: () => void
}) {
  const { reference, confirmationSent, enquiry: e } = sent
  const nights = stayNights(e.checkIn, e.checkOut) ?? 0
  const details: [string, string][] = [
    ['Hotel', findHotel(e.hotelId)?.name ?? ANY_HOTEL_LABEL],
    ['Room type', e.roomType],
    ['Stay', `${formatStayDate(e.checkIn)} to ${formatStayDate(e.checkOut)} (${nights} night${nights === 1 ? '' : 's'})`],
    ['Rooms', e.rooms],
    ['Occupancy', e.occupancy],
  ]

  return (
    <div
      ref={containerRef}
      tabIndex={-1}
      role="status"
      aria-labelledby="enquiry-sent-heading"
      className="scroll-mt-28 space-y-6 focus:outline-none animate-in fade-in slide-in-from-bottom-2 duration-500 motion-reduce:animate-none"
    >
      <div className="flex flex-col sm:flex-row items-start gap-4">
        <span className="w-14 h-14 shrink-0 rounded-full bg-nbac-emerald/15 border border-nbac-emerald/40 flex items-center justify-center">
          <CheckCircle2 className="w-7 h-7 text-nbac-emerald-light" aria-hidden="true" />
        </span>
        <div>
          <h3 id="enquiry-sent-heading" className="font-display text-2xl md:text-3xl font-bold text-nbac-text">
            Enquiry sent
          </h3>
          <p className="mt-2 text-sm md:text-base text-nbac-body leading-relaxed">
            Your reservation enquiry has been sent to the NBAC travel desk at{' '}
            <a
              href={`mailto:${TRAVEL_DESK_EMAIL}`}
              className="font-semibold text-nbac-emerald-light hover:underline wrap-anywhere"
            >
              {TRAVEL_DESK_EMAIL}
            </a>
            .
          </p>
        </div>
      </div>

      <dl className="rounded-xl border border-nbac-border bg-[#0b0f10]/60 px-5 divide-y divide-nbac-border text-sm">
        <div className="flex justify-between gap-6 py-3">
          <dt className="text-nbac-muted">Reference</dt>
          <dd className="font-mono font-semibold text-nbac-gold">{reference}</dd>
        </div>
        {details.map(([label, value]) => (
          <div key={label} className="flex justify-between gap-6 py-3">
            <dt className="text-nbac-muted shrink-0">{label}</dt>
            <dd className="text-nbac-text font-medium text-right">{value}</dd>
          </div>
        ))}
      </dl>

      <p className="text-sm text-nbac-body leading-relaxed">
        {confirmationSent ? (
          <>
            We have emailed a copy to <strong className="text-nbac-text wrap-anywhere">{e.email}</strong>. If you
            can&apos;t see it, check your spam folder.
          </>
        ) : (
          <>
            We couldn&apos;t email you a copy, so please note your reference. The travel desk has your enquiry
            and will reply to <strong className="text-nbac-text wrap-anywhere">{e.email}</strong>.
          </>
        )}
      </p>

      <div className="rounded-lg border-l-2 border-nbac-gold bg-nbac-gold/5 px-4 py-3 text-sm text-nbac-body leading-relaxed">
        <p className="font-semibold text-nbac-text mb-1">What happens next</p>
        We check availability with the hotel and confirm your room and rate, then send you the payment
        details. Your booking is guaranteed once payment is made.
      </div>

      <button
        type="button"
        onClick={onSendAnother}
        className="border border-nbac-border hover:border-nbac-gold/40 text-nbac-text font-sans font-medium text-xs uppercase tracking-widest px-8 py-3.5 rounded-full transition-colors cursor-pointer"
      >
        Send another enquiry
      </button>
    </div>
  )
}
