import { BadgePercent } from 'lucide-react';

export default function EmptyLegDealsPage() {
  return (
    <div className="container-page py-10 sm:py-14">
      <span className="eyebrow"><BadgePercent className="h-3.5 w-3.5" /> Driver-published return rides</span>
      <h1 className="mt-4 font-display text-4xl sm:text-5xl">Return-leg rides</h1>
      <p className="mt-3 max-w-2xl text-[#5A6A66]">Only live listings published by verified drivers belong here. We removed the sample return trips rather than show offers that cannot be booked as real rides.</p>
      <div className="card mt-8 p-6" role="status">
        <p className="font-semibold text-ink-900">No verified driver return rides are available right now.</p>
        <p className="mt-2 text-sm text-[#5A6A66]">Check back later or search for a regular cab booking.</p>
      </div>
    </div>
  );
}
