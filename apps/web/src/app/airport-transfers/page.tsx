'use client';
import { useState } from 'react';
import Link from 'next/link';
import { Plane, Clock3, Search, BadgeCheck } from 'lucide-react';
import { api, isApiEnabled } from '@/lib/api';
import { ROUTES, getRouteLabel } from '@/lib/data';
import { formatPaise } from '@/lib/utils';
import { computeFare } from '@/lib/pricing';
import { getFareRule } from '@/lib/data';
import { DatePicker } from '@/components/ui/DateTimePicker';

export default function AirportTransfersPage() {
  const [flightNo, setFlightNo] = useState('');
  const [date, setDate] = useState('');
  const [status, setStatus] = useState<any>(null);
  const [err, setErr] = useState('');
  const airportRoutes = ROUTES.filter((r) => r.fromId.includes('airport') || r.toId.includes('airport'));
  const check = async () => {
    setErr(''); setStatus(null);
    try {
      if (!isApiEnabled()) throw new Error('offline');
      const r = await api.flightStatus(flightNo, date || undefined);
      setStatus(r?.data);
    } catch { setErr('Flight tracker needs the API (set FLIGHT_API_KEY for live Aviationstack data). Demo numbers appear once it is connected.'); }
  };
  return (
    <div className="container-page py-10 sm:py-14">
      <span className="eyebrow"><Plane className="h-3.5 w-3.5" /> Airport &amp; railway transfers</span>
      <h1 className="mt-4 font-display text-4xl sm:text-5xl">Flight late? <span className="text-brand-700">Your driver waits free.</span></h1>
      <p className="mt-3 max-w-2xl text-[#5A6A66]">Add your flight/train number at booking. We track the actual arrival and the driver waits free for 60 minutes after the real landing time — then transparent waiting rates apply (shown before you pay).</p>

      <div className="card mt-8 p-5">
        <p className="font-display text-xl">Flight status checker</p>
        <div className="mt-4 flex flex-wrap gap-3">
          <input value={flightNo} onChange={(e) => setFlightNo(e.target.value.toUpperCase())} placeholder="Flight no. e.g. AI-462" className="input-field max-w-56 uppercase" aria-label="Flight number" />
          <DatePicker value={date} onChange={setDate} ariaLabel="Flight date" placeholder="Flight date" className="w-full max-w-52" />
          <button onClick={check} disabled={!flightNo.trim()} className="btn-primary disabled:opacity-50"><Search className="h-4 w-4" /> Check status</button>
        </div>
        {err ? <p className="mt-3 text-sm text-amber-700">{err}</p> : null}
        {status ? (
          <div className="mt-4 grid gap-3 sm:grid-cols-3">
            <div className="rounded-xl bg-sand-50 p-4"><p className="text-xs text-[#7A8783]">Flight</p><p className="font-bold">{status.flightNo} • {status.status}</p><p className="text-sm">Delay: {status.delayMinutes} min</p></div>
            <div className="rounded-xl bg-sand-50 p-4"><p className="text-xs text-[#7A8783]">Estimated arrival</p><p className="font-bold">{new Date(status.estimatedArrival).toLocaleString('en-IN', { timeZone: 'Asia/Kolkata' })}</p><p className="text-sm">Scheduled {new Date(status.scheduledArrival).toLocaleTimeString('en-IN', { timeZone: 'Asia/Kolkata' })}</p></div>
            <div className="rounded-xl bg-brand-50 p-4"><p className="flex items-center gap-1 text-xs font-semibold text-brand-800"><Clock3 className="h-3.5 w-3.5" /> FREE wait until</p><p className="font-bold text-brand-800">{new Date(status.freeWaitUntil).toLocaleTimeString('en-IN', { timeZone: 'Asia/Kolkata' })}</p><p className="text-sm">({status.freeWaitMinutes} min after estimated arrival)</p></div>
            <p className="text-xs text-[#7A8783] sm:col-span-3">Provider: {status.provider}.</p>
          </div>
        ) : null}
        <p className="mt-3 flex items-center gap-1.5 text-sm text-[#5A6A66]"><BadgeCheck className="h-4 w-4 text-brand-600" /> Same free-wait logic applies to trains (60 min after actual arrival) when you add the train number.</p>
      </div>

      <h2 className="mt-10 font-display text-2xl">Popular airport routes</h2>
      <div className="mt-4 grid gap-4 md:grid-cols-3">
        {airportRoutes.map((r) => { const l = getRouteLabel(r); if (!l) return null; const rule = getFareRule('SEDAN', 'AIRPORT_TRANSFER'); const fare = rule ? computeFare({ bookingType: 'AIRPORT_TRANSFER', route: r, rule, pickupAt: new Date().toISOString() }).totalPaise : 0; return (
          <Link key={r.id} href={`/routes/${r.slug}`} className="card p-5 transition hover:shadow-lift">
            <p className="font-semibold">{l.from.name} → {l.to.name}</p>
            <p className="mt-1 text-sm text-[#7A8783]">{Math.round(r.distanceMeters / 1000)} km • Sedan from {formatPaise(fare)}</p>
            <span className="mt-3 inline-block text-sm font-semibold text-brand-700">See fare &amp; book →</span>
          </Link>); })}
      </div>
    </div>
  );
}
