'use client';
import { useState } from 'react';
import { Bus, Car, KeyRound } from 'lucide-react';
import { ROUTES, LOCATIONS, getFareRule } from '@/lib/data';
import { formatPaise } from '@/lib/utils';
import { computeFare } from '@/lib/pricing';
import { cn } from '@/lib/utils';
import { Select } from '@/components/ui/Select';

const ICONS: Record<string, any> = { CAB: Car, VOLVO_BUS: Bus, SELF_DRIVE: KeyRound };
export default function ComparePage() {
  const popular = ROUTES.filter((r) => r.popular);
  const [routeId, setRouteId] = useState('r-chd-shimla');
  const [pax, setPax] = useState(2);
  const route = ROUTES.find((r) => r.id === routeId) || popular[0];
  const cab = (() => { try { const rule = getFareRule('SEDAN', 'ONE_WAY'); if (!rule) return 350000; return computeFare({ bookingType: 'ONE_WAY', route, rule, pickupAt: new Date().toISOString() }).totalPaise; } catch { return 350000; } })();
  const km = route.distanceMeters / 1000;
  const volvoPerSeat = Math.max(24900, Math.round(km * 750));
  const rows = [
    { mode: 'CAB', label: 'GiriCab private cab (Sedan)', cost: cab, total: cab, secs: route.durationSeconds, note: 'Door-to-door, stops anywhere, hill-certified driver, Price Lock' },
    { mode: 'VOLVO_BUS', label: 'Volvo / HRTC bus', cost: volvoPerSeat, total: volvoPerSeat * pax, secs: Math.round(route.durationSeconds * 1.35), note: 'Cheapest per person for solo travellers; fixed timings' },
    { mode: 'SELF_DRIVE', label: 'Self-drive rental', cost: Math.round(km * 2100) + 50000, total: Math.round(km * 2100) + 50000, secs: Math.round(route.durationSeconds * 1.1), note: 'You drive the passes; add permits, fuel variance & fatigue risk' },
  ];
  const hours = (s: number) => `${Math.floor(s / 3600)}h ${Math.round((s % 3600) / 60)}m`;
  return (
    <div className="container-page py-10 sm:py-14">
      <span className="eyebrow">Honest comparison</span>
      <h1 className="mt-4 font-display text-4xl sm:text-5xl">Is a cab worth it? <span className="text-brand-700">Run the numbers.</span></h1>
      <p className="mt-3 max-w-2xl text-[#5A6A66]">We show cab vs Volvo bus vs self-drive on real corridor distances — no dark patterns. For a family of 4, a private cab often wins; solo on a budget, the bus might. You decide.</p>
      <div className="card mt-8 p-5">
        <div className="grid gap-4 sm:grid-cols-2">
          <div><label className="label-text">Route</label><Select value={routeId} onChange={setRouteId} ariaLabel="Route" options={popular.map((r) => ({ value: r.id, label: `${LOCATIONS.find((l) => l.id === r.fromId)?.name} → ${LOCATIONS.find((l) => l.id === r.toId)?.name} (${Math.round(r.distanceMeters / 1000)} km)` }))} /></div>
          <div><label className="label-text">Passengers</label><Select value={String(pax)} onChange={(v) => setPax(Number(v))} ariaLabel="Passengers" options={[1,2,3,4,5,6].map((n) => ({ value: String(n), label: `${n} passenger${n > 1 ? 's' : ''}` }))} /></div>
        </div>
        <div className="mt-5 grid gap-4 md:grid-cols-3">
          {rows.map((r) => { const Icon = ICONS[r.mode]; const best = r.mode === 'CAB' && pax >= 3; return (
            <div key={r.mode} className={cn('rounded-2xl border p-5', best ? 'border-brand-300 bg-brand-50/70' : 'border-[#E8E3DA] bg-white')}>
              <Icon className="h-6 w-6 text-brand-700" /><p className="mt-2 font-semibold">{r.label}</p>
              <p className="mt-2 text-2xl font-bold">{formatPaise(r.total)}{r.mode === 'VOLVO_BUS' ? <span className="text-sm font-normal text-[#7A8783]"> ({pax} × {formatPaise(r.cost)})</span> : null}</p>
              <p className="text-sm text-[#5A6A66]">≈ {hours(r.secs)}</p><p className="mt-2 text-sm text-[#5A6A66]">{r.note}</p>
              {best ? <span className="mt-3 inline-block rounded-full bg-brand-600 px-2.5 py-1 text-xs font-bold text-white">Best value for {pax} people</span> : null}
            </div>); })}
        </div>
        <p className="mt-4 text-xs text-[#7A8783]">Illustrative planning numbers (admin-tunable). Final cab fare is locked item-wise at booking.</p>
      </div>
    </div>
  );
}
