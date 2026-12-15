'use client';
import { useEffect, useState } from 'react';
import { BarChart3, RefreshCw, CalendarCheck, IndianRupee, Wallet, TrendingUp, Car, LifeBuoy, Route } from 'lucide-react';
import { api } from '@/lib/api';
import { formatPaise } from '@/lib/utils';

function Bar({ value, max }: { value: number; max: number }) {
  const pct = max > 0 ? Math.max(4, Math.round((value / max) * 100)) : 0;
  return (
    <div className="h-2 flex-1 overflow-hidden rounded-full bg-sand-100">
      <div className="h-full rounded-full bg-brand-600 transition-all" style={{ width: `${pct}%` }} />
    </div>
  );
}

function Kpi({ icon: Icon, label, value, sub }: { icon: any; label: string; value: string; sub: string }) {
  return (
    <div className="card p-5">
      <p className="flex items-center gap-2 text-sm font-medium text-[#5A6A66]"><Icon className="h-4 w-4 text-brand-600" /> {label}</p>
      <p className="mt-2 font-display text-2xl font-semibold">{value}</p>
      <p className="mt-1 text-xs text-[#7A8783]">{sub}</p>
    </div>
  );
}

export default function AdminAnalytics() {
  const [data, setData] = useState<any>(null);
  const [msg, setMsg] = useState('');
  const [loading, setLoading] = useState(false);

  const load = async () => {
    setLoading(true);
    try {
      const r: any = await api.adminAnalytics();
      setData(r?.data ?? r);
      setMsg('');
    } catch (err: any) {
      setMsg(err?.message || 'Could not load analytics (admin login required).');
    } finally {
      setLoading(false);
    }
  };
  useEffect(() => { void load(); }, []);

  const b = data?.bookings;
  const rev = data?.revenue;
  const dem = data?.demand;
  const sup = data?.supply;
  const theo = data?.support;
  const pay = data?.payouts;
  const statusRows: [string, number][] = b ? (Object.entries(b.byStatus) as [string, number][]).sort((x, y) => y[1] - x[1]) : [];
  const statusMax = statusRows.reduce((m, [, v]) => Math.max(m, v as number), 0);
  const routeMax = (dem?.topRoutes || []).reduce((m: number, r: any) => Math.max(m, r.count), 0);

  return (
    <div className="grid gap-5">
      <div className="card p-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <p className="flex items-center gap-2 font-display text-xl"><BarChart3 className="h-5 w-5 text-brand-600" /> Analytics overview</p>
          <button onClick={() => void load()} className="inline-flex items-center gap-2 rounded-xl border border-[#D8D3C9] bg-white px-3 py-2 text-sm font-medium text-[#5A6A66] transition hover:bg-brand-50">
            <RefreshCw className={`h-4 w-4 ${loading ? 'animate-spin' : ''}`} /> Refresh
          </button>
        </div>
        <p className="mt-1 text-sm text-[#5A6A66]">
          Live numbers from bookings, demand capture, supply and support. <b>Earned gross</b> counts completed-trip fares only;
          <b> pipeline</b> is the value of active bookings. Commission is our flat 12% — driver payout is the remaining 88%.
        </p>
        {msg ? <p className="mt-3 rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700">{msg}</p> : null}
      </div>

      {!data ? (
        <div className="card p-5 text-sm text-[#7A8783]">{loading ? 'Loading analytics…' : 'No data yet — sign in as admin and hit Refresh.'}</div>
      ) : (
        <>
          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
            <Kpi icon={CalendarCheck} label="Bookings" value={String(b?.total ?? 0)} sub={`${b?.active ?? 0} active • ${b?.completed ?? 0} completed • ${b?.cancelled ?? 0} cancelled (${b?.cancellationRatePct ?? 0}% cancellation)`} />
            <Kpi icon={IndianRupee} label="Earned gross (completed)" value={formatPaise(rev?.earnedGrossPaise || 0)} sub={`avg completed fare ${formatPaise(rev?.avgCompletedFarePaise || 0)}`} />
            <Kpi icon={Wallet} label="Commission earned (12%)" value={formatPaise(rev?.commissionPaise || 0)} sub={`driver payout ${formatPaise(rev?.driverPayoutPaise || 0)} • collected ${formatPaise(rev?.collectedPaise || 0)}`} />
            <Kpi icon={TrendingUp} label="Pipeline (active bookings)" value={formatPaise(rev?.pipelineGrossPaise || 0)} sub={`${b?.awaitingPayment ?? 0} awaiting payment • ${b?.draft ?? 0} draft`} />
          </div>

          <div className="grid gap-5 lg:grid-cols-2">
            <div className="card p-5">
              <p className="font-display text-lg">Bookings by status</p>
              {statusRows.length === 0 ? <p className="mt-2 text-sm text-[#7A8783]">No bookings yet. New trips will appear here instantly.</p> : (
                <div className="mt-3 grid gap-2.5">
                  {statusRows.map(([s, v]) => (
                    <div key={s} className="flex items-center gap-3 text-sm">
                      <span className="w-44 shrink-0 font-medium text-[#3E4F49]">{s.replaceAll('_', ' ')}</span>
                      <Bar value={v as number} max={statusMax} />
                      <span className="w-8 text-right font-semibold">{v}</span>
                    </div>
                  ))}
                </div>
              )}
            </div>

            <div className="card p-5">
              <p className="flex items-center gap-2 font-display text-lg"><Route className="h-5 w-5 text-brand-600" /> Top unserved demand</p>
              {(dem?.topRoutes || []).length === 0 ? <p className="mt-2 text-sm text-[#7A8783]">No demand captured yet — searches from the “Notify me” form and WhatsApp misses land here.</p> : (
                <div className="mt-3 grid gap-2.5">
                  {dem.topRoutes.map((r: any) => (
                    <div key={`${r.from}-${r.to}`} className="flex items-center gap-3 text-sm">
                      <span className="w-44 shrink-0 font-medium text-[#3E4F49]">{r.from} → {r.to}</span>
                      <Bar value={r.count} max={routeMax} />
                      <span className="w-8 text-right font-semibold">{r.count}</span>
                    </div>
                  ))}
                </div>
              )}
              <p className="mt-3 text-xs text-[#7A8783]">{dem?.totalSearches ?? 0} searches across {dem?.uniqueRoutes ?? 0} routes. Prove a route here, then activate it — no pricing code change needed.</p>
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-3">
            <div className="card p-5">
              <p className="flex items-center gap-2 text-sm font-medium text-[#5A6A66]"><Car className="h-4 w-4 text-brand-600" /> Supply right now</p>
              <p className="mt-2 text-sm"><b>{sup?.driversAvailable ?? 0}</b> drivers available • <b>{sup?.driversOnTrip ?? 0}</b> on trip • <b>{sup?.driversOffline ?? 0}</b> offline</p>
              <p className="mt-1 text-xs text-[#7A8783]">{sup?.driversTotal ?? 0} drivers registered • {sup?.emptyLegsLive ?? 0} empty-leg cars live for return trips</p>
            </div>
            <div className="card p-5">
              <p className="flex items-center gap-2 text-sm font-medium text-[#5A6A66]"><LifeBuoy className="h-4 w-4 text-brand-600" /> Support load</p>
              <p className="mt-2 text-sm"><b>{theo?.ticketsOpen ?? 0}</b> tickets open • <b>{theo?.ticketsResolved ?? 0}</b> resolved</p>
              <p className="mt-1 text-xs text-[#7A8783]">{theo?.ticketsTotal ?? 0} tickets total — triage in the Tickets workspace.</p>
            </div>
            <div className="card p-5">
              <p className="flex items-center gap-2 text-sm font-medium text-[#5A6A66]"><Wallet className="h-4 w-4 text-brand-600" /> Driver payouts</p>
              <p className="mt-2 text-sm"><b>{pay?.readyCount ?? 0}</b> payouts ready • <b>{formatPaise(pay?.totalPayoutPaise || 0)}</b> due Tuesday</p>
              <p className="mt-1 text-xs text-[#7A8783]">{pay?.driversWithPayouts ?? 0} drivers • gross {formatPaise(pay?.totalGrossPaise || 0)} before 12% commission</p>
            </div>
          </div>

          <p className="text-xs text-[#7A8783]">Generated {data.generatedAt ? new Date(data.generatedAt).toLocaleString('en-IN') : '—'} • figures refresh on demand, no warehouse needed at this scale.</p>
        </>
      )}
    </div>
  );
}
