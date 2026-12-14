'use client';
import { useEffect, useState } from 'react';
import { LifeBuoy } from 'lucide-react';
import { api } from '@/lib/api';

export default function AdminTickets() {
  const [tickets, setTickets] = useState<any[]>([]);
  const [msg, setMsg] = useState('');
  const load = () => api.listTickets().then((r) => setTickets(r?.data || [])).catch(() => { try { setTickets(JSON.parse(localStorage.getItem('giricab_tickets') || '[]')); } catch {} });
  useEffect(() => { void load(); }, []);
  const setStatus = async (id: string, status: string) => { try { await api.updateTicket(id, { status }); } catch {} setTickets((t) => t.map((x) => x.id === id ? { ...x, status } : x)); setMsg(`Ticket ${id} → ${status}`); };
  return (
    <div className="card p-5">
      <p className="flex items-center gap-2 font-display text-xl"><LifeBuoy className="h-5 w-5 text-brand-600" /> Support tickets &amp; lost-and-found</p>
      {msg ? <p className="mt-2 text-sm text-brand-700">{msg}</p> : null}
      <div className="mt-4 space-y-3">{tickets.map((t: any) => (<div key={t.id} className="flex flex-wrap items-center justify-between gap-3 rounded-xl bg-sand-50 p-4"><span><b>{t.subject}</b> <span className="text-xs text-[#7A8783]">{t.category} • {t.phone} • {t.bookingId}</span><br /><span className="text-sm text-[#5A6A66]">{t.message}</span></span><span className="flex items-center gap-2"><span className="rounded-full bg-brand-50 px-2.5 py-1 text-xs font-bold text-brand-700">{t.status}</span><button onClick={() => setStatus(t.id, 'RESOLVED')} className="btn-secondary !px-3 !py-1.5">Resolve</button></span></div>))}{tickets.length === 0 ? <p className="text-sm text-[#7A8783]">No tickets yet — customers raise them at /support.</p> : null}</div>
    </div>
  );
}
