'use client';

import Link from 'next/link';
import { useEffect, useMemo, useState } from 'react';
import { ArrowRight, Car, CalendarCheck, IndianRupee, AlertTriangle, Clock, MapPin, ShieldCheck, Activity, SlidersHorizontal } from 'lucide-react';
import { useAppStore } from '@/lib/store';
import { useHydrated } from '@/lib/use-hydrated';
import { formatPaise, formatDateTime } from '@/lib/utils';
import { api, isApiEnabled } from '@/lib/api';
import { Reveal, Stagger, StaggerItem } from '@/components/ui/Reveal';
import { AnimatedNumber } from '@/components/ui/AnimatedNumber';

type Row = {
  bookingNumber: string;
  route: string;
  pickup: string;
  vehicle: string;
  total: number;
  status: string;
  driver: string;
  source: 'api' | 'local' | 'demo';
};

const demoBookings: Row[] = [
  { bookingNumber: 'GC261210-A1B2C', route: 'Chandigarh → Shimla', pickup: '2026-12-11T04:30:00.000Z', vehicle: 'Sedan', total: 225960, status: 'CONFIRMED', driver: 'Suresh Thakur', source: 'demo' },
  { bookingNumber: 'GC261210-D4E5F', route: 'Chandigarh Airport → Manali', pickup: '2026-12-12T01:30:00.000Z', vehicle: 'Innova Crysta', total: 892500, status: 'DRIVER_ASSIGNED', driver: 'Vikram Rana', source: 'demo' },
  { bookingNumber: 'GC261209-G7H8I', route: 'Dharamshala → Chandigarh', pickup: '2026-12-10T03:00:00.000Z', vehicle: 'Ertiga', total: 498750, status: 'COMPLETED', driver: 'Amit Sharma', source: 'demo' },
  { bookingNumber: 'GC261209-J1K2L', route: 'Chandigarh → Kasauli', pickup: '2026-12-10T05:30:00.000Z', vehicle: 'Hatchback', total: 136500, status: 'CANCELLED_BY_CUSTOMER', driver: '—', source: 'demo' },
];

