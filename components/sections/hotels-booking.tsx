'use client'

import { useCallback, useRef, useState } from 'react'
import Image from 'next/image'
import { SectionEyebrow } from '@/components/shared/section-eyebrow'
import { AccessibleModal } from '@/components/shared/accessible-modal'
import { HotelCard, type HotelPhoto } from '@/components/shared/hotel-card'
import { HotelEnquiryForm } from '@/components/sections/hotel-enquiry-form'
import { ANY_HOTEL, PARTNER_HOTELS, TRAVEL_DESK_EMAIL } from '@/lib/hotels'

const STEPS = [
  'Fill in the form and send it. It goes straight to the travel desk, and we email you a copy.',
  'We check availability with the hotel and confirm your room and rate.',
  'You receive the payment details. Your booking is guaranteed once payment is made.',
]

/**
 * The partner-hotel cards and the enquiry form on /hotels.
 *
 * One client component because they share the chosen hotel: "Enquire about
 * this hotel" on a card selects it in the form and scrolls down to it.
 */
export function HotelsBooking() {
  const [hotelId, setHotelId] = useState(PARTNER_HOTELS[0]?.id ?? ANY_HOTEL)
  const nameInputRef = useRef<HTMLInputElement>(null)
  const formPanelRef = useRef<HTMLDivElement>(null)

  // The photo outlives `photoOpen` so the lightbox keeps its image while it
  // animates closed.
  const [photo, setPhoto] = useState<HotelPhoto | null>(null)
  const [photoOpen, setPhotoOpen] = useState(false)
  const closePhoto = useCallback(() => setPhotoOpen(false), [])

  const viewPhoto = (next: HotelPhoto) => {
    setPhoto(next)
    setPhotoOpen(true)
  }

  const enquireAbout = (id: string) => {
    setHotelId(id)
    const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    // The form panel, not the section: on one-column screens the section opens
    // with the travel desk intro, which would push the name field off screen.
    formPanelRef.current?.scrollIntoView({
      behavior: reduceMotion ? 'auto' : 'smooth',
      block: 'start',
    })
    // Focus after the scroll settles; focusing first would jump the page.
    window.setTimeout(
      () => nameInputRef.current?.focus({ preventScroll: true }),
      reduceMotion ? 0 : 500,
    )
  }

  return (
    <>
      {/* Partner hotels */}
      <section
        aria-labelledby="partner-hotels-heading"
        className="px-6 md:px-24 py-14 md:py-20"
      >
        <div className="max-w-7xl mx-auto">
          <SectionEyebrow>Accommodation</SectionEyebrow>
          <h2
            id="partner-hotels-heading"
            className="font-display text-3xl md:text-4xl font-bold text-nbac-text tracking-tight"
          >
            Partner hotels
          </h2>
          <p className="mt-3 mb-10 max-w-3xl font-sans text-sm md:text-base font-light text-nbac-body leading-relaxed">
            Rates are per room, per night, subject to availability at the time of booking. Rooms are
            limited, so we recommend booking early. More partner hotels will be added here as they are
            confirmed.
          </p>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 md:gap-8">
            {PARTNER_HOTELS.map((hotel) => (
              <HotelCard
                key={hotel.id}
                hotel={hotel}
                onEnquire={enquireAbout}
                onViewPhoto={viewPhoto}
              />
            ))}
          </div>

          <p className="mt-6 text-xs text-nbac-muted">
            Photos courtesy of the hotels. Select a room photo to enlarge it.
          </p>
        </div>
      </section>

      {/* Enquiry */}
      <section id="enquire" className="scroll-mt-24 border-t border-nbac-border bg-nbac-deep/40 px-6 md:px-24 py-14 md:py-20">
        <div className="max-w-7xl mx-auto grid grid-cols-1 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.4fr)] gap-12 lg:gap-16">
          <aside className="space-y-6">
            <div>
              <SectionEyebrow>NBAC travel desk</SectionEyebrow>
              <h2 className="font-display text-3xl md:text-4xl font-bold text-nbac-text tracking-tight">
                Make a reservation enquiry
              </h2>
              <p className="mt-3 font-sans text-sm md:text-base font-light text-nbac-body leading-relaxed">
                Send your details to the NBAC travel desk and we will secure your room at the NBAC
                rate.
              </p>
            </div>

            <a
              href={`mailto:${TRAVEL_DESK_EMAIL}`}
              className="inline-block font-display text-2xl font-bold text-nbac-text border-b-2 border-nbac-emerald hover:text-nbac-emerald transition-colors wrap-anywhere"
            >
              {TRAVEL_DESK_EMAIL}
            </a>

            <ol className="space-y-4">
              {STEPS.map((step, i) => (
                <li key={step} className="flex gap-4 text-sm text-nbac-body leading-relaxed">
                  <span
                    aria-hidden="true"
                    className="w-7 h-7 shrink-0 rounded-full bg-nbac-gold/20 text-nbac-gold border border-nbac-gold/30 text-xs font-bold flex items-center justify-center"
                  >
                    {i + 1}
                  </span>
                  <span className="pt-1">{step}</span>
                </li>
              ))}
            </ol>
          </aside>

          <div
            ref={formPanelRef}
            className="scroll-mt-24 rounded-2xl border border-nbac-border bg-nbac-panel/60 backdrop-blur-xl p-6 md:p-8"
          >
            <HotelEnquiryForm
              hotelId={hotelId}
              onHotelChange={setHotelId}
              nameInputRef={nameInputRef}
            />
          </div>
        </div>
      </section>

      <AccessibleModal
        isOpen={photoOpen}
        onClose={closePhoto}
        titleId="hotel-photo-caption"
        maxWidthClass="max-w-4xl"
      >
        {photo && (
          <figure className="space-y-3 pt-8">
            <div className="relative aspect-video overflow-hidden rounded-xl">
              <Image
                src={photo.src}
                alt={photo.caption}
                fill
                sizes="(min-width: 896px) 832px, 100vw"
                className="object-cover"
              />
            </div>
            <figcaption id="hotel-photo-caption" className="font-sans text-sm font-semibold text-nbac-text">
              {photo.caption}
            </figcaption>
          </figure>
        )}
      </AccessibleModal>
    </>
  )
}
