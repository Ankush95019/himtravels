'use client';
import { useEffect, useState } from 'react';
import { CloudSnow, Send } from 'lucide-react';
import { api } from '@/lib/api';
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
      <form onSubmit={submit} className="card p-5">
        <p className="flex items-center gap-2 font-display text-xl"><CloudSnow className="h-5 w-5 text-brand-600" /> Publish road alert</p>
        {msg ? <p className="mt-2 text-sm text-brand-700">{msg}</p> : null}
        <div className="mt-4 grid gap-3 sm:grid-cols-2">
          <input required placeholder="Stretch (e.g. Jalori Pass NH-305)" value={f.stretch} onChange={(e) => setF({ ...f, stretch: e.target.value })} className="input-field" />
          <div className="grid grid-cols-2 gap-3"><select value={f.status} onChange={(e) => setF({ ...f, status: e.target.value })} className="input-field"><option>OPEN</option><option>SLOW</option><option>CAUTION</option><option>SNOW</option><option>BLOCKED</option></select><select value={f.severity} onChange={(e) => setF({ ...f, severity: e.target.value })} className="input-field"><option>LOW</option><option>MEDIUM</option><option>HIGH</option></select></div>
          <input placeholder="From" value={f.from} onChange={(e) => setF({ ...f, from: e.target.value })} className="input-field" />
          <input placeholder="To" value={f.to} onChange={(e) => setF({ ...f, to: e.target.value })} className="input-field" />
          <textarea placeholder="What travellers need to know" value={f.message} onChange={(e) => setF({ ...f, message: e.target.value })} className="input-field sm:col-span-2" rows={2} />
          <input placeholder="Advice (optional)" value={f.advice} onChange={(e) => setF({ ...f, advice: e.target.value })} className="input-field sm:col-span-2" />
        </div>
        <button className="btn-primary mt-4"><Send className="h-4 w-4" /> Publish alert</button>
      </form>
      <div className="card divide-y divide-[#F0EBE2] p-2">
        {alerts.map((a: any) => (<div key={a.id} className="flex flex-wrap justify-between gap-2 px-3 py-3"><span><b>{a.stretch}</b> <span className="text-sm text-[#7A8783]">— {a.message}</span></span><span className="rounded-full bg-brand-50 px-2.5 py-1 text-xs font-bold text-brand-700">{a.status}</span></div>))}
      </div>
    </div>
  );
}
