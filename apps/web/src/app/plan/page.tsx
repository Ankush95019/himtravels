'use client';
import { Suspense, useState } from 'react';
import { useSearchParams } from 'next/navigation';
import Link from 'next/link';
import { Sparkles, MapPin, Car, ArrowRight } from 'lucide-react';
import { api, isApiEnabled } from '@/lib/api';
import { formatPaise } from '@/lib/utils';
import { useAppStore } from '@/lib/store';
import { Select } from '@/components/ui/Select';

const DESTS = [
  { id: 'shimla', label: 'Shimla (2–3 days)' }, { id: 'manali', label: 'Manali (3–4 days)' },
  { id: 'dharamshala', label: 'Dharamshala (2–3 days)' }, { id: 'kasauli', label: 'Kasauli (1–2 days)' },
  { id: 'dalhousie', label: 'Dalhousie (2–3 days)' }, { id: 'spiti', label: 'Spiti Valley (5–7 days)' },
];

function fallbackPlan(to: string, days: number) {
  return { destination: to, days, driveTime: '—', stayAreas: [], enRouteStops: [], highlights: [], dayPlan: [{ day: 1, title: 'Drive in + settle', spots: ['Start early', 'Dhaba stop en route'], note: 'Exact plan loads from the trip-planner API when connected.' }], estimate: { cabPaise: 0, cabLabel: 'Cab estimate', note: '' }, tips: [], source: 'offline-fallback' };
}

function PlanInner() {
  const params = useSearchParams();
  const setSearch = useAppStore((s) => s.setSearch);
  const [to, setTo] = useState(params.get('to') || 'manali');
  const [days, setDays] = useState(3);
  const [travellers, setTravellers] = useState(2);
  const [budget, setBudget] = useState('');
  const [plan, setPlan] = useState<any>(null);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState('');

  const generate = async () => {
    setBusy(true); setErr('');
    try {
      if (!isApiEnabled()) throw new Error('offline');
      const r = await api.planTrip({ from: 'chd-city', to, days: Number(days), travellers: Number(travellers), budgetPaise: budget ? Number(budget) * 100 : undefined, interests: ['nature', 'food'] });
      setPlan(r?.data);
    } catch { setPlan(fallbackPlan(to, Number(days))); setErr('API unreachable — showing a starter plan; numbers come from the live planner.'); }
    setBusy(false);
  };

  const destId = to === 'spiti' ? 'kaza' : to === 'dharamshala' ? 'dharamshala' : to;
  return (
    <div className="container-page py-10 sm:py-14">
      <span className="eyebrow"><Sparkles className="h-3.5 w-3.5" /> AI trip planner</span>
      <h1 className="mt-4 font-display text-4xl sm:text-5xl">Plan the hills, <span className="text-brand-700">then book the cab</span></h1>
      <p className="mt-3 max-w-2xl text-[#5A6A66]">Day-wise itinerary with en-route stops, stay areas and a cab estimate. Prices always come from the fare engine (locked at booking); the planner only suggests — AI narration enhances it when configured, never the pricing.</p>

      <div className="card mt-8 grid gap-4 p-5 sm:grid-cols-2 lg:grid-cols-5">
        <div><label className="label-text">Destination</label><Select value={to} onChange={setTo} ariaLabel="Destination" options={DESTS.map((d) => ({ value: d.id, label: d.label }))} /></div>
        <div><label className="label-text">Days</label><input type="number" min={1} max={10} value={days} onChange={(e) => setDays(Number(e.target.value))} className="input-field" /></div>
        <div><label className="label-text">Travellers</label><input type="number" min={1} max={17} value={travellers} onChange={(e) => setTravellers(Number(e.target.value))} className="input-field" /></div>
        <div><label className="label-text">Budget ₹ (optional)</label><input type="number" placeholder="e.g. 45000" value={budget} onChange={(e) => setBudget(e.target.value)} className="input-field" /></div>
        <button onClick={generate} disabled={busy} className="btn-primary self-end justify-center disabled:opacity-60">{busy ? 'Planning…' : 'Plan my trip'}</button>
      </div>
      {err ? <p className="mt-3 text-sm text-amber-700">{err}</p> : null}

      {plan ? (
        <div className="mt-8 grid gap-6 lg:grid-cols-[1fr_340px]">
          <div>
            <h2 className="font-display text-3xl">{plan.destination} — {plan.days} days</h2>
            {plan.intro ? <p className="mt-2 rounded-xl bg-brand-50 px-4 py-3 text-sm text-brand-900">{plan.intro}</p> : null}
            <p className="mt-2 text-sm text-[#5A6A66]">Drive: {plan.driveTime} • Via: {(plan.enRouteStops || []).join(' → ')}</p>
            <div className="mt-5 space-y-3">
              {(plan.dayPlan || []).map((d: any) => (
                <article key={d.day} className="card p-4"><p className="font-semibold">Day {d.day} — {d.title}</p><p className="mt-1 text-sm text-[#5A6A66]">{(d.spots || []).join(' • ')}</p>{d.note ? <p className="mt-1 text-xs text-[#7A8783]">{d.note}</p> : null}</article>
              ))}
            </div>
            {(plan.tips || []).length ? <div className="mt-5 rounded-xl bg-sand-50 p-4"><p className="font-semibold">Driver tips</p><ul className="mt-2 list-disc space-y-1 pl-5 text-sm text-[#5A6A66]">{plan.tips.map((t: string) => <li key={t}>{t}</li>)}</ul></div> : null}
          </div>
          <aside className="card h-fit p-5">
            <p className="flex items-center gap-2 font-display text-xl"><Car className="h-5 w-5 text-brand-600" /> Cab estimate</p>
            {plan.estimate?.cabPaise ? <><p className="mt-2 text-3xl font-bold text-brand-700">{formatPaise(plan.estimate.cabPaise)}</p><p className="text-sm text-[#5A6A66]">{plan.estimate.cabLabel} • ~{formatPaise(plan.estimate.perPersonCabPaiseNone || 0)} per person</p><p className="mt-2 text-xs text-[#7A8783]">{plan.estimate.note}</p></> : <p className="mt-2 text-sm text-[#5A6A66]">Connect the API for the estimate.</p>}
            <p className="mt-4 flex items-start gap-1.5 text-sm text-[#5A6A66]"><MapPin className="mt-0.5 h-4 w-4 shrink-0 text-brand-600" /> Stay areas: {(plan.stayAreas || []).join(', ') || '—'}</p>
            <button onClick={() => { setSearch({ fromId: 'chd-city', toId: destId, bookingType: days > 1 ? 'ROUND_TRIP' : 'ONE_WAY' }); }} className="btn-primary mt-4 w-full justify-center"><Link href="/search" className="flex items-center gap-2">Book this trip <ArrowRight className="h-4 w-4" /></Link></button>
            <p className="mt-2 text-center text-xs text-[#7A8783]">Source: {plan.source}</p>
          </aside>
        </div>
      ) : <p className="mt-8 text-sm text-[#7A8783]">Pick a destination and tap “Plan my trip” — the itinerary appears here with a one-tap booking handoff.</p>}
    </div>
  );
}

export default function PlanPage() { return <Suspense fallback={<div className="container-page py-16 text-sm text-[#7A8783]">Loading planner…</div>}><PlanInner /></Suspense>; }
