'use client';

import { useEffect, useMemo, useState } from 'react';
import { Search, Filter, RefreshCw, UserCheck, FileText, Phone } from 'lucide-react';
import { useAppStore } from '@/lib/store';
import { useHydrated } from '@/lib/use-hydrated';
import { formatPaise, formatDateTime } from '@/lib/utils';
import { api, isApiEnabled } from '@/lib/api';

type Row = {
  id?: string;
  bookingNumber: string;
  customer: string;
  phone: string;
  route: string;
  pickup: string;
  vehicle: string;
  total: number;
  status: string;
  payment: string;
  source: 'api' | 'live' | 'demo';
  driver?: { name: string; phone: string; vehicleNumber: string; vehicleModel: string } | null;
};

const demo: Row[] = [
  { bookingNumber: 'GC261210-A1B2C', customer: 'Ankit Sharma', phone: '98****2211', route: 'Chandigarh → Shimla', pickup: '2026-12-11T04:30:00.000Z', vehicle: 'SEDAN', total: 225960, status: 'CONFIRMED', payment: 'PARTIAL_ADVANCE', source: 'demo' },
  { bookingNumber: 'GC261210-D4E5F', customer: 'Priya Mehta', phone: '99****8800', route: 'Chandigarh Airport → Manali', pickup: '2026-12-12T01:30:00.000Z', vehicle: 'SUV_INNOVA_CRYSTA', total: 892500, status: 'DRIVER_ASSIGNED', payment: 'FULL', source: 'demo', driver: { name: 'Suresh Kumar', phone: '+91 98160 11102', vehicleNumber: 'HP 01 B 7788', vehicleModel: 'Toyota Innova Crysta' } },
  { bookingNumber: 'GC261209-G7H8I', customer: 'Rohit Kumar', phone: '97****3344', route: 'Dharamshala → Chandigarh', pickup: '2026-12-10T03:00:00.000Z', vehicle: 'SUV_ERtIGA', total: 498750, status: 'COMPLETED', payment: 'PARTIAL_ADVANCE', source: 'demo' },
];

