'use client';
import { useEffect, useState } from 'react';
import { ToggleLeft, RefreshCw, Power, Percent, Users } from 'lucide-react';
import { api } from '@/lib/api';

const AUDIENCES = ['ALL', 'ADMINS', 'DRIVERS', 'CUSTOMERS'];

export default function AdminFlags() {
  const [items, setItems] = useState<any[]>([]);
  const [msg, setMsg] = useState('');
  const [busyKey, setBusyKey] = useState('');
  const [loading, setLoading] = useState(false);
  const [draftPct, setDraftPct] = useState<Record<string, string>>({});

  const [newKey, setNewKey] = useState('');
  const [newDesc, setNewDesc] = useState('');
  const [newAudience, setNewAudience] = useState('ALL');
  const [newPct, setNewPct] = useState('100');

  const load = async () => {
    setLoading(true);
    try {
      const r: any = await api.listFlags();
      const list = r?.data || [];
      setItems(list);
      setDraftPct(Object.fromEntries(list.map((f: any) => [f.key, String(f.rolloutPct)])));
      setMsg('');
    } catch (err: any) {
      setMsg(err?.message || 'Could not load flags (admin login required).');
    } finally {
      setLoading(false);
    }
  };
  useEffect(() => { void load(); }, []);

  const patch = async (key: string, body: any) => {
    setBusyKey(key);
    try {
      await api.updateFlag(key, body);
      setMsg('');
      await load();
    } catch (e: any) {
      setMsg(e?.message || 'Update failed.');
    } finally {
      setBusyKey('');
    }
  };

  const create = async () => {
    const key = newKey.trim().toLowerCase().replace(/[^a-z0-9_]+/g, '_');
    if (!key) return;
    setBusyKey('__new__');
    try {
      await api.createFlag({ key, description: newDesc.trim(), audience: newAudience, rolloutPct: Number(newPct) || 0, enabled: true });
      setNewKey(''); setNewDesc(''); setNewAudience('ALL'); setNewPct('100');
      await load();
    } catch (e: any) {
      setMsg(e?.message || 'Could not create this flag.');
    } finally {
      setBusyKey('');
    }
  };

  return (
    <div className="grid gap-5">
      <div className="card p-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <p className="flex items-center gap-2 font-display text-xl"><ToggleLeft className="h-5 w-5 text-brand-600" /> Feature flags</p>
          <button onClick={() => void load()} className="inline-flex items-center gap-2 rounded-xl border border-[#D8D3C9] bg-white px-3 py-2 text-sm font-medium text-[#5A6A66] transition hover:bg-brand-50">
            <RefreshCw className={`h-4 w-4 ${loading ? 'animate-spin' : ''}`} /> Refresh
          </button>
        </div>
        <p className="mt-1 text-sm text-[#5A6A66]">
          Three gates decide every flag: the master switch, the audience, and a rollout percentage
          (stable per-customer buckets). Turning <b>referrals</b> to 0% pauses code applies instantly;
          the website header hides nav entries whose flags are off.
        </p>
        {msg ? <p className="mt-3 rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700">{msg}</p> : null}
        <div className="mt-4 flex flex-wrap gap-2">
          <input value={newKey} onChange={(e) => setNewKey(e.target.value)} placeholder="new_flag_key" className="input-field max-w-[200px] flex-1" />
          <input value={newDesc} onChange={(e) => setNewDesc(e.target.value)} placeholder="What does it control?" className="input-field max-w-[260px] flex-1" />
          <select value={newAudience} onChange={(e) => setNewAudience(e.target.value)} className="input-field max-w-[160px]" aria-label="Audience">
            {AUDIENCES.map((a) => <option key={a} value={a}>{a}</option>)}
          </select>
          <input value={newPct} onChange={(e) => setNewPct(e.target.value)} placeholder="Rollout %" className="input-field max-w-[110px]" inputMode="numeric" />
          <button onClick={() => void create()} disabled={!newKey.trim() || busyKey === '__new__'} className="btn-primary disabled:opacity-50">
            <ToggleLeft className="h-4 w-4" /> Create flag
          </button>
        </div>
      </div>

      <div className="grid gap-4 xl:grid-cols-2">
        {items.map((f) => (
          <div key={f.key} className="card p-5">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div>
                <p className="font-mono text-base font-semibold text-[#3E4F49]">{f.key}</p>
                <p className="mt-0.5 text-sm text-[#5A6A66]">{f.description || '—'}</p>
                <p className="mt-1 text-xs text-[#7A8783]">
                  <Users className="mr-1 inline h-3.5 w-3.5" />{f.audience} · updated {f.updatedAt ? new Date(f.updatedAt).toLocaleString('en-IN') : '—'}
                </p>
              </div>
              <button
                disabled={busyKey === f.key}
                onClick={() => void patch(f.key, { enabled: !f.enabled })}
                className={`inline-flex items-center gap-1.5 rounded-xl border px-3 py-1.5 text-xs font-bold transition disabled:opacity-50 ${f.enabled ? 'border-brand-700 bg-brand-700 text-white' : 'border-[#D8D3C9] bg-white text-[#5A6A66] hover:bg-brand-50'}`}
              >
                <Power className="h-3.5 w-3.5" /> {f.enabled ? 'ON' : 'OFF'}
              </button>
            </div>

            <div className="mt-4 flex flex-wrap items-end gap-3 border-t border-[#ECEAE5] pt-3">
              <label className="text-sm text-[#5A6A66]">
                <Percent className="mr-1 inline h-4 w-4 text-brand-600" /> Rollout %
                <input
                  value={draftPct[f.key] ?? String(f.rolloutPct)}
                  onChange={(e) => setDraftPct((d) => ({ ...d, [f.key]: e.target.value }))}
                  className="input-field ml-2 w-[84px]"
                  inputMode="numeric"
                />
              </label>
              <button
                disabled={busyKey === f.key || String(f.rolloutPct) === (draftPct[f.key] ?? '')}
                onClick={() => void patch(f.key, { rolloutPct: Number(draftPct[f.key]) || 0 })}
                className="inline-flex items-center rounded-xl border border-[#D8D3C9] bg-white px-3 py-1.5 text-sm font-medium text-[#5A6A66] hover:bg-brand-50 disabled:opacity-50"
              >
                Apply rollout
              </button>
              <label className="text-sm text-[#5A6A66]">
                Audience
                <select
                  value={f.audience}
                  disabled={busyKey === f.key}
                  onChange={(e) => void patch(f.key, { audience: e.target.value })}
                  className="input-field ml-2 w-[140px] disabled:opacity-50"
                  aria-label={`Audience for ${f.key}`}
                >
                  {AUDIENCES.map((a) => <option key={a} value={a}>{a}</option>)}
                </select>
              </label>
            </div>

            <div className="mt-3 flex items-center gap-2">
              <div className="h-2 flex-1 overflow-hidden rounded-full bg-[#ECEAE5]">
                <div className="h-full rounded-full bg-brand-600 transition-all" style={{ width: `${f.rolloutPct}%` }} />
              </div>
              <span className="text-sm font-semibold text-[#3E4F49]">{f.rolloutPct}%</span>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
