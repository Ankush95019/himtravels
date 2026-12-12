import type { Metadata } from 'next';

export const metadata: Metadata = { title: 'Terms of Service' };

export default function TermsPage() {
  return (
    <div className="relative overflow-hidden bg-sand-50 py-12 sm:py-16">
      <div className="pointer-events-none absolute -top-16 right-0 h-72 w-72 rounded-full bg-brand-100/40 blur-3xl" />
      <div className="pointer-events-none absolute bottom-10 left-0 h-56 w-56 rounded-full bg-saffron-100/40 blur-3xl" />
      <div className="container-page relative">
        <div className="mx-auto max-w-3xl card p-6 sm:p-8">
          <span className="eyebrow"><span className="mr-1.5 inline-block h-1.5 w-1.5 rounded-full bg-saffron-400 align-middle" />Policy</span>
          <h1 className="mt-2 font-display text-4xl font-semibold tracking-tight text-ink-950">Terms of Service</h1>
          <p className="mt-4 text-sm leading-7 text-[#5A6A66]">Last updated: 10 December 2026. Template for MVP — review with legal counsel before launch.</p>

          <div className="mt-8 space-y-6 text-sm leading-7 text-[#5A6A66]">
            <section>
              <h2 className="text-base font-semibold text-ink-950">1. Service</h2>
              <p className="mt-2">GiriCab provides a technology platform to connect passengers with independent drivers/fleet partners for taxi services. Depending on the operating model, GiriCab may act as an aggregator or facilitator. The applicable model and operator details will be disclosed in the final legal version.</p>
            </section>
            <section>
              <h2 className="text-base font-semibold text-ink-950">2. Bookings and fares</h2>
              <p className="mt-2">Fares shown at booking are based on the information you provide (route, time, vehicle, add-ons). The fare breakdown is displayed before confirmation. The booked fare is locked except for customer-initiated changes (extra km, extra waiting, additional stops, toll/parking changes outside the quoted plan where applicable).</p>
            </section>
            <section>
              <h2 className="text-base font-semibold text-ink-950">3. Cancellations and refunds</h2>
              <p className="mt-2">Cancellations and refunds are governed by our <a href="/policies/cancellation" className="text-brand-700 underline">Cancellation & Refund Policy</a>.</p>
            </section>
            <section>
              <h2 className="text-base font-semibold text-ink-950">4. Passenger responsibilities</h2>
              <p className="mt-2">Provide accurate pickup details, be reachable on the provided phone number, wear seat belts, and follow applicable laws. Do not carry illegal, dangerous, or prohibited goods. Damage to vehicles caused by passengers may be chargeable.</p>
            </section>
            <section>
              <h2 className="text-base font-semibold text-ink-950">5. Safety</h2>
              <p className="mt-2">Drivers and vehicles must hold valid documents as required by law. In emergencies, contact local emergency services (112) immediately. GiriCab provides in-app support/SOS features where available, but these do not replace emergency services.</p>
            </section>
            <section>
              <h2 className="text-base font-semibold text-ink-950">6. Liability</h2>
              <p className="mt-2">To the extent permitted by law, GiriCab's liability is limited to the booking amount paid through the platform for the affected trip. We are not liable for delays caused by traffic, weather, road closures, strikes, or events beyond reasonable control.</p>
            </section>
            <section>
              <h2 className="text-base font-semibold text-ink-950">7. Disputes and contact</h2>
              <p className="mt-2">For complaints, contact <a href="mailto:support@giricab.in" className="text-brand-700 underline">support@giricab.in</a>. A grievance officer will be designated as required by applicable Indian law before launch.</p>
            </section>
          </div>
        </div>
      </div>
    </div>
  );
}
