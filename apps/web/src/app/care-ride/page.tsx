'use client';
import { useState } from 'react';
import Link from 'next/link';
import { HeartPulse, Clock3, Accessibility, ArrowRight } from 'lucide-react';
import { useAppStore } from '@/lib/store';
import { TimePicker } from '@/components/ui/DateTimePicker';

export default function CareRidePage() {
  const setSearch = useAppStore((s) => s.setSearch);
  const setAddOns = useAppStore((s) => s.setAddOns);
  const [appt, setAppt] = useState('09:00');
  const start = () => { setSearch({ fromId: 'shimla', toId: 'pgimer', bookingType: 'ONE_WAY' }); setAddOns(['WHEELCHAIR_FRIENDLY', 'WAIT_AT_HOSPITAL']); };
  return (
    <div className="container-page py-10 sm:py-14">
      <span className="eyebrow"><HeartPulse className="h-3.5 w-3.5" /> Care Ride — hospital trips, gentler</span>
      <h1 className="mt-4 font-display text-4xl sm:text-5xl">Built for PGIMER days. <span className="text-brand-700">Stress-free both ways.</span></h1>
      <p className="mt-3 max-w-2xl text-[#5A6A66]">Thousands of Himachal families travel to PGIMER, Fortis and Max Mohali every week. Care Ride times the pickup around your hospital appointment, the driver waits while you’re inside, and the return is flexible — no haggling at 2 AM outside the emergency gate.</p>
      <div className="mt-8 grid gap-4 md:grid-cols-3">
        <div className="card p-5"><Clock3 className="h-6 w-6 text-brand-600" /><p className="mt-2 font-semibold">Appointment-aware pickup</p><p className="mt-1 text-sm text-[#5A6A66]">Tell us your OPD slot; we back-time the hill departure with a buffer for Shimla-highway traffic.</p>
          <div className="mt-4"><span className="label-text">OPD appointment time</span><TimePicker value={appt} onChange={setAppt} className="mt-1" /></div></div>
        <div className="card p-5"><Accessibility className="h-6 w-6 text-brand-600" /><p className="mt-2 font-semibold">Wheelchair-friendly vehicles</p><p className="mt-1 text-sm text-[#5A6A66]">Easy-access cars, attendant seating, step-free loading help and patient-first drivers.</p></div>
        <div className="card p-5"><HeartPulse className="h-6 w-6 text-brand-600" /><p className="mt-2 font-semibold">Wait-at-hospital packages</p><p className="mt-1 text-sm text-[#5A6A66]">Wait 2–4 hrs included plans (<b>WAIT_AT_HOSPITAL</b>), flexible return when discharged. Coupon <b>CARE200</b> = ₹200 off.</p></div>
      </div>
      <div className="card mt-8 p-6">
        <p className="font-display text-xl">Example: Shimla → PGIMER Chandigarh (Care Ride)</p>
        <p className="mt-2 text-sm text-[#5A6A66]">Appointment {appt} → suggested pickup ≈ {appt} minus hill-drive + buffer (our ops confirms on call). Gentle-driving and extra-breaks preferences are noted on the booking automatically.</p>
        <button onClick={start} className="btn-primary mt-5"><Link href="/search" className="flex items-center gap-2">Start a Care Ride booking <ArrowRight className="h-4 w-4" /></Link></button>
        <p className="mt-2 text-xs text-[#7A8783]">Also available: Mohali hospitals (Fortis/Max) — set pickup/drop in the search form.</p>
      </div>
    </div>
  );
}
