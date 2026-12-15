'use client';
import { useEffect, useMemo, useState } from 'react';
import { MapPinned, RefreshCw } from 'lucide-react';
import { api } from '@/lib/api';

type DemandEntry = { id: string; from: string; to: string; phone?: string; note?: string; at?: string };

export default function AdminDemand() {
  const [list, setList] = useState<DemandEntry[]>([]);
  const [msg, setMsg] = useState('');
  const [loading, setLoading] = useState(false);

  const load = async () => {
    setLoading(true);
    try {
      const r: any = await api.listDemand();
      const arr = Array.isArray(r?.data) ? r.data : Array.isArray(r) ? r : [];
      setList(arr);
      setMsg('');
    } catch (err: any) {
      setMsg(err?.message || 'Could not load demand (admin login required).');
    } finally {
      setLoading(false);
    }
  };
  useEffect(() => { void load(); }, []);

  const stats = useMemo(() => {
    const counts = new Map<string, number>();
    for (const d of list) {
      const key = `${(d.from || '').trim()} → ${(d.to || '').trim()}`.toLowerCase();
      counts.set(key, (counts.get(key) || 0) + 1);
    }
    const top = [...counts.entries()].sort((a, b) => b[1] - a[1]);
    return { total: list.length, uniqueRoutes: counts.size, top };
  }, [list]);

  const fmtDate = (at?: string) => {
    if (!at) return '—';
    const d = new Date(at);
    return isNaN(d.getTime()) ? at : d.toLocaleString('en-IN', { day: '2-digit', month: 'short', hour: '2-digit', minute: '2-digit' });
  };

  return (
    <div className="grid gap-5">
      <div className="card p-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <p className="flex items-center gap-2 font-display text-xl"><MapPinned className="h-5 w-5 text-brand-600" /> Demand capture</p>
          <button onClick={() => void load()} className="inline-flex items-center gap-2 rounded-xl border border-[#D8D3C9] bg-white px-3 py-2 text-sm font-medium text-[#5A6A66] transition hover:bg-brand-50">
            <RefreshCw className={`h-4 w-4 ${loading ? 'animate-spin' : ''}`} /> Refresh
          </button>
        </div>
        <p className="mt-1 text-sm text-[#5A6A66]">
          Unserved-route searches logged from the “Notify me” form and WhatsApp misses. Use the top routes to prioritise the next city launches — no code change needed to activate a route once demand is proven.
        </p>
        {msg ? <p className="mt-2 text-sm text-brand-700">{msg}</p> : null}
        <div className="mt-4 grid gap-3 sm:grid-cols-3">
          <div className="rounded-2xl bg-brand-50 p-4">
            <p className="text-xs font-semibold uppercase tracking-[0.14em] text-brand-700">Total requests</p>
            <p className="mt-1 font-display text-3xl text-ink-950">{stats.total}</p>
          </div>
          <div className="rounded-2xl bg-brand-50 p-4">
            <p className="text-xs font-semibold uppercase tracking-[0.14em] text-brand-700">Unique routes asked</p>
            <p className="mt-1 font-display text-3xl text-ink-950">{stats.uniqueRoutes}</p>
          </div>
          <div className="rounded-2xl bg-brand-50 p-4">
            <p className="text-xs font-semibold uppercase tracking-[0.14em] text-brand-700">Hottest route</p>
            <p className="mt-1 text-sm font-medium capitalize text-ink-950">{stats.top[0] ? `${stats.top[0][0]} ×${stats.top[0][1]}` : '—'}</p>
          </div>
        </div>
        {stats.top.length > 0 ? (
          <div className="mt-4 flex flex-wrap gap-2">
            {stats.top.slice(0, 8).map(([route, n]) => (
              <span key={route} className="rounded-full bg-white px-3 py-1 text-xs font-medium capitalize text-[#5A6A66] shadow-sm">{route} <b className="text-brand-700">×{n}</b></span>
            ))}
          </div>
        ) : null}
      </div>

      <div className="card divide-y divide-[#F0EBE2] p-2">
        {list.map((d) => (
          <div key={d.id} className="flex flex-wrap items-center justify-between gap-2 px-3 py-3 text-sm">
            <span><b className="capitalize">{d.from}</b> → <b className="capitalize">{d.to}</b>{d.note ? <span className="text-[#7A8783]"> — {d.note}</span> : null}</span>
            <span className="text-[#7A8783]">{d.phone || 'no phone'} • {fmtDate(d.at)}</span>
          </div>
        ))}
        {list.length === 0 ? (
          <p className="px-3 py-4 text-sm text-[#7A8783]">No demand logged yet. Entries appear here when customers search routes we don’t serve yet (e.g. “Notify me” on /routes).</p>
        ) : null}
      </div>
    </div>
  );
}
