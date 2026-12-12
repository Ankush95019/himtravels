import type { Metadata } from 'next';

export const metadata: Metadata = { title: 'Privacy Policy' };

export default function PrivacyPage() {
  return (
    <div className="relative overflow-hidden bg-sand-50 py-12 sm:py-16">
      <div className="pointer-events-none absolute -top-16 right-0 h-72 w-72 rounded-full bg-brand-100/40 blur-3xl" />
      <div className="pointer-events-none absolute bottom-10 left-0 h-56 w-56 rounded-full bg-saffron-100/40 blur-3xl" />
      <div className="container-page relative">
        <div className="mx-auto max-w-3xl card p-6 sm:p-8">
          <span className="eyebrow"><span className="mr-1.5 inline-block h-1.5 w-1.5 rounded-full bg-saffron-400 align-middle" />Policy</span>
          <h1 className="mt-2 font-display text-4xl font-semibold tracking-tight text-ink-950">Privacy Policy</h1>
          <p className="mt-4 text-sm leading-7 text-[#5A6A66]">Last updated: 10 December 2026. Template for MVP — review with legal counsel before launch. Designed to align with the Digital Personal Data Protection Act, 2023 (DPDP Act).</p>

          <div className="mt-8 space-y-6 text-sm leading-7 text-[#5A6A66]">
            <section>
              <h2 className="text-base font-semibold text-ink-950">1. Data we collect</h2>
              <ul className="mt-2 list-disc space-y-1 pl-5">
                <li>Contact details: name, phone number, email.</li>
                <li>Trip details: pickup/drop, date/time, passenger count, preferences, special requests.</li>
                <li>Payment information: transaction IDs and status (we do not store full card details; payments are processed by Razorpay).</li>
                <li>Location data: trip tracking during active rides (with notice/consent where required).</li>
                <li>Device/usage data: logs, analytics, and cookies for security and product improvement.</li>
                <li>Driver/partner documents (for drivers/vendors): licence, RC, permits, insurance, identity/KYC as required.</li>
              </ul>
            </section>
            <section>
              <h2 className="text-base font-semibold text-ink-950">2. Why we use it</h2>
              <p className="mt-2">To provide bookings, driver assignment, trip updates, support, payments/refunds, safety features, fraud prevention, legal compliance, and service improvement. We send transactional WhatsApp/SMS/email notifications for bookings you make.</p>
            </section>
            <section>
              <h2 className="text-base font-semibold text-ink-950">3. Sharing</h2>
              <p className="mt-2">We share necessary trip details with assigned drivers/partners. We use service providers for payments (Razorpay), maps, SMS/WhatsApp, email, analytics, hosting, and storage. We may share data when required by law or to protect safety and rights.</p>
            </section>
            <section>
              <h2 className="text-base font-semibold text-ink-950">4. Data retention</h2>
              <p className="mt-2">We retain data as needed for service, accounting, legal, and dispute purposes, then delete or anonymise it per our retention schedule (to be finalised before launch).</p>
            </section>
            <section>
              <h2 className="text-base font-semibold text-ink-950">5. Your rights</h2>
              <p className="mt-2">Subject to applicable law, you may request access, correction, erasure, grievance redressal, and withdrawal of consent where processing is consent-based. Contact us at <a href="mailto:privacy@giricab.in" className="text-brand-700 underline">privacy@giricab.in</a>.</p>
            </section>
            <section>
              <h2 className="text-base font-semibold text-ink-950">6. Security</h2>
              <p className="mt-2">We use reasonable technical and organisational measures including encryption in transit, access controls, and audit logging. No system is perfectly secure; please report concerns promptly.</p>
            </section>
            <section>
              <h2 className="text-base font-semibold text-ink-950">7. Grievance officer</h2>
              <p className="mt-2">A Grievance Officer will be appointed and published here before public launch, as required by applicable Indian regulations.</p>
            </section>
          </div>
        </div>
      </div>
    </div>
  );
}
