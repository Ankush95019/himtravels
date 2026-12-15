'use client';
import { useEffect, useState } from 'react';
import Link from 'next/link';
import { Radar, Trophy } from 'lucide-react';
import { api } from '@/lib/api';
import { Select } from '@/components/ui/Select';

export default function DispatchPage() {
  const [drivers, setDrivers] = useState<any[]>([]);
  const [suggestions, setSuggestions] = useState<any[]>([]);
  const [dest, setDest] = useState('Chandigarh');
  const [cat, setCat] = useState('SEDAN');
  const [msg, setMsg] = useState('');
  useEffect(() => { api.listDrivers().then((r) => setDrivers(r?.data || r || [])).catch(() => setMsg('Could not load drivers (is the API running?)')); }, []);
  const suggest = async () => {
    try { const r = await api.dispatchSuggestions(drivers, { vehicleCategorySlug: cat, destinationCity: dest, hillRoute: true }); setSuggestions(r?.data || []); }
    catch (e: any) { setMsg(e?.message || 'Suggestion failed'); }
  };
  return (
    <div className="grid gap-5">
      <div className="card p-5">
        <p className="flex items-center gap-2 font-display text-xl"><Radar className="h-5 w-5 text-brand-600" /> Smart dispatch suggestions (Phase 2)</p>
        <p className="mt-1 text-sm text-[#5A6A66]">Scores drivers by rating, hill-certified badge, exact category, availability, proximity and return-leg matching. Ops stays in control — suggestions never auto-assign silently; every accept-window fallback is audited.</p>
        <div className="mt-4 flex flex-wrap gap-3">
          <Select value={cat} onChange={setCat} ariaLabel="Vehicle category" className="w-52 flex-none" options={['SEDAN', 'HATCHBACK', 'SUV_ERtIGA', 'SUV_INNOVA_CRYSTA', 'TEMPO_TRAVELLER_12'].map((v) => ({ value: v, label: v }))} />
          <input value={dest} onChange={(e) => setDest(e.target.value)} placeholder="Destination city (return-leg)" className="input-field w-56" />
          <button onClick={suggest} className="btn-primary">Rank drivers</button>
        </div>
        {msg ? <p className="mt-3 text-sm text-red-700">{msg}</p> : null}
        <ol className="mt-4 space-y-2">
          {suggestions.map((s: any, i: number) => (
            <li key={s.driverId} className="flex flex-wrap items-center justify-between gap-2 rounded-xl bg-sand-50 px-4 py-3">
              <span className="flex items-center gap-2 font-medium">{i === 0 ? <Trophy className="h-4 w-4 text-amber-500" /> : null}{s.name} <span className="text-xs text-[#7A8783]">{s.reasons?.join(' • ')}</span></span>
              <span className="rounded-full bg-brand-600 px-3 py-1 text-sm font-bold text-white">{s.score}</span>
            </li>
          ))}
        </ol>
        {suggestions.length === 0 ? <p className="mt-3 text-sm text-[#7A8783]">Pick a category and destination, then rank. <Link href="/admin/bookings" className="font-semibold text-brand-700 underline">Manual assignment still lives in Bookings →</Link></p> : null}
      </div>
      <div className="card p-5">
        <p className="font-display text-xl">Backup-driver flow</p>
        <p className="mt-1 text-sm text-[#5A6A66]">When a driver cancels (Bookings → transition <b>DRIVER_CANCEL</b>), the booking returns to <b>CONFIRMED</b> for reassignment, the customer is refunded/credited per policy and the next-ranked driver is suggested here. Reliability hits are recorded on the driver profile.</p>
      </div>
    </div>
  );
}
