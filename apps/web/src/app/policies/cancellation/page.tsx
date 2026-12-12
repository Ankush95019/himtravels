import type { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'Cancellation & Refund Policy',
  description: 'GiriCab cancellation and refund policy for taxi bookings.',
};

const slabs = [
  { window: 'More than 24 hours before pickup', refund: '100% refund (free cancellation)' },
  { window: '12–24 hours before pickup', refund: '75% refund (25% cancellation fee)' },
  { window: '4–12 hours before pickup', refund: '50% refund' },
  { window: 'Less than 4 hours before pickup / no-show', refund: 'No refund' },
];

export default function CancellationPolicyPage() {
  return (
    <div className="relative overflow-hidden bg-sand-50 py-12 sm:py-16">
      <div className="pointer-events-none absolute -top-16 right-0 h-72 w-72 rounded-full bg-brand-100/40 blur-3xl" />
      <div className="pointer-events-none absolute bottom-10 left-0 h-56 w-56 rounded-full bg-saffron-100/40 blur-3xl" />
      <div className="container-page relative">
        <div className="mx-auto max-w-3xl">
          <span className="eyebrow"><span className="mr-1.5 inline-block h-1.5 w-1.5 rounded-full bg-saffron-400 align-middle" />Policy</span>
          <h1 className="mt-2 font-display text-4xl font-semibold tracking-tight text-ink-950">Cancellation & Refund Policy</h1>
          <p className="mt-4 text-sm leading-7 text-[#5A6A66]">
            Last updated: 10 December 2026. This is a template policy for the GiriCab MVP — review and finalise with your legal advisor before launch.
          </p>

          <div className="card mt-8 p-6 sm:p-8">
            <h2 className="text-lg font-semibold text-ink-950">Customer cancellations</h2>
            <p className="mt-2 text-sm leading-7 text-[#5A6A66]">
              You can cancel your booking from My Bookings or by contacting support. Refunds are based on the time remaining before scheduled pickup:
            </p>
            <div className="mt-5 overflow-hidden rounded-xl border border-[#E6E2DA]">
              <table className="min-w-full text-left text-sm">
                <thead className="bg-sand-50 text-xs uppercase tracking-wide text-[#6B7C76]">
                  <tr>
                    <th className="px-4 py-3 font-semibold">Cancellation window</th>
                    <th className="px-4 py-3 font-semibold">Refund</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#ECEAE5]">
                  {slabs.map((s) => (
                    <tr key={s.window}>
                      <td className="px-4 py-3 text-[#4D5F59]">{s.window}</td>
                      <td className="px-4 py-3 font-medium text-ink-900">{s.refund}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <h2 className="mt-8 text-lg font-semibold text-ink-950">Driver cancellation / no-show</h2>
            <p className="mt-2 text-sm leading-7 text-[#5A6A66]">
              If a driver cancels, we will attempt to assign a backup driver immediately. If we cannot provide a suitable replacement, you will receive a full refund of any amount paid online. Wallet compensation may be provided as per the situation.
            </p>

            <h2 className="mt-8 text-lg font-semibold text-ink-950">Road closure / severe weather</h2>
            <p className="mt-2 text-sm leading-7 text-[#5A6A66]">
              If an official road closure or severe weather makes the trip unsafe or impossible, you may choose a free reschedule or a full refund of the prepaid amount. We monitor key Himachal routes and will proactively notify you when possible.
            </p>

            <h2 className="mt-8 text-lg font-semibold text-ink-950">Refund timeline</h2>
            <p className="mt-2 text-sm leading-7 text-[#5A6A66]">
              Approved refunds are processed to the original payment method. Depending on your bank/payment provider, it may take 5–7 business days to reflect. Cash-to-driver bookings have no online amount to refund unless an advance was paid.
            </p>

            <h2 className="mt-8 text-lg font-semibold text-ink-950">How to cancel</h2>
            <ul className="mt-2 list-disc space-y-2 pl-5 text-sm leading-7 text-[#5A6A66]">
              <li>From <strong>My Bookings</strong> on the website/app.</li>
              <li>By calling <strong>+91 98000 00000</strong> (24x7).</li>
              <li>By WhatsApp message to our support number.</li>
            </ul>

            <h2 className="mt-8 text-lg font-semibold text-ink-950">Contact</h2>
            <p className="mt-2 text-sm leading-7 text-[#5A6A66]">
              For refund or cancellation help, contact <a className="text-brand-700 underline" href="mailto:support@giricab.in">support@giricab.in</a> or call +91 98000 00000.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
