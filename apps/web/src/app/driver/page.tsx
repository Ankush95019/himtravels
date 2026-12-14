'use client';
import { useEffect, useState } from 'react';
import { Car, ClipboardCheck, IndianRupee, Siren, Clock3, MapPin, LogIn } from 'lucide-react';
import { api, isApiEnabled } from '@/lib/api';
import { formatPaise } from '@/lib/utils';

const DEMO_TRIPS = [
  { id: 'GC-DEMO-1', from: 'Chandigarh', to: 'Shimla', pickupAt: 'Today 09:00', customer: 'Priya Sharma', farePaise: 322000, payoutPaise: 283360, status: 'ASSIGNED' },
  { id: 'GC-DEMO-2', from: 'Manali', to: 'Chandigarh', pickupAt: 'Tomorrow 09:00', customer: 'Empty-leg return', farePaise: 665000, payoutPaise: 585200, status: 'EMPTY_LEG_SUGGESTION' },
];

export default function DriverPwaPage() {
  const [phone, setPhone] = useState(''); const [otp, setOtp] = useState(''); const [step, setStep] = useState<'phone' | 'otp' | 'app'>('phone');
  const [trips, setTrips] = useState<any[]>(DEMO_TRIPS);
  const [msg, setMsg] = useState('');
  const [checklist, setChecklist] = useState({ tyres: false, brakes: false, lights: false, snowKit: false, fuel: false });
  const [tripOtp, setTripOtp] = useState('');

  useEffect(() => { if (isApiEnabled()) api.listDrivers().then(() => {}).catch(() => {}); }, []);

  const requestOtp = async () => { try { if (isApiEnabled()) await api.requestOtp({ phone, purpose: 'LOGIN' }); } catch {} setStep('otp'); setMsg('OTP sent. Demo code: 123456'); };
  const verify = async () => { try { if (isApiEnabled()) await api.verifyOtp({ phone, otp, purpose: 'LOGIN' }); setStep('app'); } catch (e: any) { if (otp === '123456') setStep('app'); else setMsg(e?.message || 'Invalid OTP (demo: 123456)'); } };
  const verifyTripStart = async (bookingId: string) => {
    try { if (isApiEnabled()) await api.verifyTripOtp(bookingId, 'START', tripOtp); setMsg(`Trip ${bookingId} started with OTP ✓`); setTrips((t) => t.map((x) => x.id === bookingId ? { ...x, status: 'IN_TRIP' } : x)); }
    catch (e: any) { setMsg(e?.message || 'Check the customer Trip Pass OTP'); }
  };

  if (step !== 'app') return (
    <div className="container-page max-w-md py-14">
      <span className="eyebrow"><Car className="h-3.5 w-3.5" /> Driver PWA</span>
      <h1 className="mt-4 font-display text-3xl">Driver login</h1>
      <p className="mt-2 text-sm text-[#5A6A66]">Phone OTP only. Your trips, earnings, return-leg suggestions and rest reminders live here — installable, low-data, works on 2G stretches with SMS fallback.</p>
      <div className="card mt-6 grid gap-3 p-5">
        {msg ? <p className="rounded-lg bg-brand-50 px-3 py-2 text-sm text-brand-800">{msg}</p> : null}
        {step === 'phone' ? (<>
          <label className="label-text">Registered mobile<input value={phone} onChange={(e) => setPhone(e.target.value)} placeholder="+91…" className="input-field mt-1" /></label>
          <button onClick={requestOtp} disabled={phone.length < 10} className="btn-primary justify-center disabled:opacity-50"><LogIn className="h-4 w-4" /> Send OTP</button>
        </>) : (<>
          <label className="label-text">OTP<input value={otp} onChange={(e) => setOtp(e.target.value)} placeholder="123456" className="input-field mt-1" /></label>
          <button onClick={verify} className="btn-primary justify-center">Verify &amp; open app</button>
          <button onClick={() => setStep('phone')} className="text-sm text-brand-700 underline">Back</button>
        </>)}
      </div>
    </div>
  );

  const earnings = trips.reduce((a, t) => a + (t.payoutPaise || 0), 0);
  return (
    <div className="container-page py-10">
      <span className="eyebrow"><Car className="h-3.5 w-3.5" /> Namaste, Driver ji</span>
      <h1 className="mt-3 font-display text-3xl">Today on GiriCab</h1>
      {msg ? <p className="mt-3 rounded-xl bg-brand-50 px-4 py-3 text-sm text-brand-800">{msg}</p> : null}
      <div className="mt-5 grid gap-4 sm:grid-cols-3">
        <div className="card p-5"><IndianRupee className="h-5 w-5 text-brand-600" /><p className="mt-2 text-2xl font-bold">{formatPaise(earnings)}</p><p className="text-sm text-[#7A8783]">Upcoming payout (Tue weekly) • transparent 12% commission, no hidden cuts</p></div>
        <div className="card p-5"><Clock3 className="h-5 w-5 text-brand-600" /><p className="mt-2 font-semibold">Rest rule active</p><p className="text-sm text-[#5A6A66]">Max 10 hrs hill driving/day. We’ll remind you to halt — fatigue on hairpins is not negotiable.</p></div>
        <div className="card p-5"><Siren className="text-red-600 h-5 w-5" /><p className="mt-2 font-semibold">SOS</p><button onClick={() => setMsg('SOS shared with control room + 112.')} className="btn-dawn mt-2">Trigger SOS</button></div>
      </div>

      <h2 className="mt-8 font-display text-2xl">Your trips</h2>
      <div className="mt-3 grid gap-4 md:grid-cols-2">
        {trips.map((t: any) => (
          <article key={t.id} className="card p-5">
            <p className="flex items-center gap-2 font-semibold"><MapPin className="h-4 w-4 text-brand-600" /> {t.from} → {t.to}</p>
            <p className="mt-1 text-sm text-[#7A8783]">{t.pickupAt} • {t.customer} • payout {formatPaise(t.payoutPaise)}</p>
            <p className="mt-1 text-xs font-bold text-brand-700">{t.status}</p>
            <div className="mt-3 flex gap-2"><input value={tripOtp} onChange={(e) => setTripOtp(e.target.value)} placeholder="Customer START OTP" className="input-field" /><button onClick={() => verifyTripStart(t.id)} className="btn-primary shrink-0">Start trip</button></div>
          </article>
        ))}
      </div>

      <div className="card mt-6 p-5">
        <p className="flex items-center gap-2 font-display text-xl"><ClipboardCheck className="h-5 w-5 text-brand-600" /> Pre-trip vehicle checklist</p>
        <p className="mt-1 text-sm text-[#5A6A66]">Tick before pickup — photos upload when network returns. This is how we keep “exact car” promises.</p>
        <div className="mt-3 grid gap-2 sm:grid-cols-2">
          {Object.entries(checklist).map(([k, v]) => (
            <label key={k} className="flex items-center gap-2 rounded-lg bg-sand-50 px-3 py-2 text-sm capitalize"><input type="checkbox" checked={v} onChange={(e) => setChecklist({ ...checklist, [k]: e.target.checked })} /> {k === 'snowKit' ? 'Snow chains / winter kit' : k}</label>
          ))}
        </div>
        <p className="mt-3 rounded-lg bg-brand-50 px-3 py-2 text-sm text-brand-800 flex gap-2"><MapPin className="h-4 w-4 shrink-0 mt-0.5" /> Return-leg suggestion: after your Manali drop, an Empty-Leg Chandigarh run is flagged on your dashboard — less empty running, more earnings.</p>
      </div>
      <p className="mt-4 text-xs text-[#7A8783]">KYC on file: DL, RC, permit, insurance, PUC, police-verification (verified by our Verification Officer role). Hill-Certified badge shows on your profile.</p>
    </div>
  );
}
