import type { Metadata } from 'next'
import { Navbar } from '@/components/layout/navbar'
import { Footer } from '@/components/layout/footer'
import { HotelsHero } from '@/components/sections/hotels-hero'
import { HotelsBooking } from '@/components/sections/hotels-booking'

export const metadata: Metadata = {
  title: 'Partner Hotels',
  description:
    'Preferential NBAC 2027 room rates at partner hotels in Ikeja GRA, Lagos, a short drive ' +
    'from Murtala Muhammed International Airport. Send a reservation enquiry to the NBAC travel desk.',
  alternates: { canonical: 'https://nbac.com.ng/hotels' },
}

export default function HotelsPage() {
  return (
    <>
      <Navbar />

      <main className="flex flex-col min-h-screen bg-nbac-canvas text-nbac-text pt-20 md:pt-24">
        <HotelsHero />
        <HotelsBooking />
      </main>

      <Footer />
    </>
  )
}
