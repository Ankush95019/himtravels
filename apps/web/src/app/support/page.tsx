'use client';
import { useState } from 'react';
import { MessageCircle, PhoneCall, Ticket, ShieldCheck } from 'lucide-react';
import { api, isApiEnabled } from '@/lib/api';
import { Select } from '@/components/ui/Select';

const FAQS = [
  { q: 'Is the price really all-inclusive?', a: 'Yes — tolls, HP entry tax (where applicable), driver allowance, night charge and GST are itemised before payment and frozen (All-Inclusive Price Lock). If we ever charge extra that was not your own add-on, we refund the difference.' },
  { q: 'What if the driver cancels last minute?', a: 'Backup Driver Guarantee: we auto-reassign, and if pickup is delayed beyond tolerance you get wallet compensation. Every driver/vendor has a public reliability score.' },
  { q: 'What happens in a landslide / road closure?', a: 'Check the Live Road Board. If an official closure affects your trip you can reschedule free or take a full refund.' },
  { q: 'No network in the mountains — will I lose my booking?', a: 'No. Your Offline Trip Pass (My Bookings → Trip) caches driver details, OTPs and emergency numbers. All updates also go by SMS.' },
  { q: 'Can I book on WhatsApp / by phone?', a: 'Yes — tap the WhatsApp buttons anywhere, or call our 24×7 line. Hindi and Punjabi support available.' },
  { q: 'Lost something in the cab?', a: 'Raise a Lost & Found ticket below with your booking ID — we trace the assigned driver (masked number) and arrange return.' },
];

export default function SupportPage() {
  const [form, setForm] = useState({ subject: '', category: 'GENERAL', phone: '', bookingId: '', message: '' });
  const [done, setDone] = useState('');
  const submit = async (e: any) => {
    e.preventDefault();
    try { if (isApiEnabled()) { const r = await api.createTicket(form); setDone(`Ticket ${r?.data?.id} created. We will call/WhatsApp ${form.phone || 'you'} shortly.`); setForm({ subject: '', category: 'GENERAL', phone: '', bookingId: '', message: '' }); return; } } catch {}
    const id = `tkt_${Math.random().toString(36).slice(2, 8)}`;
    try { const all = JSON.parse(localStorage.getItem('giricab_tickets') || '[]'); all.unshift({ ...form, id }); localStorage.setItem('giricab_tickets', JSON.stringify(all)); } catch {}
    setDone(`Ticket ${id} saved on this device. Our 24×7 team will reach out.`);
  };
  return (
    <div className="container-page py-10 sm:py-14">
      <span className="eyebrow"><MessageCircle className="h-3.5 w-3.5" /> Help &amp; support</span>
      <h1 className="mt-4 font-display text-4xl sm:text-5xl">We’re awake <span className="text-brand-700">so you can sleep</span></h1>
      <p className="mt-3 max-w-2xl text-[#5A6A66]">24×7 night support line, live chat, callback requests and ticketing with status. In an emergency during a trip, use the SOS button on your Trip page (112 + our control room).</p>
      <div className="mt-6 grid gap-4 sm:grid-cols-3">
        <a href="tel:+919800000000" className="card flex items-center gap-3 p-5"><PhoneCall className="h-6 w-6 text-brand-600" /><span><b>Call 24×7</b><br /><span className="text-sm text-[#5A6A66]">+91 98000 00000</span></span></a>
        <a href="https://wa.me/919800000000?text=Hi%20GiriCab%2C%20I%20need%20help%20with%20my%20booking" target="_blank" rel="noreferrer" className="card flex items-center gap-3 p-5"><MessageCircle className="h-6 w-6 text-brand-600" /><span><b>WhatsApp us</b><br /><span className="text-sm text-[#5A6A66]">Hindi / English / Punjabi</span></span></a>
        <div className="card flex items-center gap-3 p-5"><ShieldCheck className="h-6 w-6 text-brand-600" /><span><b>Grievance officer</b><br /><span className="text-sm text-[#5A6A66]">support@giricab.in (DPDP)</span></span></div>
      </div>
      <div className="mt-10 grid gap-8 lg:grid-cols-2">
        <form onSubmit={submit} className="card p-6">
          <p className="flex items-center gap-2 font-display text-xl"><Ticket className="h-5 w-5 text-brand-600" /> Raise a ticket / request callback</p>
          {done ? <p className="mt-3 rounded-lg bg-brand-50 px-3 py-2 text-sm text-brand-800">{done}</p> : null}
          <div className="mt-4 grid gap-3">
            <input required placeholder="Subject" value={form.subject} onChange={(e) => setForm({ ...form, subject: e.target.value })} className="input-field" />
            <div className="grid grid-cols-2 gap-3">
              <Select
                value={form.category}
                onChange={(v) => setForm({ ...form, category: v })}
                ariaLabel="Category"
                options={[
                  { value: 'GENERAL', label: 'General question' },
                  { value: 'LOST_AND_FOUND', label: 'Lost & found' },
                  { value: 'REFUND', label: 'Refund' },
                  { value: 'DRIVER_BEHAVIOUR', label: 'Driver behaviour' },
                  { value: 'CALLBACK', label: 'Request a callback' },
                  { value: 'RESCHEDULE', label: 'Reschedule a trip' },
                ]}
              />
              <input placeholder="Phone (for callback)" value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} className="input-field" />
            </div>
            <input placeholder="Booking ID / number (optional)" value={form.bookingId} onChange={(e) => setForm({ ...form, bookingId: e.target.value })} className="input-field" />
            <textarea rows={4} placeholder="Tell us what happened…" value={form.message} onChange={(e) => setForm({ ...form, message: e.target.value })} className="input-field" />
            <button className="btn-primary justify-center">Submit ticket</button>
          </div>
        </form>
        <div>
          <h2 className="font-display text-2xl">Frequently asked</h2>
          <div className="mt-4 space-y-3">
            {FAQS.map((f) => (<details key={f.q} className="card p-4"><summary className="cursor-pointer font-semibold">{f.q}</summary><p className="mt-2 text-sm text-[#5A6A66]">{f.a}</p></details>))}
          </div>
        </div>
      </div>
    </div>
  );
}
