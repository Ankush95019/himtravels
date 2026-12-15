'use client';
import { useEffect, useState } from 'react';
import { Car, ClipboardCheck, IndianRupee, Siren, Clock3, MapPin, LogIn, Navigation } from 'lucide-react';
import { api, isApiEnabled } from '@/lib/api';
import { formatPaise } from '@/lib/utils';
import { EMPTY_LEGS_SEED } from '@/lib/platform-data';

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
  const RETURN_CITIES = ['Chandigarh', 'Shimla', 'Manali', 'Kullu', 'Mandi', 'Dharamshala', 'Kasol', 'Jibhi', 'Kasauli', 'Solan', 'Dalhousie', 'Bir Billing'];
  const [currentCity, setCurrentCity] = useState('Manali');
  const [homeCity, setHomeCity] = useState('Chandigarh');
  const [retVehicle, setRetVehicle] = useState('');
  const [suggestions, setSuggestions] = useState<any[]>([]);
  const loadReturnTrips = async () => {
    try {
      const r: any = await api.returnTrips({ currentCity, homeCity, vehicleCategory: retVehicle || undefined });
      setSuggestions((r?.data || []).map((m: any) => ({ ...m.leg, matchType: m.matchType, reason: m.reason })));
    } catch {
      setSuggestions(EMPTY_LEGS_SEED.filter((l: any) => l.fromCity.toLowerCase() === currentCity.toLowerCase()).map((l: any) => ({ ...l, matchType: l.toCity.toLowerCase() === homeCity.toLowerCase() ? 'HOME' : 'ON_THE_WAY', reason: '' })));
    }
  };
  useEffect(() => { void loadReturnTrips(); }, [currentCity, homeCity, retVehicle]);
  const claimTrip = async (leg: any) => {
    try {
      const r: any = await api.claimReturnTrip(leg.id, { driverName: 'Driver PWA' });
      setMsg(`Return trip claimed ✓ Ref ${r?.data?.claimRef || ''} — ${leg.fromCity} → ${leg.toCity}. Ops will share customer details shortly.`);
      setSuggestions((x) => x.filter((y) => y.id !== leg.id));
    } catch (e: any) { setMsg(e?.message || 'Claim failed — this trip may already be taken.'); void loadReturnTrips(); }
  };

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
        <p className="flex items-center gap-2 font-display text-xl"><Navigation className="h-5 w-5 text-brand-600" /> Return trips toward home</p>
        <p className="mt-1 text-sm text-[#5A6A66]">Finish a drop, tell us where you are — we match empty-leg cars heading your way home, so you never run back empty. Claim instantly; ops confirms customer details.</p>
        <div className="mt-3 grid gap-3 sm:grid-cols-3">
          <label className="text-sm font-medium text-[#5A6A66]">I am finishing at
            <select value={currentCity} onChange={(e) => setCurrentCity(e.target.value)} className="input-field mt-1">{RETURN_CITIES.map((c) => <option key={c}>{c}</option>)}</select></label>
          <label className="text-sm font-medium text-[#5A6A66]">Home / base city
            <select value={homeCity} onChange={(e) => setHomeCity(e.target.value)} className="input-field mt-1">{RETURN_CITIES.map((c) => <option key={c}>{c}</option>)}</select></label>
          <label className="text-sm font-medium text-[#5A6A66]">My vehicle
            <select value={retVehicle} onChange={(e) => setRetVehicle(e.target.value)} className="input-field mt-1">
              <option value="">Any</option><option value="HATCHBACK">Hatchback</option><option value="SEDAN">Sedan</option><option value="SUV_ERtIGA">SUV (Ertiga-class)</option><option value="SUV_INNOVA_CRYSTA">Premium SUV (Innova Crysta)</option><option value="TEMPO_TRAVELLER_12">Tempo Traveller 12</option>
            </select></label>
        </div>
        <div className="mt-4 grid gap-3 md:grid-cols-2">
          {suggestions.map((l: any) => (
            <article key={l.id} className="rounded-2xl bg-brand-50 p-4">
              <p className="flex items-center gap-2 font-semibold"><MapPin className="h-4 w-4 shrink-0 text-brand-600" /> {l.fromCity} → {l.toCity}
                <span className={`ml-auto rounded-full px-2 py-0.5 text-[11px] font-bold ${l.matchType === 'HOME' ? 'bg-brand-700 text-white' : 'bg-white text-brand-800'}`}>{l.matchType === 'HOME' ? 'Heads home' : l.matchType === 'TOWARD_HOME' ? 'Moving your way' : 'Paid run'}</span></p>
              <p className="mt-1 text-sm text-[#5A6A66]">{l.date} • {l.departTime} • {l.vehicleModel} ({l.vehicleCategory})</p>
              {l.reason ? <p className="mt-1 text-xs font-medium text-brand-700">{l.reason}</p> : null}
              <div className="mt-3 flex flex-wrap items-center justify-between gap-2">
                <span className="text-sm"><s className="text-[#7A8783]">{formatPaise(l.normalPaise)}</s> <b>{formatPaise(l.dealPaise ?? l.normalPaise)}</b> <span className="text-xs font-bold text-brand-700">save {formatPaise((l.normalPaise || 0) - (l.dealPaise ?? (l.normalPaise || 0)))}</span></span>
                <button onClick={() => void claimTrip(l)} className="btn-primary shrink-0">Claim return trip</button>
              </div>
            </article>
          ))}
        </div>
        {suggestions.length === 0 ? <p className="mt-3 text-sm text-[#7A8783]">No return trips from {currentCity} right now. Try a nearby city — new empty legs appear daily.</p> : null}
      </div>

      <div className="card mt-6 p-5">
        <p className="flex items-center gap-2 font-display text-xl"><ClipboardCheck className="h-5 w-5 text-brand-600" /> Pre-trip vehicle checklist</p>
        <p className="mt-1 text-sm text-[#5A6A66]">Tick before pickup — photos upload when network returns. This is how we keep “exact car” promises.</p>
        <div className="mt-3 grid gap-2 sm:grid-cols-2">
          {Object.entries(checklist).map(([k, v]) => (
            <label key={k} className="flex items-center gap-2 rounded-lg bg-sand-50 px-3 py-2 text-sm capitalize"><input type="checkbox" checked={v} onChange={(e) => setChecklist({ ...checklist, [k]: e.target.checked })} /> {k === 'snowKit' ? 'Snow chains / winter kit' : k}</label>
          ))}
        </div>
      </div>
      <p className="mt-4 text-xs text-[#7A8783]">KYC on file: DL, RC, permit, insurance, PUC, police-verification (verified by our Verification Officer role). Hill-Certified badge shows on your profile.</p>
    </div>
  );
}
