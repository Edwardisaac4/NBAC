import { ArrowDown } from 'lucide-react'
import { SectionEyebrow } from '@/components/shared/section-eyebrow'
import { CONFERENCE_META } from '@/data/conference-stats'
import { TRAVEL_DESK_EMAIL } from '@/lib/hotels'

const FACTS: { label: string; value: React.ReactNode }[] = [
  {
    label: 'Reservations',
    value: (
      <a href={`mailto:${TRAVEL_DESK_EMAIL}`} className="hover:text-nbac-emerald transition-colors">
        {TRAVEL_DESK_EMAIL}
      </a>
    ),
  },
  { label: 'Conference dates', value: CONFERENCE_META.date },
  { label: 'Partner hotels', value: 'Ikeja GRA; more to come' },
  { label: 'Book early', value: 'Rooms are limited' },
  { label: 'Rates', value: 'Per room, per night' },
]

/**
 * /hotels hero: the offer on the left, the practical facts on the right.
 * Server-rendered; the entrance is CSS (tw-animate-css), so the page ships no
 * script for it.
 */
export function HotelsHero() {
  return (
    <section className="relative pt-16 pb-14 md:pt-24 md:pb-20 px-6 md:px-24 overflow-hidden">
      <div className="absolute top-1/3 right-0 w-130 h-130 bg-nbac-emerald/5 blur-[150px] rounded-full pointer-events-none" />

      <div className="max-w-7xl mx-auto relative z-10 grid grid-cols-1 lg:grid-cols-[minmax(0,1.25fr)_minmax(0,1fr)] gap-12 lg:gap-16 items-end">
        <div className="space-y-6 animate-in fade-in slide-in-from-bottom-4 duration-700 motion-reduce:animate-none">
          <SectionEyebrow>
            NBAC 2027 &middot; {CONFERENCE_META.location} &middot; {CONFERENCE_META.date}
          </SectionEyebrow>
          <h1 className="font-display text-4xl md:text-6xl font-bold text-nbac-text tracking-tight leading-tight">
            Stay at partner hotels at{' '}
            <span className="text-glow text-nbac-emerald">preferential NBAC rates</span>
          </h1>
          <p className="font-sans text-base md:text-lg font-light text-nbac-body leading-relaxed max-w-2xl">
            We have agreed special room rates with hotels in Ikeja GRA, a short drive from Murtala
            Muhammed International Airport. Choose a hotel below and send your reservation enquiry to
            the NBAC travel desk. We will confirm availability with the hotel and come back to you
            with the payment details.
          </p>
          <a
            href="#enquire"
            className="inline-flex items-center gap-2 bg-nbac-emerald hover:bg-nbac-emerald-dark text-white font-sans font-bold text-xs uppercase tracking-widest px-8 py-3.5 rounded-full transition-colors shadow-lg shadow-nbac-emerald/20"
          >
            Send a reservation enquiry
            <ArrowDown size={14} aria-hidden="true" />
          </a>
        </div>

        <dl className="rounded-2xl border border-nbac-border bg-nbac-panel/60 backdrop-blur-xl p-6 md:p-7 divide-y divide-nbac-border animate-in fade-in slide-in-from-bottom-4 duration-700 delay-150 fill-mode-backwards motion-reduce:animate-none">
          {FACTS.map((fact) => (
            <div key={fact.label} className="flex justify-between gap-6 py-3 first:pt-0 last:pb-0 text-sm">
              <dt className="text-nbac-muted">{fact.label}</dt>
              <dd className="text-nbac-text font-semibold text-right">{fact.value}</dd>
            </div>
          ))}
        </dl>
      </div>

      {/* Runway centre-line: dashed gold stripe along the foot of the hero */}
      <div
        aria-hidden="true"
        className="absolute inset-x-0 bottom-0 h-1 opacity-40"
        style={{
          backgroundImage:
            'repeating-linear-gradient(90deg, var(--nbac-gold) 0 34px, transparent 34px 58px)',
        }}
      />
    </section>
  )
}
