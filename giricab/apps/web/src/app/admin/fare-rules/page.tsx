import { FARE_RULES } from '@/lib/data';
import { IndianRupee, Calculator, ShieldCheck, Moon } from 'lucide-react';

export default function AdminFareRulesPage() {
  const rows = FARE_RULES.filter((r) => r.bookingType === 'ONE_WAY' || r.bookingType === 'ROUND_TRIP');
  const categories = new Set(rows.map((r) => r.vehicleCategorySlug)).size;
  const gst = rows[0]?.gstRateBps ?? 0;

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-brand-700">Pricing</p>
          <h2 className="mt-1 font-display text-3xl font-semibold tracking-tight text-ink-950">Fare rules</h2>
          <p className="mt-1.5 text-sm text-[#6B7C76]">Per-km rates, minimum km, allowances and GST. In production, edits create a versioned, audit-logged fare rule.</p>
        </div>
      </div>

      <div className="grid gap-4 sm:grid-cols-3">
        <SummaryCard icon={Calculator} label="Rule rows" value={String(rows.length)} sub={`${categories} vehicle categories`} tone="text-brand-700 bg-brand-50 ring-brand-100" />
        <SummaryCard icon={IndianRupee} label="GST rate" value={`${(gst / 100).toFixed(0)}%`} sub="Applied in fare snapshot" tone="text-emerald-700 bg-emerald-50 ring-emerald-100" />
        <SummaryCard icon={Moon} label="Night window" value="10pm–5am" sub="Night charge per rule" tone="text-saffron-700 bg-saffron-50 ring-saffron-100" />
      </div>

      <div className="card overflow-hidden border-[#E3DDD2] bg-white/85 shadow-[0_10px_30px_rgba(22,34,29,0.05)] backdrop-blur">
        <div className="flex items-center justify-between border-b border-[#ECEAE5] bg-gradient-to-r from-brand-50/60 to-transparent px-5 py-4">
          <div>
            <h3 className="font-display text-lg font-semibold text-ink-950">Configured fare rules</h3>
            <p className="mt-0.5 text-xs text-[#6B7C76]">Deterministic snapshot engine uses these values (integer paise).</p>
          </div>
          <span className="inline-flex items-center gap-1 rounded-full bg-white px-2.5 py-1 text-[11px] font-semibold text-[#6B7C76] ring-1 ring-[#E6E2DA]"><ShieldCheck className="h-3 w-3 text-brand-600" /> versioned in prod</span>
        </div>
        <div className="overflow-x-auto">
          <table className="min-w-full text-left text-sm">
            <thead className="bg-sand-50/80 text-[11px] uppercase tracking-[0.12em] text-[#6B7C76]">
              <tr>
                <th className="px-5 py-3 font-semibold">Category</th>
                <th className="px-5 py-3 font-semibold">Trip type</th>
                <th className="px-5 py-3 font-semibold">Per km</th>
                <th className="px-5 py-3 font-semibold">Min km</th>
                <th className="px-5 py-3 font-semibold">Min km/day</th>
                <th className="px-5 py-3 font-semibold">Driver allowance</th>
                <th className="px-5 py-3 font-semibold">Night charge</th>
                <th className="px-5 py-3 font-semibold">GST</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#ECEAE5]">
              {rows.map((r, i) => (
                <tr key={r.vehicleCategorySlug + r.bookingType + i} className="transition-colors hover:bg-brand-50/25">
                  <td className="px-5 py-3">
                    <span className="inline-flex rounded-lg bg-sand-100 px-2 py-1 text-xs font-semibold text-ink-900 ring-1 ring-inset ring-[#E6E2DA]">
                      {r.vehicleCategorySlug.replace(/_/g, ' ')}
                    </span>
                  </td>
                  <td className="px-5 py-3 text-[#5A6A66]">{r.bookingType.replace(/_/g, ' ')}</td>
                  <td className="px-5 py-3 font-semibold text-ink-900">₹{(r.perKmPaise / 100).toFixed(0)}</td>
                  <td className="px-5 py-3 text-[#5A6A66]">{r.minKm} km</td>
                  <td className="px-5 py-3 text-[#5A6A66]">{r.minKmPerDay} km</td>
                  <td className="px-5 py-3 text-[#5A6A66]">₹{(r.driverAllowancePerNightPaise / 100).toFixed(0)}/night</td>
                  <td className="px-5 py-3 text-[#5A6A66]">₹{(r.nightChargePaise / 100).toFixed(0)}</td>
                  <td className="px-5 py-3 text-[#5A6A66]">{(r.gstRateBps / 100).toFixed(0)}%</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      <div className="rounded-2xl border border-amber-200/80 bg-gradient-to-r from-amber-50 to-saffron-50/40 p-4 text-sm text-amber-900 shadow-sm">
        <span className="font-semibold">Placeholder rates:</span> All fares shown are demo assumptions. Confirm actual per-km rates, min km, allowances, taxes and GST treatment with the business/CA before launch. Fare snapshots are immutable once quoted/booked.
      </div>
    </div>
  );
}

function SummaryCard({ icon: Icon, label, value, sub, tone }: { icon: any; label: string; value: string; sub: string; tone: string }) {
  return (
    <div className="card flex items-center gap-4 border-[#E3DDD2] bg-white/85 p-4 shadow-[0_8px_22px_rgba(22,34,29,0.04)] backdrop-blur">
      <div className={`flex h-11 w-11 items-center justify-center rounded-2xl ring-1 ${tone}`}><Icon className="h-5 w-5" /></div>
      <div>
        <p className="text-[11px] font-semibold uppercase tracking-[0.12em] text-[#7A8783]">{label}</p>
        <p className="font-display text-2xl font-semibold text-ink-950">{value}</p>
        <p className="text-xs text-[#6B7C76]">{sub}</p>
      </div>
    </div>
  );
}
