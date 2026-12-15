'use client';
import { useEffect, useState } from 'react';
import { CloudSnow, Send, Trash2 } from 'lucide-react';
import { api } from '@/lib/api';
import { Select } from '@/components/ui/Select';
import { ROAD_ALERTS_SEED } from '@/lib/platform-data';

export default function AdminRoadAlerts() {
  const [alerts, setAlerts] = useState<any[]>(ROAD_ALERTS_SEED as any);
  const [f, setF] = useState({ stretch: '', from: '', to: '', status: 'CAUTION', severity: 'MEDIUM', message: '', advice: '' });
  const [msg, setMsg] = useState('');
  const load = () => api.roadAlerts().then((r) => { if (r?.data?.length) setAlerts(r.data); }).catch(() => {});
  useEffect(() => { void load(); }, []);
  const submit = async (e: any) => { e.preventDefault(); try { const r = await api.createRoadAlert(f); setAlerts((a) => [r.data, ...a]); setMsg('Published to the Live Road Board.'); setF({ stretch: '', from: '', to: '', status: 'CAUTION', severity: 'MEDIUM', message: '', advice: '' }); } catch (err: any) { setMsg(err?.message || 'Publish failed — admin login required.'); } };
  return (
    <div className="grid gap-5">
      <form onSubmit={submit} className="card card-3d p-5">
        <p className="flex items-center gap-2 font-display text-xl"><CloudSnow className="h-5 w-5 text-brand-600" /> Publish road alert</p>
        {msg ? <p className="mt-2 text-sm text-brand-700">{msg}</p> : null}
        <div className="mt-4 grid gap-3 sm:grid-cols-2">
          <input required placeholder="Stretch (e.g. Jalori Pass NH-305)" value={f.stretch} onChange={(e) => setF({ ...f, stretch: e.target.value })} className="input-field" />
          <div className="grid grid-cols-2 gap-3"><Select value={f.status} onChange={(v) => setF({ ...f, status: v })} ariaLabel="Status" options={['OPEN', 'SLOW', 'CAUTION', 'SNOW', 'BLOCKED'].map((v) => ({ value: v, label: v }))} /><Select value={f.severity} onChange={(v) => setF({ ...f, severity: v })} ariaLabel="Severity" options={['LOW', 'MEDIUM', 'HIGH'].map((v) => ({ value: v, label: v }))} /></div>
          <input placeholder="From" value={f.from} onChange={(e) => setF({ ...f, from: e.target.value })} className="input-field" />
          <input placeholder="To" value={f.to} onChange={(e) => setF({ ...f, to: e.target.value })} className="input-field" />
          <textarea placeholder="What travellers need to know" value={f.message} onChange={(e) => setF({ ...f, message: e.target.value })} className="input-field sm:col-span-2" rows={2} />
          <input placeholder="Advice (optional)" value={f.advice} onChange={(e) => setF({ ...f, advice: e.target.value })} className="input-field sm:col-span-2" />
        </div>
        <button className="btn-primary mt-4"><Send className="h-4 w-4" /> Publish alert</button>
      </form>
      <div className="card divide-y divide-[#F0EBE2] p-2">
        {alerts.map((a: any) => (<div key={a.id} className="flex flex-wrap justify-between gap-2 px-3 py-3"><span><b>{a.stretch}</b> <span className="text-sm text-[#7A8783]">— {a.message}</span></span><span className="flex items-center gap-2"><span className="rounded-full bg-brand-50 px-2.5 py-1 text-xs font-bold text-brand-700">{a.status}</span><button onClick={async () => { if (!confirm(`Delete alert "${a.stretch}"?`)) return; try { await api.deleteRoadAlert(a.id); setAlerts((list: any[]) => list.filter((x) => x.id !== a.id)); setMsg('Alert deleted from the Live Road Board.'); } catch (err: any) { setMsg(err?.message || 'Delete failed — admin login required.'); } }} className="rounded-full p-1.5 text-red-500 transition hover:bg-red-50 hover:text-red-600" aria-label="Delete alert"><Trash2 className="h-4 w-4" /></button></span></div>))}
      </div>
    </div>
  );
}