export default function AdminDashboard() {
  const hydrated = useHydrated();
  const storeBookings = useAppStore((s) => s.bookings);
  const [apiRows, setApiRows] = useState<Row[]>([]);
  const [audit, setAudit] = useState<any[]>([]);
  const [pub, setPub] = useState<any>(null);

  useEffect(() => {
    let alive = true;
    api
      .getPublicSettings()
      .then((r: any) => { if (alive && r?.data) setPub(r.data); })
      .catch(() => { /* defaults shown */ });
    return () => { alive = false; };
  }, []);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    let cancelled = false;
    const load = async () => {
      if (!isApiEnabled()) return;
      setLoading(true);
      try {
        const [bRes, aRes] = await Promise.all([
          api.listBookings().catch(() => ({ data: [] })),
          apiFetchAudit().catch(() => ({ data: [] })),
        ]);
        if (cancelled) return;
        const rows: Row[] = (bRes.data || []).map((b: any) => ({
          bookingNumber: b.bookingNumber,
          route: `${b.pickupAddress || b.quote?.snapshot?.routeId || 'Pickup'} → ${b.dropAddress || 'Drop'}`,
          pickup: b.quote?.snapshot?.pickupAt || b.createdAt,
          vehicle: b.quote?.snapshot?.vehicleCategorySlug || '—',
          total: b.quote?.snapshot?.totalPaise || 0,
          status: b.status,
          driver: b.driver?.name || 'Unassigned',
          source: 'api' as const,
        }));
        setApiRows(rows);
        setAudit((aRes.data || []).slice(0, 6));
      } finally {
        if (!cancelled) setLoading(false);
      }
    };
    load();
    return () => { cancelled = true; };
  }, []);

  const liveBookings: Row[] = hydrated ? storeBookings.map((b) => ({
    bookingNumber: b.bookingNumber,
    route: `${b.from.name} → ${b.to.name}`,
    pickup: new Date(b.search.pickupAt).toISOString(),
    vehicle: b.vehicleName,
    total: b.fare.totalPaise,
    status: b.status,
    driver: 'Unassigned',
    source: 'local' as const,
  })) : [];

  const all = useMemo(() => {
    const base = apiRows.length > 0 ? [...apiRows, ...liveBookings, ...demoBookings] : [...liveBookings, ...demoBookings];
    // de-dupe by bookingNumber preferring api/local
    const seen = new Set<string>();
    return base.filter((r) => { if (seen.has(r.bookingNumber)) return false; seen.add(r.bookingNumber); return true; }).slice(0, 8);
  }, [apiRows, liveBookings]);

  const kpis = useMemo(() => {
    const source = apiRows.length > 0 ? apiRows : all;
    const active = source.filter((b) => ['CONFIRMED', 'DRIVER_ASSIGNED', 'EN_ROUTE_TO_PICKUP', 'PICKED_UP', 'IN_TRANSIT'].includes(b.status)).length;
    const confirmed = source.filter((b) => b.status === 'CONFIRMED' || b.status === 'DRIVER_ASSIGNED').length;
    const revenue = source.filter((b) => !String(b.status).startsWith('CANCELLED')).reduce((s, b) => s + (b.total || 0), 0);
    return [
      { label: "Today's bookings", value: <AnimatedNumber value={source.length} />, sub: apiRows.length > 0 ? 'Live from API' : 'Demo + local', icon: CalendarCheck, tone: 'text-brand-700 bg-brand-50', ring: 'ring-brand-100' },
      { label: 'Active trips', value: <AnimatedNumber value={active} />, sub: `${confirmed} confirmed/assigned`, icon: Car, tone: 'text-saffron-700 bg-saffron-50', ring: 'ring-saffron-100' },
      { label: 'Revenue (shown)', value: <AnimatedNumber value={revenue / 100} decimals={2} grouped prefix="₹" />, sub: 'Gross fare total', icon: IndianRupee, tone: 'text-emerald-700 bg-emerald-50', ring: 'ring-emerald-100' },
      { label: 'System', value: apiRows.length > 0 ? 'Live' : 'Demo', sub: loading ? 'Refreshing…' : 'API connection ready', icon: apiRows.length > 0 ? Activity : AlertTriangle, tone: apiRows.length > 0 ? 'text-sky-700 bg-sky-50' : 'text-amber-700 bg-amber-50', ring: apiRows.length > 0 ? 'ring-sky-100' : 'ring-amber-100' },
    ];
  }, [apiRows, all, loading]);

  return (
    <div className="space-y-6">
      <Stagger className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {kpis.map((k) => (
          <StaggerItem key={k.label}>
            <div className="group card relative overflow-hidden border-[#E3DDD2] bg-white/85 p-5 shadow-[0_10px_28px_rgba(22,34,29,0.05)] backdrop-blur transition duration-300 hover:-translate-y-0.5 hover:shadow-[0_18px_40px_rgba(22,34,29,0.09)]">
              <div className="absolute -right-6 -top-6 h-20 w-20 rounded-full bg-sand-100/80 transition group-hover:scale-110" />
              <div className="relative flex items-start justify-between gap-3">
                <div>
                  <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-[#7A8783]">{k.label}</p>
                  <p className="mt-2 font-display text-3xl font-semibold tracking-tight text-ink-950">{k.value}</p>
                  <p className="mt-1 text-xs text-[#6B7C76]">{k.sub}</p>
                </div>
                <div className={`flex h-11 w-11 items-center justify-center rounded-2xl ring-1 ${k.tone} ${k.ring}`}>
                  <k.icon className="h-5 w-5" />
                </div>
              </div>
            </div>
          </StaggerItem>
        ))}
      </Stagger>

      <div className="grid gap-6 xl:grid-cols-12">
        <Reveal className="xl:col-span-8">
          <div className="card overflow-hidden border-[#E3DDD2] bg-white/85 shadow-[0_10px_30px_rgba(22,34,29,0.05)] backdrop-blur">
            <div className="flex items-center justify-between gap-4 border-b border-[#ECEAE5] bg-gradient-to-r from-brand-50/60 to-transparent px-5 py-4">
              <div>
                <h2 className="font-display text-xl font-semibold text-ink-950">Recent bookings</h2>
                <p className="mt-0.5 text-xs text-[#6B7C76]">Latest corridor activity {apiRows.length > 0 ? <span className="font-medium text-brand-700">· live API</span> : <span>· demo/local</span>}</p>
              </div>
              <Link href="/admin/bookings" className="inline-flex items-center gap-1 rounded-lg px-2 py-1 text-sm font-semibold text-brand-700 transition hover:bg-brand-50 hover:text-brand-800">
                View all <ArrowRight className="h-4 w-4" />
              </Link>
            </div>
            <div className="overflow-x-auto">
              <table className="min-w-full text-left text-sm">
                <thead className="bg-sand-50/80 text-[11px] uppercase tracking-[0.12em] text-[#6B7C76]">
                  <tr>
                    <th className="px-5 py-3 font-semibold">Booking</th>
                    <th className="px-5 py-3 font-semibold">Route</th>
                    <th className="px-5 py-3 font-semibold">Pickup</th>
                    <th className="px-5 py-3 font-semibold">Total</th>
                    <th className="px-5 py-3 font-semibold">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#ECEAE5]">
                  {all.map((r, i) => (
                    <tr key={r.bookingNumber + i} className="transition-colors hover:bg-brand-50/30">
                      <td className="px-5 py-3">
                        <p className="font-mono text-xs font-semibold text-ink-900">{r.bookingNumber}</p>
                        <p className="mt-0.5 text-[11px] text-[#7A8783]">{r.vehicle} · {r.driver}</p>
                      </td>
                      <td className="px-5 py-3 text-[#4D5F59]"><span className="line-clamp-1" title={r.route}>{r.route}</span></td>
                      <td className="px-5 py-3 text-[#5A6A66] whitespace-nowrap text-xs">{formatDateTime(r.pickup)}</td>
                      <td className="px-5 py-3 font-semibold text-ink-900 whitespace-nowrap">{formatPaise(r.total)}</td>
                      <td className="px-5 py-3"><StatusPill status={r.status} /></td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </Reveal>

        <Reveal delay={0.08} className="xl:col-span-4">
          <div className="space-y-6">
            <div className="card border-[#E3DDD2] bg-white/85 p-5 shadow-[0_10px_30px_rgba(22,34,29,0.05)] backdrop-blur">
              <div className="flex items-center justify-between gap-3">
                <h2 className="flex items-center gap-2 font-display text-lg font-semibold text-ink-950">
                  <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-gradient-to-br from-brand-100 to-brand-200/60 text-brand-700 ring-1 ring-brand-200"><SlidersHorizontal className="h-4 w-4" aria-hidden /></span>
                  Site control
                </h2>
                <Link href="/admin/settings" className="inline-flex items-center gap-1 rounded-lg px-2 py-1 text-sm font-semibold text-brand-700 transition hover:bg-brand-50 hover:text-brand-800">
                  Manage <ArrowRight className="h-4 w-4" aria-hidden />
                </Link>
              </div>
              <ul className="mt-4 space-y-2.5 text-sm">
                <li className="flex items-center justify-between gap-3">
                  <span className="text-[#5A6A66]">New bookings</span>
                  <span className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ring-1 ${pub?.bookingsOpen === false ? 'bg-amber-50 text-amber-700 ring-amber-200' : 'bg-emerald-50 text-emerald-700 ring-emerald-200'}`}>
                    {pub?.bookingsOpen === false ? 'Paused' : 'Open'}
                  </span>
                </li>
                <li className="flex items-center justify-between gap-3">
                  <span className="text-[#5A6A66]">Maintenance mode</span>
                  <span className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ring-1 ${pub?.maintenanceMode ? 'bg-red-50 text-red-700 ring-red-200' : 'bg-emerald-50 text-emerald-700 ring-emerald-200'}`}>
                    {pub?.maintenanceMode ? 'ON — site down' : 'Off — site live'}
                  </span>
                </li>
                <li className="flex items-center justify-between gap-3">
                  <span className="text-[#5A6A66]">Announcement bar</span>
                  <span className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ring-1 ${pub?.announcementEnabled ? 'bg-saffron-50 text-saffron-700 ring-saffron-200' : 'bg-sand-100 text-[#5A6A66] ring-[#E3DED2]'}`}>
                    {pub?.announcementEnabled ? 'Live' : 'Hidden'}
                  </span>
                </li>
              </ul>
            </div>

            <div className="card border-[#E3DDD2] bg-white/85 p-5 shadow-[0_10px_30px_rgba(22,34,29,0.05)] backdrop-blur">
              <h2 className="font-display text-lg font-semibold text-ink-950">Ops snapshot</h2>
              <ul className="mt-4 space-y-4 text-sm">
                <li className="flex gap-3">
                  <div className="mt-0.5 flex h-9 w-9 items-center justify-center rounded-xl bg-saffron-50 text-saffron-600 ring-1 ring-saffron-100"><Clock className="h-4 w-4" /></div>
                  <div>
                    <p className="font-medium text-ink-900">Peak departure window</p>
                    <p className="text-[#6B7C76]">04:00–07:00 AM for Shimla/Manali. Keep drivers pre-assigned.</p>
                  </div>
                </li>
                <li className="flex gap-3">
                  <div className="mt-0.5 flex h-9 w-9 items-center justify-center rounded-xl bg-brand-50 text-brand-700 ring-1 ring-brand-100"><MapPin className="h-4 w-4" /></div>
                  <div>
                    <p className="font-medium text-ink-900">Corridor focus</p>
                    <p className="text-[#6B7C76]">Chandigarh ↔ Shimla & Manali. Confirm pickup points the evening before.</p>
                  </div>
                </li>
                <li className="flex gap-3">
                  <div className="mt-0.5 flex h-9 w-9 items-center justify-center rounded-xl bg-emerald-50 text-emerald-700 ring-1 ring-emerald-100"><ShieldCheck className="h-4 w-4" /></div>
                  <div>
                    <p className="font-medium text-ink-900">Trust checks</p>
                    <p className="text-[#6B7C76]">Verify vehicle docs and share driver details before pickup.</p>
                  </div>
                </li>
              </ul>
            </div>

            <div className="card border-[#E3DDD2] bg-white/85 p-5 shadow-[0_10px_30px_rgba(22,34,29,0.05)] backdrop-blur">
              <div className="flex items-center justify-between gap-3">
                <h2 className="font-display text-lg font-semibold text-ink-950">Recent admin actions</h2>
                <span className="rounded-full bg-sand-100 px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-[#6B7C76]">Audit</span>
              </div>
              <div className="mt-4 space-y-3">
                {audit.length === 0 ? (
                  <p className="rounded-xl border border-dashed border-[#DDD7CB] bg-sand-50/60 px-3 py-4 text-xs text-[#7A8783]">
                    No audit entries yet. Assign a driver or confirm cash from <span className="font-medium text-brand-700">Bookings</span> to see audited actions here.
                  </p>
                ) : audit.map((a: any) => (
                  <div key={a.id} className="flex items-start gap-3 rounded-xl border border-[#ECEAE5] bg-[#FAFAF7] px-3 py-2.5">
                    <div className="mt-0.5 h-2 w-2 rounded-full bg-brand-500" />
                    <div className="min-w-0">
                      <p className="truncate text-xs font-semibold text-ink-900">{formatAuditAction(a.action)}</p>
                      <p className="mt-0.5 text-[11px] text-[#6B7C76]">
                        {a.resourceType}{a.resourceId ? ` · ${String(a.resourceId).slice(0, 8)}` : ''} · {a.actorPhone || a.actorRole || 'system'}
                      </p>
                      <p className="mt-0.5 text-[10px] text-[#8A9692]">{new Date(a.at).toLocaleString('en-IN')}</p>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </Reveal>
      </div>
    </div>
  );
}

async function apiFetchAudit() {
  // lazy import to avoid circular issues in module init; use api client base
  const base = process.env.NEXT_PUBLIC_API_BASE_URL || '/v1';
  const { getAdminSession } = await import('@/lib/admin-auth');
  const session = getAdminSession();
  const headers: Record<string, string> = { 'Content-Type': 'application/json' };
  if (session?.accessToken) headers['Authorization'] = `Bearer ${session.accessToken}`;
  const res = await fetch(`${base}/admin/audit?limit=10`, { headers, cache: 'no-store' });
  if (!res.ok) throw new Error(`Audit ${res.status}`);
  return res.json();
}

function formatAuditAction(action: string) {
  return action.replace(/^BOOKING_/, 'Booking ').replace(/_/g, ' ').toLowerCase().replace(/(^|\s)\S/g, (t) => t.toUpperCase());
}

function StatusPill({ status }: { status: string }) {
  const map: Record<string, string> = {
    CONFIRMED: 'bg-emerald-50 text-emerald-700 ring-emerald-200',
    DRIVER_ASSIGNED: 'bg-brand-50 text-brand-700 ring-brand-200',
    COMPLETED: 'bg-sky-50 text-sky-700 ring-sky-200',
    CANCELLED_BY_CUSTOMER: 'bg-red-50 text-red-700 ring-red-200',
    CANCELLED_BY_DRIVER: 'bg-red-50 text-red-700 ring-red-200',
    CANCELLED_BY_OPS: 'bg-red-50 text-red-700 ring-red-200',
    PENDING_PAYMENT: 'bg-amber-50 text-amber-800 ring-amber-200',
  };
  const label = status.replaceAll('_', ' ').toLowerCase().replace(/(^|\s)\S/g, (t) => t.toUpperCase());
  return <span className={`inline-flex rounded-full px-2.5 py-1 text-[11px] font-semibold ring-1 ring-inset ${map[status] || 'bg-gray-100 text-gray-700 ring-gray-200'}`}>{label}</span>;
}
