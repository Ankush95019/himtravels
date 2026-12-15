'use client';

import { useEffect, useState } from 'react';
import { MapPin, Pencil, Plus, Star, Trash2, X } from 'lucide-react';
import { api } from '@/lib/api';
import { Select } from '@/components/ui/Select';
import { cn } from '@/lib/utils';

interface StationRow {
  id: string;
  name: string;
  city: string;
  state: string;
  type: string;
  lat: number;
  lng: number;
  popular: boolean;
  active: boolean;
}

const EMPTY: Omit<StationRow, 'id'> = {
  name: '', city: '', state: 'Himachal Pradesh', type: 'CITY',
  lat: 0, lng: 0, popular: false, active: true,
};

const TYPE_OPTIONS = [
  { value: 'CITY', label: 'City' },
  { value: 'AIRPORT', label: 'Airport' },
  { value: 'RAILWAY', label: 'Railway station' },
  { value: 'BUS_STAND', label: 'Bus stand' },
  { value: 'LANDMARK', label: 'Landmark' },
];

const TYPE_LABEL: Record<string, string> = {
  CITY: 'City', AIRPORT: 'Airport', RAILWAY: 'Railway', BUS_STAND: 'Bus stand', LANDMARK: 'Landmark',
};

export default function AdminStationsPage() {
  const [list, setList] = useState<StationRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [msg, setMsg] = useState('');
  const [editingId, setEditingId] = useState<string | null>(null);
  const [f, setF] = useState(EMPTY);
  const [search, setSearch] = useState('');
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);

  const load = async () => {
    try {
      const r = await api.adminStations();
      setList((r?.data || []) as StationRow[]);
    } catch {
      setMsg('API offline — stations will load when it is up.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { void load(); }, []);

  const resetForm = () => { setF(EMPTY); setEditingId(null); };

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    const payload = {
      ...f,
      name: f.name.trim(),
      city: f.city.trim() || f.name.trim(),
      state: f.state.trim() || 'Himachal Pradesh',
      lat: Number(f.lat) || 0,
      lng: Number(f.lng) || 0,
    };
    try {
      if (editingId) {
        await api.updateStation(editingId, payload);
        setMsg(`Station "${payload.name}" updated — live in search dropdowns now.`);
      } else {
        await api.createStation(payload);
        setMsg(`Station "${payload.name}" added — live in search dropdowns now.`);
      }
      resetForm();
      void load();
    } catch (err: any) {
      setMsg(err?.message || 'Save failed — admin login required.');
    }
  };

  const startEdit = (s: StationRow) => {
    setEditingId(s.id);
    setF({
      name: s.name, city: s.city, state: s.state, type: s.type,
      lat: s.lat, lng: s.lng, popular: !!s.popular, active: s.active !== false,
    });
    setMsg('');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const remove = async (s: StationRow) => {
    try {
      await api.deleteStation(s.id);
      if (editingId === s.id) resetForm();
      setConfirmDeleteId(null);
      setMsg(`Station "${s.name}" deleted.`);
      void load();
    } catch (err: any) {
      setMsg(err?.message || 'Delete failed — admin login required.');
    }
  };

  const toggleField = async (s: StationRow, patch: Partial<StationRow>) => {
    try {
      await api.updateStation(s.id, patch);
      void load();
    } catch (err: any) {
      setMsg(err?.message || 'Update failed — admin login required.');
    }
  };

  const visible = list.filter((s) => {
    const q = search.trim().toLowerCase();
    if (!q) return true;
    return `${s.name} ${s.city} ${s.state} ${s.id}`.toLowerCase().includes(q);
  });

  return (
    <div className="grid gap-5">
      <form onSubmit={submit} className="card card-3d p-5">
        <p className="flex items-center gap-2 font-display text-xl">
          <MapPin className="h-5 w-5 text-brand-600" />
          {editingId ? 'Edit station' : 'Add a station'}
        </p>
        <p className="mt-1 text-sm text-[#5A6A66]">
          Stations power the pickup &amp; drop dropdowns on the homepage. Changes go live instantly.
          Coordinates are used for distance estimates — paste from Google Maps if unsure.
        </p>
        {msg ? <p className="mt-2 text-sm text-brand-700" role="status">{msg}</p> : null}
        <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          <input required placeholder="Station name (e.g. Rampur Bushahr)" value={f.name}
            onChange={(e) => setF({ ...f, name: e.target.value })} className="input-field" />
          <input placeholder="City / town" value={f.city}
            onChange={(e) => setF({ ...f, city: e.target.value })} className="input-field" />
          <input placeholder="State" value={f.state}
            onChange={(e) => setF({ ...f, state: e.target.value })} className="input-field" />
          <Select value={f.type} onChange={(v) => setF({ ...f, type: v })} ariaLabel="Station type" options={TYPE_OPTIONS} />
          <input type="number" step="0.0001" placeholder="Latitude" value={f.lat || ''}
            onChange={(e) => setF({ ...f, lat: Number(e.target.value) })} className="input-field" inputMode="decimal" />
          <input type="number" step="0.0001" placeholder="Longitude" value={f.lng || ''}
            onChange={(e) => setF({ ...f, lng: Number(e.target.value) })} className="input-field" inputMode="decimal" />
          <label className="flex items-center gap-2 text-sm">
            <input type="checkbox" checked={f.popular}
              onChange={(e) => setF({ ...f, popular: e.target.checked })}
              className="h-5 w-5 accent-[#0E7A5F]" />
            Popular (shown first)
          </label>
          <label className="flex items-center gap-2 text-sm">
            <input type="checkbox" checked={f.active}
              onChange={(e) => setF({ ...f, active: e.target.checked })}
              className="h-5 w-5 accent-[#0E7A5F]" />
            Active on website
          </label>
        </div>
        <div className="mt-4 flex flex-wrap gap-2">
          <button type="submit" className="btn-primary">
            {editingId ? <><Pencil className="h-4 w-4" /> Save changes</> : <><Plus className="h-4 w-4" /> Add station</>}
          </button>
          {editingId ? (
            <button type="button" onClick={resetForm} className="btn-secondary">
              <X className="h-4 w-4" /> Cancel edit
            </button>
          ) : null}
        </div>
      </form>

      <div className="card card-3d p-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <p className="font-display text-lg">
            Stations <span className="text-sm font-normal text-[#7A8783]">({list.length} total · {list.filter((s) => s.active !== false).length} live)</span>
          </p>
          <input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search stations…"
            className="input-field max-w-xs" />
        </div>

        {loading ? (
          <div className="mt-4 grid gap-2" aria-label="Loading stations">
            {[0, 1, 2, 3].map((i) => (
              <div key={i} className="h-12 animate-pulse rounded-xl bg-sand-100 dark:bg-white/5" />
            ))}
          </div>
        ) : (
          <div className="mt-3 divide-y divide-[#F0EBE2] dark:divide-white/5">
            {visible.map((s) => (
              <div key={s.id} className={cn('flex flex-wrap items-center justify-between gap-3 py-3', s.active === false && 'opacity-55')}>
                <div className="min-w-0">
                  <p className="flex items-center gap-1.5 text-sm font-semibold">
                    {s.name}
                    {s.popular ? <Star className="h-3.5 w-3.5 fill-amber-400 text-amber-400" aria-label="Popular" /> : null}
                    <span className="rounded-full bg-brand-50 px-2 py-0.5 text-[11px] font-bold text-brand-700 dark:bg-brand-500/10">
                      {TYPE_LABEL[s.type] || s.type}
                    </span>
                  </p>
                  <p className="text-xs text-[#7A8783]">
                    {s.city} · {s.state} · <span className="font-mono">{s.id}</span> · {Number(s.lat).toFixed(4)}, {Number(s.lng).toFixed(4)}
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  <button onClick={() => void toggleField(s, { active: s.active === false })}
                    className={cn(
                      'rounded-full px-2.5 py-1 text-xs font-bold transition',
                      s.active === false
                        ? 'bg-sand-200 text-[#5A6A66] hover:bg-sand-300 dark:bg-white/10'
                        : 'bg-brand-600 text-white hover:bg-brand-700',
                    )}>
                    {s.active === false ? 'Inactive' : 'Live'}
                  </button>
                  <button onClick={() => startEdit(s)} className="btn-secondary !px-3 !py-1.5 text-xs">
                    <Pencil className="h-3.5 w-3.5" /> Edit
                  </button>
                  {confirmDeleteId === s.id ? (
                    <span className="flex items-center gap-1.5">
                      <button onClick={() => void remove(s)} className="rounded-full bg-red-600 px-3 py-1.5 text-xs font-bold text-white hover:bg-red-700">
                        Confirm delete
                      </button>
                      <button onClick={() => setConfirmDeleteId(null)} className="btn-secondary !px-3 !py-1.5 text-xs">Keep</button>
                    </span>
                  ) : (
                    <button onClick={() => setConfirmDeleteId(s.id)} className="btn-secondary !px-3 !py-1.5 text-xs !text-red-600 hover:!bg-red-50">
                      <Trash2 className="h-3.5 w-3.5" /> Delete
                    </button>
                  )}
                </div>
              </div>
            ))}
            {visible.length === 0 ? (
              <p className="py-6 text-center text-sm text-[#7A8783]">
                {list.length === 0 ? 'No stations loaded yet.' : 'No stations match your search.'}
              </p>
            ) : null}
          </div>
        )}
      </div>
    </div>
  );
}
