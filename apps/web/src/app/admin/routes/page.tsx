import { ROUTES, getRouteLabel } from '@/lib/data';
import { formatKm, formatDuration } from '@/lib/utils';
import { MapPin, Mountain, Route as RouteIcon, IndianRupee } from 'lucide-react';

export default function AdminRoutesPage() {
  const active = ROUTES.length;
  const hill = ROUTES.filter((r) => r.isHillRoute).length;
  const avgKm = Math.round(ROUTES.reduce((s, r) => s + r.distanceMeters, 0) / ROUTES.length / 1000);

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-brand-700">Network</p>
          <h2 className="mt-1 font-display text-3xl font-semibold tracking-tight text-ink-950">Routes</h2>
          <p className="mt-1.5 text-sm text-[#6B7C76]">Corridor routes, distances, tolls and status. In production, add routes here without code changes.</p>
        </div>
      </div>

      <div className="grid gap-4 sm:grid-cols-3">
        <SummaryCard icon={RouteIcon} label="Active routes" value={String(active)} sub="Published corridors" tone="text-brand-700 bg-brand-50 ring-brand-100" />
        <SummaryCard icon={Mountain} label="Hill routes" value={String(hill)} sub="Mountain driving required" tone="text-saffron-700 bg-saffron-50 ring-saffron-100" />
        <SummaryCard icon={MapPin} label="Avg. distance" value={`${avgKm} km`} sub="Across configured routes" tone="text-sky-700 bg-sky-50 ring-sky-100" />
      </div>

      <div className="card overflow-hidden border-[#E3DDD2] bg-white/85 shadow-[0_10px_30px_rgba(22,34,29,0.05)] backdrop-blur">
        <div className="flex items-center justify-between border-b border-[#ECEAE5] bg-gradient-to-r from-brand-50/60 to-transparent px-5 py-4">
          <div>
            <h3 className="font-display text-lg font-semibold text-ink-950">Corridor catalogue</h3>
            <p className="mt-0.5 text-xs text-[#6B7C76]">Distances/tolls are demo estimates; confirm per corridor before launch.</p>
          </div>
          <span className="inline-flex items-center gap-1 rounded-full bg-white px-2.5 py-1 text-[11px] font-semibold text-[#6B7C76] ring-1 ring-[#E6E2DA]"><IndianRupee className="h-3 w-3" /> paise-accurate pricing</span>
        </div>
        <div className="overflow-x-auto">
          <table className="min-w-full text-left text-sm">
            <thead className="bg-sand-50/80 text-[11px] uppercase tracking-[0.12em] text-[#6B7C76]">
              <tr>
                <th className="px-5 py-3 font-semibold">Route</th>
                <th className="px-5 py-3 font-semibold">Distance</th>
                <th className="px-5 py-3 font-semibold">Typical time</th>
                <th className="px-5 py-3 font-semibold">Toll</th>
                <th className="px-5 py-3 font-semibold">State tax</th>
                <th className="px-5 py-3 font-semibold">Terrain</th>
                <th className="px-5 py-3 font-semibold">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#ECEAE5]">
              {ROUTES.map((r) => {
                const label = getRouteLabel(r);
                if (!label) return null;
                return (
                  <tr key={r.id} className="transition-colors hover:bg-brand-50/25">
                    <td className="px-5 py-3">
                      <p className="font-medium text-ink-900">{label.from.name} <span className="text-[#A0AAA6]">→</span> {label.to.name}</p>
                      <p className="mt-0.5 font-mono text-[11px] text-[#7A8783]">{r.slug}</p>
                    </td>
                    <td className="px-5 py-3 text-[#5A6A66] whitespace-nowrap">{formatKm(r.distanceMeters)}</td>
                    <td className="px-5 py-3 text-[#5A6A66] whitespace-nowrap">{formatDuration(r.durationSeconds)}</td>
                    <td className="px-5 py-3 text-[#5A6A66]">₹{(r.tollPaise / 100).toFixed(0)}</td>
                    <td className="px-5 py-3 text-[#5A6A66]">₹{(r.stateTaxPaise / 100).toFixed(0)}</td>
                    <td className="px-5 py-3">{r.isHillRoute ? <span className="inline-flex items-center gap-1 rounded-full bg-brand-50 px-2 py-0.5 text-[10px] font-semibold text-brand-700 ring-1 ring-inset ring-brand-100"><Mountain className="h-3 w-3" /> Hill</span> : <span className="rounded-full bg-sand-100 px-2 py-0.5 text-[10px] font-semibold text-[#6B7C76] ring-1 ring-inset ring-[#E6E2DA]">Plains</span>}</td>
                    <td className="px-5 py-3"><span className="inline-flex rounded-full px-2.5 py-1 text-[11px] font-semibold ring-1 ring-inset bg-emerald-50 text-emerald-700 ring-emerald-200">Active</span></td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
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
