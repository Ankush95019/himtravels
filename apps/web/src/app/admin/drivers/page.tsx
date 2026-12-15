'use client';

import { useEffect, useState } from 'react';
import { Car, Pencil, Plus, ShieldCheck, Star, Trash2, Users, X } from 'lucide-react';
import { api } from '@/lib/api';
import { Select } from '@/components/ui/Select';
import { VEHICLE_CATEGORIES } from '@/lib/data';
import { cn } from '@/lib/utils';

interface DriverRow {
  id: string;
  name: string;
  phone: string;
  vehicleNumber: string;
  vehicleModel: string;
  vehicleCategorySlug: string;
  rating: number;
  languages: string[];
  hillCertified: boolean;
  status: string;
}

const EMPTY = {
  name: '', phone: '', vehicleNumber: '', vehicleModel: '',
  vehicleCategorySlug: 'SEDAN', rating: 4.5, languages: 'Hindi, English',
  hillCertified: false,
};

const STATUS_OPTIONS = [
  { value: 'AVAILABLE', label: 'Available' },
  { value: 'ON_TRIP', label: 'On trip' },
  { value: 'OFFLINE', label: 'Offline' },
  { value: 'SUSPENDED', label: 'Suspended' },
];

const STATUS_TONE: Record<string, string> = {
  AVAILABLE: 'bg-emerald-50 text-emerald-700 dark:bg-emerald-500/10',
  ON_TRIP: 'bg-sky-50 text-sky-700 dark:bg-sky-500/10',
  OFFLINE: 'bg-sand-100 text-[#5A6A66] dark:bg-white/5',
  SUSPENDED: 'bg-red-50 text-red-600 dark:bg-red-500/10',
};

const categoryLabel = (slug: string) =>
  VEHICLE_CATEGORIES.find((v) => v.slug === slug)?.shortName || slug;