export default function AdminBookingsPage() {
  const hydrated = useHydrated();
  const storeBookings = useAppStore((s) => s.bookings);
  const [q, setQ] = useState('');
  const [status, setStatus] = useState('ALL');
  const [apiRows, setApiRows] = useState<Row[]>([]);
  const [drivers, setDrivers] = useState<any[]>([]);
  const [loading, setLoading] = useState(false);
  const [assigningId, setAssigningId] = useState<string | null>(null);
  const [selectedDriver, setSelectedDriver] = useState<Record<string, string>>({});
  const [notice, setNotice] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);

  const load = async () => {
    if (!isApiEnabled()) return;
    setLoading(true);
    try {
      const [bRes, dRes] = await Promise.all([api.listBookings(), api.listDrivers()]);
      const rows: Row[] = (bRes.data || []).map((b: any) => ({
        id: b.id,
        bookingNumber: b.bookingNumber,
        customer: b.customer?.name || '—',
        phone: b.customer?.phone || '—',
        route: `${b.pickupAddress || b.quote?.snapshot?.routeId || 'Pickup'} → ${b.dropAddress || 'Drop'}`,
        pickup: b.quote?.snapshot?.pickupAt || b.createdAt,
        vehicle: b.quote?.snapshot?.vehicleCategorySlug || '—',
        total: b.quote?.snapshot?.totalPaise || 0,
        status: b.status,
        payment: b.paymentCollectionType,
        source: 'api' as const,
        driver: b.driver || null,
      }));
      setApiRows(rows);
      setDrivers(dRes.data || []);
    } catch (e: any) {
      // API may be down or empty; keep demo/local rows
      console.warn('Admin bookings API load failed:', e?.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { load(); }, []);

  const localRows: Row[] = hydrated ? storeBookings.map((b) => ({
    id: b.id,
    bookingNumber: b.bookingNumber,
    customer: b.traveller.name,
    phone: b.traveller.phone,
    route: `${b.from.name} → ${b.to.name}`,
    pickup: new Date(b.search.pickupAt).toISOString(),
    vehicle: b.vehicleName,
    total: b.fare.totalPaise,
    status: b.status,
    payment: b.paymentCollectionType,
    source: 'live' as const,
    driver: (b as any).driver || null,
  })) : [];

  const rows = useMemo(() => {
    // Prefer API rows; fall back to local+demo when API has none
    const base = apiRows.length > 0 ? [...apiRows, ...demo] : [...localRows, ...demo];
    return base.filter((r) => {
      if (status !== 'ALL' && r.status !== status) return false;
      if (q) {
        const hay = `${r.bookingNumber} ${r.customer} ${r.phone} ${r.route} ${r.id || ''}`.toLowerCase();
        if (!hay.includes(q.toLowerCase())) return false;
      }
      return true;
    });
  }, [apiRows, localRows, q, status]);

  const assign = async (row: Row) => {
    if (!row.id || row.source !== 'api') {
      setNotice({ type: 'err', text: 'This is a demo row. Create a booking through the site (API mode) to assign a driver live.' });
      return;
    }
    const driverId = selectedDriver[row.id] || drivers.find((d) => d.status === 'AVAILABLE')?.id;
    if (!driverId) { setNotice({ type: 'err', text: 'Select a driver first.' }); return; }
    setAssigningId(row.id);
    setNotice(null);
    try {
      await api.assignDriver(row.id, { driverId, actorId: 'admin_demo' });
      setNotice({ type: 'ok', text: `Driver assigned to ${row.bookingNumber}. Customer confirmation will show driver details.` });
      await load();
    } catch (e: any) {
      setNotice({ type: 'err', text: e?.message || 'Failed to assign driver.' });
    } finally {
      setAssigningId(null);
    }
  };

  const confirmCash = async (row: Row) => {
    if (!row.id || row.source !== 'api') {
      setNotice({ type: 'err', text: 'This is a demo row. Create a booking through the site (API mode) to confirm cash.' });
      return;
    }
    setAssigningId(row.id);
    setNotice(null);
    try {
      await api.confirmCash(row.id);
      setNotice({ type: 'ok', text: `Cash payment confirmed for ${row.bookingNumber}. Booking is now CONFIRMED.` });
      await load();
    } catch (e: any) {
      setNotice({ type: 'err', text: e?.message || 'Failed to confirm cash.' });
    } finally {
      setAssigningId(null);
    }
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-brand-700">Operations</p>
          <h2 className="mt-1 font-display text-3xl font-semibold tracking-tight text-ink-950">Bookings</h2>
          <p className="mt-1.5 text-sm text-[#6B7C76]">Manage bookings, assign drivers, and track status. {apiRows.length > 0 ? <span className="inline-flex items-center gap-1 font-medium text-brand-700"><span className="inline-block h-1.5 w-1.5 rounded-full bg-emerald-500" />Live API connected</span> : <span>Showing demo/local data (API has no bookings yet).</span>}</p>
        </div>
        <div className="flex flex-wrap gap-2">
          <div className="relative">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#7A8783]" />
            <input className="input-field py-2.5 pl-9 w-64" placeholder="Search booking, name, phone" value={q} onChange={(e) => setQ(e.target.value)} />
          </div>
          <div className="relative">
            <Filter className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#7A8783]" />
            <select className="input-field appearance-none py-2.5 pl-9 pr-8" value={status} onChange={(e) => setStatus(e.target.value)}>
              <option value="ALL">All statuses</option>
              <option value="PENDING_PAYMENT">Pending payment</option>
              <option value="CONFIRMED">Confirmed</option>
              <option value="DRIVER_ASSIGNED">Driver assigned</option>
              <option value="COMPLETED">Completed</option>
              <option value="CANCELLED_BY_CUSTOMER">Cancelled</option>
            </select>
          </div>
          <button onClick={load} className="btn-secondary py-2.5 px-3" title="Refresh">
            <RefreshCw className={`h-4 w-4 ${loading ? 'animate-spin' : ''}`} />
          </button>
        </div>
      </div>

      {notice && (
        <div className={`rounded-xl px-4 py-3 text-sm ${notice.type === 'ok' ? 'bg-emerald-50 text-emerald-800 border border-emerald-100' : 'bg-amber-50 text-amber-800 border border-amber-100'}`}>
          {notice.text}
        </div>
      )}

      <div className="card overflow-hidden border-[#E3DDD2] bg-white/85 shadow-[0_10px_30px_rgba(22,34,29,0.05)] backdrop-blur">
        <div className="overflow-x-auto">
          <table className="min-w-full text-left text-sm">
            <thead className="bg-sand-50/80 text-[11px] uppercase tracking-[0.12em] text-[#6B7C76]">
              <tr>
                <th className="px-5 py-3 font-semibold">Booking</th>
                <th className="px-5 py-3 font-semibold">Customer</th>
                <th className="px-5 py-3 font-semibold">Route</th>
                <th className="px-5 py-3 font-semibold">Pickup</th>
                <th className="px-5 py-3 font-semibold">Vehicle</th>
                <th className="px-5 py-3 font-semibold">Total</th>
                <th className="px-5 py-3 font-semibold">Status</th>
                <th className="px-5 py-3 font-semibold">Driver / Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#ECEAE5]">
              {rows.map((r, i) => (
                <tr key={(r.id || r.bookingNumber) + i} className="transition-colors hover:bg-brand-50/25">
                  <td className="px-5 py-3">
                    <p className="font-mono text-xs font-semibold text-ink-900">{r.bookingNumber}</p>
                    <span className={`mt-1 inline-block rounded px-1.5 py-0.5 text-[10px] font-semibold ${r.source === 'api' ? 'bg-brand-50 text-brand-700' : r.source === 'live' ? 'bg-emerald-50 text-emerald-700' : 'bg-gray-100 text-gray-600'}`}>
                      {r.source === 'api' ? 'API' : r.source === 'live' ? 'Local' : 'Demo'}
                    </span>
                  </td>
                  <td className="px-5 py-3">
                    <p className="font-medium text-ink-900">{r.customer}</p>
                    <p className="text-xs text-[#7A8783]">{r.phone}</p>
                  </td>
                  <td className="px-5 py-3 text-[#4D5F59] max-w-[180px]"><span className="line-clamp-2">{r.route}</span></td>
                  <td className="px-5 py-3 text-[#5A6A66] whitespace-nowrap text-xs">{formatDateTime(r.pickup)}</td>
                  <td className="px-5 py-3 text-[#4D5F59] text-xs">{r.vehicle}</td>
                  <td className="px-5 py-3 font-medium text-ink-900 whitespace-nowrap">{formatPaise(r.total)}</td>
                  <td className="px-5 py-3"><StatusPill status={r.status} /></td>
                  <td className="px-5 py-3">
                    {r.driver ? (
                      <div className="text-xs">
                        <p className="font-medium text-ink-900 flex items-center gap-1"><UserCheck className="h-3.5 w-3.5 text-brand-600" /> {r.driver.name}</p>
                        <p className="text-[#6B7C76]">{r.driver.vehicleModel} · {r.driver.vehicleNumber}</p>
                        <p className="text-[#7A8783] flex items-center gap-1"><Phone className="h-3 w-3" />{r.driver.phone}</p>
                        {r.source === 'api' && r.id && <a className="mt-1 inline-flex items-center gap-1 text-brand-700 hover:underline" href={`/book/invoice?id=${encodeURIComponent(r.id)}`} target="_blank"><FileText className="h-3 w-3" /> Invoice</a>}
                      </div>
                    ) : r.status === 'CONFIRMED' ? (
                      <div className="flex items-center gap-2">
                        <select
                          className="input-field py-1.5 px-2 text-xs w-40"
                          value={selectedDriver[r.id || ''] || ''}
                          onChange={(e) => r.id && setSelectedDriver((s) => ({ ...s, [r.id!]: e.target.value }))}
                        >
                          <option value="">Select driver</option>
                          {drivers.filter((d) => d.status === 'AVAILABLE' || d.id === selectedDriver[r.id || '']).map((d) => (
                            <option key={d.id} value={d.id}>{d.name} ({d.vehicleCategorySlug})</option>
                          ))}
                        </select>
                        <button
                          className="rounded-lg bg-brand-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-brand-700 disabled:opacity-60"
                          disabled={assigningId === r.id}
                          onClick={() => assign(r)}
                        >
                          {assigningId === r.id ? 'Assigning...' : 'Assign'}
                        </button>
                      </div>
                    ) : r.status === 'PENDING_PAYMENT' && r.source === 'api' ? (
                      <div className="flex items-center gap-2">
                        <button
                          className="rounded-lg bg-emerald-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-emerald-700 disabled:opacity-60"
                          disabled={assigningId === r.id}
                          onClick={() => confirmCash(r)}
                        >
                          {assigningId === r.id ? 'Confirming...' : 'Confirm cash'}
                        </button>
                        {r.id && <a className="inline-flex items-center gap-1 rounded-lg border border-[#D8D3C9] bg-white px-2.5 py-1.5 text-xs font-semibold text-[#5A6A66] hover:bg-brand-50" href={`/book/invoice?id=${encodeURIComponent(r.id)}`} target="_blank"><FileText className="h-3.5 w-3.5" /> Invoice</a>}
                      </div>
                    ) : r.source === 'api' && r.id ? (
                      <a className="inline-flex items-center gap-1 rounded-lg border border-[#D8D3C9] bg-white px-3 py-1.5 text-xs font-semibold text-[#5A6A66] hover:bg-brand-50" href={`/book/invoice?id=${encodeURIComponent(r.id)}`} target="_blank">
                        <FileText className="h-3.5 w-3.5" /> Invoice
                      </a>
                    ) : (
                      <span className="text-xs text-[#8A9692]">—</span>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        {rows.length === 0 && <div className="p-10 text-center text-sm text-[#6B7C76]">No bookings match this filter.</div>}
      </div>

      <div className="rounded-2xl border border-[#E6E2DA] bg-white/70 px-4 py-3 text-xs text-[#6B7C76] shadow-sm backdrop-blur">
        <span className="font-semibold text-ink-900">Ops note:</span> assignment calls the real API (<code className="font-mono text-[11px] text-brand-800">POST /v1/bookings/:id/assign-driver</code>), transitions the booking to <span className="font-medium text-brand-700">DRIVER_ASSIGNED</span>, and records an audit entry. Invoice is generated server-side. Demo rows are static.
      </div>
    </div>
  );
}

function StatusPill({ status }: { status: string }) {
  const map: Record<string, string> = {
    CONFIRMED: 'bg-emerald-50 text-emerald-700 ring-1 ring-emerald-200/60',
    DRIVER_ASSIGNED: 'bg-brand-50 text-brand-700 ring-1 ring-brand-200/60',
    DRIVER_EN_ROUTE: 'bg-sky-50 text-sky-700 ring-1 ring-sky-200/60',
    COMPLETED: 'bg-sky-50 text-sky-700 ring-1 ring-sky-200/60',
    CANCELLED_BY_CUSTOMER: 'bg-red-50 text-red-700 ring-1 ring-red-200/60',
    CANCELLED_BY_DRIVER: 'bg-red-50 text-red-700 ring-1 ring-red-200/60',
    IN_TRIP: 'bg-saffron-50 text-saffron-700 ring-1 ring-saffron-200/60',
    PENDING_PAYMENT: 'bg-amber-50 text-amber-700 ring-1 ring-amber-200/60',
  };
  return <span className={`inline-flex rounded-full px-2.5 py-1 text-[11px] font-semibold ${map[status] || 'bg-gray-100 text-gray-700'}`}>{status.replace(/_/g, ' ')}</span>;
}
