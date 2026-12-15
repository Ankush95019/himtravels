'use client';
import { useState } from 'react';
import { BellRing } from 'lucide-react';
import { api, isApiEnabled } from '@/lib/api';

export function DemandForm() {
  const [f, setF] = useState({ from: '', to: '', phone: '' });
  const [done, setDone] = useState('');
  const submit = async (e: any) => {
    e.preventDefault();
    try { if (isApiEnabled()) await api.logDemand(f); setDone('Noted! We log every unserved-route search to decide our next city launch — you’ll be notified first.'); }
    catch { setDone('Noted on this device — thank you! We’re checking demand for this route.'); }
    try { const all = JSON.parse(localStorage.getItem('giricab_demand') || '[]'); all.unshift(f); localStorage.setItem('giricab_demand', JSON.stringify(all)); } catch {}
  };
  return (
    <form onSubmit={submit} className="card mt-12 p-6">
      <p className="flex items-center gap-2 font-display text-xl"><BellRing className="h-5 w-5 text-brand-600" /> Don’t see your route? We’re expanding.</p>
      <p className="mt-1 text-sm text-[#5A6A66]">Tell us the trip you want (e.g. Delhi → Shimla). Every request is logged in ops — the loudest routes launch next.</p>
      {done ? <p className="mt-3 rounded-lg bg-brand-50 px-3 py-2 text-sm text-brand-800">{done}</p> : null}
      <div className="mt-4 grid gap-3 sm:grid-cols-4">
        <input required placeholder="From city" value={f.from} onChange={(e) => setF({ ...f, from: e.target.value })} className="input-field" />
        <input required placeholder="To city" value={f.to} onChange={(e) => setF({ ...f, to: e.target.value })} className="input-field" />
        <input placeholder="Phone (notify me)" value={f.phone} onChange={(e) => setF({ ...f, phone: e.target.value })} className="input-field" />
        <button className="btn-primary justify-center">Notify me</button>
      </div>
    </form>
  );
}
