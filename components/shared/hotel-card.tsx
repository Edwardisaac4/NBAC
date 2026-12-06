import Image from 'next/image'
import { ArrowRight, ExternalLink } from 'lucide-react'
import { formatNaira, lowestRate, type PartnerHotel } from '@/lib/hotels'

export interface HotelPhoto {
  src: string
  caption: string
}

interface HotelCardProps {
  hotel: PartnerHotel
  onEnquire: (hotelId: string) => void
  onViewPhoto: (photo: HotelPhoto) => void
}

/**
 * One partner hotel on /hotels, laid out like a room key card: the hotel's
 * photo and booking note, the NBAC rate, the room-by-room rates with photos,
 * and that hotel's own terms.
 */
export function HotelCard({ hotel, onEnquire, onViewPhoto }: HotelCardProps) {
  return (
    <article
      id={`hotel-${hotel.id}`}
      className="flex flex-col overflow-hidden rounded-2xl border border-nbac-border bg-nbac-panel/60 backdrop-blur-xl transition-colors duration-300 hover:border-nbac-gold/30"
    >
      {/* Photo header */}
      <div className="relative min-h-64 flex flex-col justify-end px-6 pb-6 pt-28">
        <Image
          src={hotel.exteriorPhoto}
          alt={hotel.name}
          fill
          sizes="(min-width: 1024px) 560px, 100vw"
          className="object-cover"
        />
        <div className="absolute inset-0 bg-linear-to-b from-transparent via-[#0b0f10]/55 to-[#0b0f10]/95" />
        <div className="relative">
          <h3 className="font-display text-2xl md:text-3xl font-bold text-white leading-tight">
            {hotel.name}
          </h3>
          <p className="mt-1.5 text-sm text-white/70">{hotel.address}</p>
          <span className="mt-3 inline-block rounded-full border border-nbac-emerald/40 bg-nbac-emerald/15 px-3 py-1 text-[11px] font-semibold uppercase tracking-wider text-nbac-emerald-light">
            {hotel.bookingNote}
          </span>
        </div>
      </div>

      {/* Headline rate */}
      <div className="px-6 pt-6">
        <p className="text-xs uppercase tracking-widest font-semibold text-nbac-muted">NBAC rate from</p>
        <p className="mt-1 flex flex-wrap items-baseline gap-x-2">
          <span className="font-display text-4xl font-bold text-nbac-gold tabular-nums">
            {formatNaira(lowestRate(hotel))}
          </span>
          <span className="text-sm text-nbac-muted">per night</span>
        </p>
      </div>

      {/* Room rates */}
      <div className="px-6 pt-4">
        <table className="w-full text-sm">
          <caption className="sr-only">NBAC room rates at {hotel.name}, per room, per night</caption>
          <thead className="sr-only">
            <tr>
              <th scope="col">Room</th>
              <th scope="col">Rate per night</th>
            </tr>
          </thead>
          <tbody>
            {hotel.rooms.map((room) => {
              const caption = `${hotel.name} – ${room.name}`
              return (
                <tr key={room.name} className="border-b border-nbac-border last:border-b-0">
                  <td className="py-2.5">
                    <div className="flex items-center gap-3">
                      <button
                        type="button"
                        onClick={() => onViewPhoto({ src: room.photo, caption })}
                        aria-label={`View photo of the ${room.name}`}
                        className="relative w-18 h-12 shrink-0 overflow-hidden rounded-md border border-nbac-border cursor-zoom-in focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-nbac-gold/70"
                      >
                        <Image
                          src={room.photo}
                          alt=""
                          fill
                          sizes="72px"
                          className="object-cover transition-transform duration-300 hover:scale-110"
                        />
                      </button>
                      <span className="text-nbac-text">{room.name}</span>
                    </div>
                  </td>
                  <td className="py-2.5 text-right font-semibold text-nbac-text tabular-nums whitespace-nowrap">
                    {formatNaira(room.rate)}
                  </td>
                </tr>
              )
            })}
          </tbody>
        </table>
      </div>

      {/* Terms */}
      <ul className="px-6 pt-4 space-y-2 text-sm text-nbac-body font-light">
        {hotel.terms.map((term) => (
          <li key={term} className="relative pl-5">
            <span aria-hidden="true" className="absolute left-0.5 top-[0.55em] w-2 h-2 rounded-full bg-nbac-emerald" />
            {term}
          </li>
        ))}
      </ul>

      {hotel.directBooking && (
        <p className="px-6 pt-4 text-xs text-nbac-muted leading-relaxed">
          Prefer to book direct? Email{' '}
          <a
            href={`mailto:${hotel.directBooking.email}?subject=${encodeURIComponent('NBAC 2027')}`}
            className="font-semibold text-nbac-gold hover:underline wrap-anywhere"
          >
            {hotel.directBooking.email}
          </a>{' '}
          and {hotel.directBooking.instruction}.
        </p>
      )}

      {/* Actions */}
      <div className="mt-auto flex flex-wrap gap-3 px-6 pb-6 pt-6">
        <button
          type="button"
          onClick={() => onEnquire(hotel.id)}
          className="inline-flex items-center gap-2 bg-nbac-emerald hover:bg-nbac-emerald-dark text-white font-sans font-bold text-xs uppercase tracking-widest px-6 py-3 rounded-full transition-colors cursor-pointer"
        >
          Enquire about this hotel
          <ArrowRight size={14} aria-hidden="true" />
        </button>
        {hotel.bookingUrl && (
          <a
            href={hotel.bookingUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-2 border border-nbac-border hover:border-nbac-gold/40 text-nbac-text font-sans font-medium text-xs uppercase tracking-widest px-6 py-3 rounded-full transition-colors"
          >
            Book online
            <ExternalLink size={14} aria-hidden="true" />
          </a>
        )}
      </div>
    </article>
  )
}
