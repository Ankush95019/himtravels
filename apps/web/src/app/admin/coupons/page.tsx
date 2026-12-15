'use client';
import { useEffect, useState } from 'react';
import { TicketPercent, Plus, Trash2 } from 'lucide-react';
import { api } from '@/lib/api';
import { Select } from '@/components/ui/Select';
import { formatPaise } from '@/lib/utils';

export default function AdminCoupons() {
  const [list, setList] = useState<any[]>([]);
  const [f, setF] = useState({ code: '', type: 'PERCENT', value: 10, maxDiscountPaise: 20000, minBookingTotalPaise: 0, description: '' });
  const [msg, setMsg] = useState('');
  const load = () => api.coupons().then((r) => setList(r?.data || [])).catch(() => setMsg('API offline — coupons will load when it is up.'));
  useEffect(() => { void load(); }, []);
  const submit = async (e: any) => { e.preventDefault(); try { await api.createCoupon({ ...f, value: f.type === 'PERCENT' ? Number(f.value) * 100 : Number(f.value) * 100 }); setMsg('Coupon created.'); load(); } catch (err: any) { setMsg(err?.message || 'Create failed (Super Admin only).'); } };
  return (
    <div className="grid gap-5">
      <form onSubmit={submit} className="card card-3d p-5">
        <p className="flex items-center gap-2 font-display text-xl"><TicketPercent className="h-5 w-5 text-brand-600" /> Coupons &amp; offers</p>
        <p className="mt-1 text-sm text-[#5A6A66]">Percent values are entered as % (10 = 10%). Maker–checker: bulk creation needs Super Admin approval in production policy.</p>
        {msg ? <p className="mt-2 text-sm text-brand-700">{msg}</p> : null}
        <div className="mt-4 grid gap-3 sm:grid-cols-3">
          <input required placeholder="CODE" value={f.code} onChange={(e) => setF({ ...f, code: e.target.value.toUpperCase() })} className="input-field" />
          <Select value={f.type} onChange={(v) => setF({ ...f, type: v })} ariaLabel="Coupon type" options={[{ value: 'PERCENT', label: 'Percent off' }, { value: 'FLAT', label: 'Flat amount off' }]} />
          <input type="number" placeholder={f.type === 'PERCENT' ? '% off' : '₹ off'} value={f.value} onChange={(e) => setF({ ...f, value: Number(e.target.value) })} className="input-field" />
          <input type="number" placeholder="Max discount ₹" value={f.maxDiscountPaise / 100} onChange={(e) => setF({ ...f, maxDiscountPaise: Number(e.target.value) * 100 })} className="input-field" />
          <input type="number" placeholder="Min booking ₹" value={f.minBookingTotalPaise / 100} onChange={(e) => setF({ ...f, minBookingTotalPaise: Number(e.target.value) * 100 })} className="input-field" />
          <input placeholder="Description" value={f.description} onChange={(e) => setF({ ...f, description: e.target.value })} className="input-field" />
        </div>
        <button className="btn-primary mt-4"><Plus className="h-4 w-4" /> Create coupon</button>
      </form>
      <div className="card divide-y divide-[#F0EBE2] p-2">{list.map((c: any) => (<div key={c.code} className="flex justify-between px-3 py-3 text-sm"><span><b>{c.code}</b> — {c.description}</span><span className="flex items-center gap-3"><span className="text-[#7A8783]">max {formatPaise(c.maxDiscountPaise || 0)} • min {formatPaise(c.minBookingTotalPaise || 0)}</span><button onClick={async () => { if (!confirm(`Delete coupon ${c.code}?`)) return; try { await api.deleteCoupon(c.code); setMsg(`Coupon ${c.code} deleted.`); load(); } catch (err: any) { setMsg(err?.message || 'Delete failed (Super Admin only).'); } }} className="rounded-full p-1.5 text-red-500 transition hover:bg-red-50 hover:text-red-600" aria-label={`Delete coupon ${c.code}`}><Trash2 className="h-4 w-4" /></button></span></div>))}{list.length === 0 ? <p className="px-3 py-4 text-sm text-[#7A8783]">No coupons loaded.</p> : null}</div>
    </div>
  );
}
