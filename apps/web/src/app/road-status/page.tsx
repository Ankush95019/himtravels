'use client';
import { useEffect, useState } from 'react';
import { CloudSnow, TriangleAlert, CircleCheck, Info, RefreshCw } from 'lucide-react';
import { api, isApiEnabled } from '@/lib/api';
import { ROAD_ALERTS_SEED, POPULAR_STOPS } from '@/lib/platform-data';
import { cn } from '@/lib/utils';

const META: Record<string, { cls: string; icon: any; label: string }> = {
  OPEN: { cls: 'bg-emerald-100 text-emerald-800', icon: CircleCheck, label: 'Open' },
  SLOW: { cls: 'bg-amber-100 text-amber-800', icon: Info, label: 'Slow' },
  CAUTION: { cls: 'bg-orange-100 text-orange-800', icon: TriangleAlert, label: 'Caution' },
  SNOW: { cls: 'bg-sky-100 text-sky-800', icon: CloudSnow, label: 'Snow' },
  BLOCKED: { cls: 'bg-red-100 text-red-800', icon: TriangleAlert, label: 'Blocked' },
};

export default function RoadStatusPage() {
  const [alerts, setAlerts] = useState<any[]>(ROAD_ALERTS_SEED as any);
  const [loading, setLoading] = useState(false);
  const [note, setNote] = useState('');
  const load = () => { if (!isApiEnabled()) return; setLoading(true); api.roadAlerts().then((r) => { if (r?.data?.length) { setAlerts(r.data); setNote('Live from ops desk.'); } }).catch(() => setNote('Showing last-known board (offline-safe).')).finally(() => setLoading(false)); };
  useEffect(load, []);
  return (
    <div className="container-page py-10 sm:py-14">
      <span className="eyebrow"><CloudSnow className="h-3.5 w-3.5" /> Live Road &amp; Weather Board</span>
      <div className="mt-4 flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="font-display text-4xl sm:text-5xl">Hill roads, <span className="text-brand-700">right now</span></h1>
          <p className="mt-3 max-w-2xl text-[#5A6A66]">Kiratpur–Manali highway, Shimla highway, Atal Tunnel, Jalori Pass &amp; Dharamshala routes — fed by weather, our ops desk and driver reports. If an official closure affects your trip, rescheduling is free.</p>
        </div>
        <button onClick={load} className="btn-secondary"><RefreshCw className={cn('h-4 w-4', loading && 'animate-spin')} /> Refresh</button>
      </div>
      {note ? <p className="mt-2 text-xs text-[#7A8783]">{note}</p> : null}
      <div className="mt-8 grid gap-4 md:grid-cols-2">
        {alerts.map((a: any) => { const m = META[a.status] || META.CAUTION; const Icon = m.icon; return (
          <article key={a.id} className="card p-5">
            <div className="flex items-start justify-between gap-3">
              <h2 className="font-display text-lg font-semibold">{a.stretch}</h2>
              <span className={cn('inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-xs font-bold', m.cls)}><Icon className="h-3.5 w-3.5" />{m.label}</span>
            </div>
            <p className="mt-1 text-xs text-[#7A8783]">{a.from} → {a.to} {a.source ? `• ${a.source}` : ''}</p>
            <p className="mt-2 text-sm text-[#3E4F4A]">{a.message}</p>
            {a.advice ? <p className="mt-2 rounded-lg bg-brand-50 px-3 py-2 text-sm text-brand-800">{a.advice}</p> : null}
          </article>); })}
      </div>
      <h2 className="mt-12 font-display text-2xl">Plan Your Stops</h2>
      <p className="mt-1 text-sm text-[#5A6A66]">Add dhabas, viewpoints and temples to your route with transparent waiting charges agreed before you ride.</p>
      <div className="mt-4 grid gap-4 md:grid-cols-2">
        {POPULAR_STOPS.map((s) => (
          <div key={s.name} className="card p-5"><p className="font-semibold">{s.name}</p><p className="text-xs text-[#7A8783]">{s.route}</p><p className="mt-2 text-sm">{s.note}</p><p className="mt-1 text-xs font-semibold text-brand-700">{s.waitCharge}</p></div>
        ))}
      </div>
      <div className="card mt-8 border-brand-200 bg-brand-50/60 p-5">
        <p className="font-semibold">Rohtang Pass permit?</p>
        <p className="mt-1 text-sm text-[#3E4F4A]">Rohtang needs an online permit (vehicle class + date slot). Add a note in your booking’s special requests and we’ll share the checklist and help you apply. Outside-state vehicles: HP entry tax is itemised in your fare — no surprises.</p>
      </div>
    </div>
  );
}
