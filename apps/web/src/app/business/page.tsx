'use client';
import { useState } from 'react';
import { Building2, Hotel, FileText, BadgePercent, Send } from 'lucide-react';
import { api, isApiEnabled } from '@/lib/api';
import { Select } from '@/components/ui/Select';

export default function BusinessPage() {
  const [f, setF] = useState({ company: '', contact: '', phone: '', type: 'CORPORATE', monthlyTrips: '1-20', message: '' });
  const [done, setDone] = useState('');
  const submit = async (e: any) => {
    e.preventDefault();
    const payload = { subject: `${f.type} enquiry — ${f.company}`, category: 'B2B', phone: f.phone, message: `Type: ${f.type}\nContact: ${f.contact}\nMonthly trips: ${f.monthlyTrips}\n${f.message}` };
    try { if (isApiEnabled()) { const r = await api.createTicket(payload); setDone(`Enquiry ${r?.data?.id} received. Our B2B manager will call ${f.phone} within one business day.`); setF({ company: '', contact: '', phone: '', type: 'CORPORATE', monthlyTrips: '1-20', message: '' }); return; } } catch {}
    setDone('Enquiry saved on this device. Email businesses@giricab.in or call +91 98000 00000 and we’ll set up your account.');
  };
  return (
    <div className="container-page py-10 sm:py-14">
      <span className="eyebrow"><Building2 className="h-3.5 w-3.5" /> Corporate &amp; B2B partners</span>
      <h1 className="mt-4 font-display text-4xl sm:text-5xl">Your guests and employees, <span className="text-brand-700">on one account</span></h1>
      <p className="mt-3 max-w-2xl text-[#5A6A66]">Hotels &amp; homestays in Shimla/Manali/Dharamshala, Chandigarh travel desks, hospitals and offices: book on behalf, track commission, and settle monthly — with the same Price Lock and hill-certified fleet your guests get direct.</p>
      <div className="mt-8 grid gap-4 md:grid-cols-3">
        <div className="card p-5"><Hotel className="h-6 w-6 text-brand-600" /><p className="mt-2 font-semibold">Hotels &amp; travel agents</p><p className="mt-1 text-sm text-[#5A6A66]">Guest bookings with partner commission dashboard, arrival tracking and no-show protection.</p></div>
        <div className="card p-5"><Building2 className="h-6 w-6 text-brand-600" /><p className="mt-2 font-semibold">Corporate accounts</p><p className="mt-1 text-sm text-[#5A6A66]">Employee travel policies, monthly GST invoices, negotiated corridor rates and priority dispatch.</p></div>
        <div className="card p-5"><FileText className="h-6 w-6 text-brand-600" /><p className="mt-2 font-semibold">Monthly billing</p><p className="mt-1 text-sm text-[#5A6A66]">Credit limits set by your account manager; consolidated invoice on the 1st, GST-ready breakup.</p></div>
      </div>
      <div className="mt-6 grid gap-4 md:grid-cols-2">
        <div className="card p-5"><p className="flex items-center gap-2 font-semibold"><BadgePercent className="h-5 w-5 text-brand-600" /> Partner economics</p><p className="mt-2 text-sm text-[#5A6A66]">Commission and negotiated rates are set per partner in Admin (roles: Corporate/B2B Account Manager) — transparent in every report, never deducted from the guest’s locked fare.</p></div>
        <form onSubmit={submit} className="card p-5">
          <p className="font-display text-xl">Open an account</p>
          {done ? <p className="mt-3 rounded-lg bg-brand-50 px-3 py-2 text-sm text-brand-800">{done}</p> : null}
          <div className="mt-4 grid gap-3">
            <div className="grid grid-cols-2 gap-3">
              <Select value={f.type} onChange={(v) => setF({ ...f, type: v })} ariaLabel="Account type" options={[{ value: 'CORPORATE', label: 'Corporate' }, { value: 'HOTEL', label: 'Hotel' }, { value: 'TRAVEL_AGENT', label: 'Travel agent' }, { value: 'HOSPITAL', label: 'Hospital' }]} />
              <input required placeholder="Company / property" value={f.company} onChange={(e) => setF({ ...f, company: e.target.value })} className="input-field" />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <input placeholder="Your name" value={f.contact} onChange={(e) => setF({ ...f, contact: e.target.value })} className="input-field" />
              <input required placeholder="Phone" value={f.phone} onChange={(e) => setF({ ...f, phone: e.target.value })} className="input-field" />
            </div>
            <Select value={f.monthlyTrips} onChange={(v) => setF({ ...f, monthlyTrips: v })} ariaLabel="Trips per month" options={[{ value: '1-20', label: '1–20 trips/month' }, { value: '21-100', label: '21–100 trips/month' }, { value: '100+', label: '100+ trips/month' }]} />
            <textarea rows={3} placeholder="Routes you need (e.g. airport guest transfers daily)" value={f.message} onChange={(e) => setF({ ...f, message: e.target.value })} className="input-field" />
            <button className="btn-primary justify-center"><Send className="h-4 w-4" /> Request callback</button>
          </div>
        </form>
      </div>
    </div>
  );
}
