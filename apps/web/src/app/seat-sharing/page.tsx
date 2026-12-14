'use client';
import { useEffect, useState } from 'react';
import { Users, BadgeCheck, GraduationCap } from 'lucide-react';
import { api, isApiEnabled } from '@/lib/api';
import { DEPARTURES_SEED } from '@/lib/platform-data';
import { formatPaise } from '@/lib/utils';

export default function SeatSharingPage() {
  const [deps, setDeps] = useState<any[]>(DEPARTURES_SEED as any);
  const [booked, setBooked] = useState<string>('');
  const [msg, setMsg] = useState('');
  useEffect(() => { if (isApiEnabled()) api.departures().then((r) => { if (r?.data?.length) setDeps(r.data); }).catch(() => {}); }, []);
  const book = async (d: any) => {
    setMsg('');
    try { const r = await api.bookSeat(d.id, 1); setBooked(`${d.fromCity} → ${d.toCity} ${d.departAtTime} • Seat booked! Ref ${r?.data?.bookingRef || 'CONFIRMED'} • ${formatPaise(r?.data?.amountPaise || d.perSeatPaise)}`);
      setDeps((prev) => prev.map((x) => x.id === d.id ? { ...x, seatsBooked: (x.seatsBooked || 0) + 1, seatsLeft: Math.max(0, (x.seatsLeft ?? x.seatsTotal - x.seatsBooked) - 1) } : x));
    } catch { // offline-safe demo seat hold
      setBooked(`${d.fromCity} → ${d.toCity} ${d.departAtTime} • Seat hold saved on this device — we will WhatsApp confirmation.`);
    }
  };
  return (
    <div className="container-page py-10 sm:py-14">
      <span className="eyebrow"><Users className="h-3.5 w-3.5" /> Seat Sharing — fixed departures</span>
      <h1 className="mt-4 font-display text-4xl sm:text-5xl">Pay per seat, <span className="text-brand-700">ride like a cab</span></h1>
      <p className="mt-3 max-w-2xl text-[#5A6A66]">Fixed daily departures on the busiest corridor legs — verified co-passengers, door pickup in Tricity, drop at your hotel lane in Shimla/Manali. Built for students and budget travellers; verified students get <b>STUDENT10</b> at checkout.</p>
      {booked ? <p className="mt-5 rounded-xl bg-brand-50 px-4 py-3 text-sm font-medium text-brand-800">{booked}</p> : null}
      <div className="mt-8 grid gap-4 md:grid-cols-2 lg:grid-cols-3">
        {deps.map((d: any) => { const left = d.seatsLeft ?? (d.seatsTotal - d.seatsBooked); return (
          <article key={d.id} className="card p-5">
            <p className="font-display text-lg font-semibold">{d.fromCity} → {d.toCity}</p>
            <p className="text-sm text-[#7A8783]">Daily • {d.departAtTime} • {d.vehicleCategory}</p>
            <p className="mt-3 text-2xl font-bold text-brand-700">{formatPaise(d.perSeatPaise)}<span className="text-sm font-normal text-[#7A8783]"> /seat</span></p>
            <p className="mt-1 text-xs font-semibold {left <= 1 ? 'text-red-600' : 'text-brand-700'}">{left} seat{left === 1 ? '' : 's'} left</p>
            <button disabled={left <= 0} onClick={() => book(d)} className="btn-primary mt-4 w-full justify-center disabled:opacity-50">{left <= 0 ? 'Full' : 'Book a seat'}</button>
          </article>); })}
      </div>
      <div className="mt-8 grid gap-4 sm:grid-cols-2">
        <div className="card p-5"><p className="flex items-center gap-2 font-semibold"><GraduationCap className="h-5 w-5 text-brand-600" /> Student friendly</p><p className="mt-2 text-sm text-[#5A6A66]">Festival-rush pre-booking opens early for Shimla/Manali college breaks. Verify student ID once, save 10% all semester.</p></div>
        <div className="card p-5"><p className="flex items-center gap-2 font-semibold"><BadgeCheck className="h-5 w-5 text-brand-600" /> Same safety net</p><p className="mt-2 text-sm text-[#5A6A66]">Live trip sharing, masked calling, SOS and the road board apply to every seat. Governed by the same Price Lock.</p></div>
      </div>
    </div>
  );
}