export default function AdminDriversPage() {
  const [drivers, setDrivers] = useState<DriverRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [msg, setMsg] = useState('');
  const [editingId, setEditingId] = useState<string | null>(null);
  const [f, setF] = useState(EMPTY);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);

  const load = async () => {
    try {
      const r = await api.adminDrivers();
      setDrivers((r?.data || []) as DriverRow[]);
    } catch {
      setMsg('API offline — drivers will load when it is up.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { void load(); }, []);

  const resetForm = () => { setF(EMPTY); setEditingId(null); };

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    const payload = {
      name: f.name.trim(),
      phone: f.phone.trim(),
      vehicleNumber: f.vehicleNumber.trim().toUpperCase(),
      vehicleModel: f.vehicleModel.trim(),
      vehicleCategorySlug: f.vehicleCategorySlug,
      rating: Number(f.rating) || 4.5,
      languages: f.languages.split(',').map((x) => x.trim()).filter(Boolean).slice(0, 5),
      hillCertified: f.hillCertified,
    };
    try {
      if (editingId) {
        await api.updateDriver(editingId, payload);
        setMsg(`Driver ${payload.name} updated.`);
      } else {
        await api.createDriver(payload);
        setMsg(`Driver ${payload.name} added to the roster.`);
      }
      resetForm();
      void load();
    } catch (err: any) {
      setMsg(err?.message || 'Save failed — admin login required.');
    }
  };

  const startEdit = (d: DriverRow) => {
    setEditingId(d.id);
    setF({
      name: d.name, phone: d.phone, vehicleNumber: d.vehicleNumber,
      vehicleModel: d.vehicleModel, vehicleCategorySlug: d.vehicleCategorySlug,
      rating: d.rating, languages: (d.languages || []).join(', '),
      hillCertified: !!d.hillCertified,
    });
    setMsg('');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const setStatus = async (d: DriverRow, status: string) => {
    try {
      await api.updateDriver(d.id, { status });
      setDrivers((list) => list.map((x) => (x.id === d.id ? { ...x, status } : x)));
      setMsg(`Driver ${d.name} is now ${status.toLowerCase().replace('_', ' ')}.`);
    } catch (err: any) {
      setMsg(err?.message || 'Status update failed — admin login required.');
    }
  };

  const remove = async (d: DriverRow) => {
    try {
      await api.deleteDriver(d.id);
      if (editingId === d.id) resetForm();
      setConfirmDeleteId(null);
      setMsg(`Driver ${d.name} removed from the roster.`);
      void load();
    } catch (err: any) {
      setMsg(err?.message || 'Delete failed — admin login required.');
    }
  };

  const available = drivers.filter((d) => d.status === 'AVAILABLE').length;
  const onTrip = drivers.filter((d) => d.status === 'ON_TRIP').length;
  const suspended = drivers.filter((d) => d.status === 'SUSPENDED').length;
  const hillCount = drivers.filter((d) => d.hillCertified).length;

  return (
    <div className="grid gap-5">
      <div className="grid gap-4 sm:grid-cols-4">
        <SummaryCard icon={Users} label="Drivers" value={String(drivers.length)} sub={`${hillCount} hill-certified`} tone="text-brand-700 bg-brand-50 ring-brand-100" />
        <SummaryCard icon={CheckIcon} label="Available now" value={String(available)} sub="Ready for booking" tone="text-emerald-700 bg-emerald-50 ring-emerald-100" />
        <SummaryCard icon={Car} label="On trip" value={String(onTrip)} sub="Currently driving" tone="text-sky-700 bg-sky-50 ring-sky-100" />
        <SummaryCard icon={ShieldIcon} label="Suspended" value={String(suspended)} sub={suspended ? 'Cannot be assigned' : 'Roster clean'} tone={suspended ? 'text-red-600 bg-red-50 ring-red-100' : 'text-emerald-700 bg-emerald-50 ring-emerald-100'} />
      </div>

      <form onSubmit={submit} className="card card-3d p-5">
        <p className="flex items-center gap-2 font-display text-xl">
          <Plus className="h-5 w-5 text-brand-600" />
          {editingId ? 'Edit driver' : 'Add a driver'}
        </p>
        <p className="mt-1 text-sm text-[#5A6A66]">
          Drivers join the live roster used for booking assignment. Suspended drivers are skipped automatically.
        </p>
        {msg ? <p className="mt-2 text-sm text-brand-700" role="status">{msg}</p> : null}
        <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          <input required placeholder="Driver name" value={f.name} onChange={(e) => setF({ ...f, name: e.target.value })} className="input-field" />
          <input required placeholder="Phone (+91…)" value={f.phone} onChange={(e) => setF({ ...f, phone: e.target.value })} className="input-field" inputMode="tel" />
          <input required placeholder="Vehicle number (HP 01 A 1234)" value={f.vehicleNumber} onChange={(e) => setF({ ...f, vehicleNumber: e.target.value })} className="input-field uppercase" />
          <input required placeholder="Vehicle model (Maruti Dzire)" value={f.vehicleModel} onChange={(e) => setF({ ...f, vehicleModel: e.target.value })} className="input-field" />
          <Select
            value={f.vehicleCategorySlug}
            onChange={(v) => setF({ ...f, vehicleCategorySlug: v })}
            ariaLabel="Vehicle category"
            options={VEHICLE_CATEGORIES.map((v) => ({ value: v.slug, label: v.name }))}
          />
          <input type="number" step="0.1" min="0" max="5" placeholder="Rating (4.5)" value={f.rating}
            onChange={(e) => setF({ ...f, rating: Number(e.target.value) })} className="input-field" inputMode="decimal" />
          <input placeholder="Languages (comma separated)" value={f.languages} onChange={(e) => setF({ ...f, languages: e.target.value })} className="input-field" />
          <label className="flex items-center gap-2 text-sm">
            <input type="checkbox" checked={f.hillCertified} onChange={(e) => setF({ ...f, hillCertified: e.target.checked })} className="h-5 w-5 accent-[#0E7A5F]" />
            Hill-certified driver
          </label>
        </div>
        <div className="mt-4 flex flex-wrap gap-2">
          <button type="submit" className="btn-primary">
            {editingId ? <><Pencil className="h-4 w-4" /> Save changes</> : <><Plus className="h-4 w-4" /> Add driver</>}
          </button>
          {editingId ? (
            <button type="button" onClick={resetForm} className="btn-secondary">
              <X className="h-4 w-4" /> Cancel edit
            </button>
          ) : null}
        </div>
      </form>

      <div className="card card-3d overflow-hidden">
        {loading ? (
          <div className="grid gap-2 p-5" aria-label="Loading drivers">
            {[0, 1, 2, 3].map((i) => (
              <div key={i} className="h-14 animate-pulse rounded-xl bg-sand-100 dark:bg-white/5" />
            ))}
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="min-w-full text-left text-sm">
              <thead className="bg-sand-50/80 text-[11px] uppercase tracking-[0.12em] text-[#6B7C76] dark:bg-white/5">
                <tr>
                  <th className="px-5 py-3 font-semibold">Driver</th>
                  <th className="px-5 py-3 font-semibold">Vehicle</th>
                  <th className="px-5 py-3 font-semibold">Rating</th>
                  <th className="px-5 py-3 font-semibold">Hill-certified</th>
                  <th className="px-5 py-3 font-semibold">Status</th>
                  <th className="px-5 py-3 text-right font-semibold">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#ECEAE5] dark:divide-white/5">
                {drivers.map((d) => (
                  <tr key={d.id} className={cn('transition-colors hover:bg-brand-50/40 dark:hover:bg-white/[0.03]', d.status === 'SUSPENDED' && 'opacity-60')}>
                    <td className="px-5 py-3">
                      <div className="flex items-center gap-3">
                        <span className="flex h-9 w-9 flex-none items-center justify-center rounded-full bg-gradient-to-br from-brand-500 to-brand-700 text-xs font-bold text-white">
                          {d.name.trim().charAt(0).toUpperCase()}
                        </span>
                        <div>
                          <p className="font-medium text-ink-950">{d.name}</p>
                          <p className="text-xs text-[#7A8783]">{d.phone} · {(d.languages || []).join(', ')}</p>
                        </div>
                      </div>
                    </td>
                    <td className="px-5 py-3">
                      <p className="text-[#3E4F4A]">{d.vehicleModel}</p>
                      <p className="font-mono text-xs font-semibold text-ink-900">{d.vehicleNumber}</p>
                      <p className="text-xs text-[#7A8783]">{categoryLabel(d.vehicleCategorySlug)}</p>
                    </td>
                    <td className="px-5 py-3">
                      <span className="inline-flex items-center gap-1 font-medium text-ink-900">
                        <Star className="h-3.5 w-3.5 fill-saffron-400 text-saffron-400" aria-hidden />
                        {Number(d.rating).toFixed(1)}
                      </span>
                    </td>
                    <td className="px-5 py-3">
                      {d.hillCertified
                        ? <span className="inline-flex items-center gap-1 rounded-full bg-brand-50 px-2.5 py-1 text-[11px] font-bold text-brand-700 ring-1 ring-inset ring-brand-100 dark:bg-brand-500/10"><ShieldCheck className="h-3 w-3" aria-hidden /> Certified</span>
                        : <span className="text-xs text-[#9AA5A1]">—</span>}
                    </td>
                    <td className="px-5 py-3">
                      <div className="flex items-center gap-2">
                        <span className={cn('rounded-full px-2.5 py-1 text-[11px] font-bold', STATUS_TONE[d.status] || STATUS_TONE.OFFLINE)}>
                          {d.status.replace('_', ' ')}
                        </span>
                        <Select
                          size="sm"
                          value={d.status}
                          onChange={(v) => void setStatus(d, v)}
                          ariaLabel={`Set ${d.name} status`}
                          options={STATUS_OPTIONS}
                          className="w-32 flex-none"
                        />
                      </div>
                    </td>
                    <td className="px-5 py-3">
                      <div className="flex items-center justify-end gap-2">
                        <button type="button" onClick={() => startEdit(d)} className="btn-secondary !px-3 !py-1.5 text-xs">
                          <Pencil className="h-3.5 w-3.5" /> Edit
                        </button>
                        {confirmDeleteId === d.id ? (
                          <span className="flex items-center gap-1.5">
                            <button type="button" onClick={() => void remove(d)} className="rounded-full bg-red-600 px-3 py-1.5 text-xs font-bold text-white hover:bg-red-700">
                              Confirm delete
                            </button>
                            <button type="button" onClick={() => setConfirmDeleteId(null)} className="btn-secondary !px-3 !py-1.5 text-xs">Keep</button>
                          </span>
                        ) : (
                          <button type="button" onClick={() => setConfirmDeleteId(d.id)} className="btn-secondary !px-3 !py-1.5 text-xs !text-red-600 hover:!bg-red-50">
                            <Trash2 className="h-3.5 w-3.5" /> Delete
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
                {drivers.length === 0 && (
                  <tr>
                    <td colSpan={6} className="px-5 py-10 text-center text-sm text-[#7A8783]">
                      No drivers loaded yet — add your first driver above.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}

function CheckIcon(props: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className={props.className} aria-hidden="true">
      <path d="M20 6 9 17l-5-5" />
    </svg>
  );
}

function ShieldIcon(props: { className?: string }) {
  return <ShieldCheck className={props.className} aria-hidden="true" />;
}

function SummaryCard({ icon: Icon, label, value, sub, tone }: { icon: any; label: string; value: string; sub: string; tone: string }) {
  return (
    <div className="card card-3d flex items-center gap-4 p-4">
      <div className={cn('flex h-11 w-11 flex-none items-center justify-center rounded-2xl ring-1', tone)}>
        <Icon className="h-5 w-5" aria-hidden />
      </div>
      <div>
        <p className="text-[11px] font-semibold uppercase tracking-[0.12em] text-[#7A8783]">{label}</p>
        <p className="font-display text-2xl font-semibold text-ink-950">{value}</p>
        <p className="text-xs text-[#6B7C76]">{sub}</p>
      </div>
    </div>
  );
}
