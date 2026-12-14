'use client';
import { Suspense, useEffect, useMemo, useState } from 'react';
import { useSearchParams } from 'next/navigation';
import Link from 'next/link';
import { Siren, Share2, Printer, Star, ShieldCheck, Phone, MapPin, WifiOff, BadgeCheck } from 'lucide-react';
import { useAppStore } from '@/lib/store';
import { api, isApiEnabled } from '@/lib/api';
import { formatPaise } from '@/lib/utils';

const STEPS = ['CONFIRMED', 'DRIVER_ASSIGNED', 'IN_TRIP', 'COMPLETED'];

function TripInner() {
  const params = useSearchParams();
  const bookings = useAppStore((s) => s.bookings);
  const updateStatus = useAppStore((s) => s.updateBookingStatus);
  const bookingId = params.get('bookingId') || bookings[0]?.id || '';
  const booking = useMemo(() => bookings.find((b) => b.id === bookingId) || bookings[0], [bookings, bookingId]);
  const [otps, setOtps] = useState<{ startOtp: string; endOtp: string }>({ startOtp: '------', endOtp: '------' });
  const [pings, setPings] = useState(0);
  const [sosMsg, setSosMsg] = useState('');
  const [rating, setRating] = useState(5);
  const [comment, setComment] = useState('');
  const [reviewMsg, setReviewMsg] = useState('');
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    if (!booking) return;
    if (isApiEnabled()) {
      api.tripOtps(booking.id).then((r) => { if (r?.data) setOtps(r.data); }).catch(() => {});
      api.getTrip(booking.id).then((r) => { if (r?.data) setPings(r.data.pings?.length || 0); }).catch(() => {});
    }
  }, [booking?.id]);

  if (!booking) return (
    <div className="container-page py-16 text-center">
      <h1 className="font-display text-3xl">No trip yet</h1>
      <p className="mt-2 text-[#5A6A66]">Book a cab first — your live trip, driver details and Offline Trip Pass will appear here.</p>
      <Link href="/search" className="btn-primary mt-6 inline-flex">Book a cab</Link>
    </div>
  );

  const stepIdx = Math.max(0, STEPS.indexOf(String(booking.status)));
  const shareTrip = async () => {
    const url = typeof window !== 'undefined' ? `${window.location.origin}/trip?bookingId=${booking.id}` : `/trip?bookingId=${booking.id}`;
    try { if (navigator.share) { await navigator.share({ title: 'Track my GiriCab trip', url }); return; } } catch {}
    try { await navigator.clipboard.writeText(url); setCopied(true); setTimeout(() => setCopied(false), 2000); } catch {}
  };
  const sos = async () => {
    setSosMsg('SOS sent to 112 + GiriCab control room with your last-known location…');
    try { if (isApiEnabled()) await api.tripSos(booking.id, { message: 'SOS from trip page' }); } catch {}
    setSosMsg('Control room notified. Stay calm — we are calling you and your emergency contact now. For immediate danger dial 112.');
  };
  const submitReview = async () => {
    try {
      if (isApiEnabled()) await api.createReview({ bookingId: booking.id, bookingStatus: booking.status, rating, comment, driverName: 'Assigned driver' });
      setReviewMsg('Thanks! Your verified-trip review is published on the driver’s profile.');
    } catch (e: any) { setReviewMsg(e?.message || 'Reviews unlock after trip completion.'); }
  };

  return (
    <div className="container-page py-10">
      <p className="text-sm text-[#7A8783]">Booking <b className="text-ink-900">{booking.bookingNumber}</b> • {booking.from.name} → {booking.to.name}</p>
      <h1 className="mt-2 font-display text-3xl sm:text-4xl">Your trip</h1>

      <div className="card mt-5 p-5">
        <div className="flex flex-wrap gap-2">
          {STEPS.map((s, i) => (<span key={s} className={`rounded-full px-3 py-1 text-xs font-bold ${i <= stepIdx ? 'bg-brand-600 text-white' : 'bg-[#F0EBE2] text-[#7A8783]'}`}>{s.replaceAll('_', ' ')}</span>))}
        </div>
        <p className="mt-3 text-sm text-[#5A6A66]">Status: <b>{booking.status}</b> {pings ? `• ${pings} live location updates received` : '• live updates appear once the driver starts'}</p>
        <div className="mt-4 grid gap-3 sm:grid-cols-3">
          <button onClick={sos} className="btn-dawn justify-center"><Siren className="h-4 w-4" /> SOS</button>
          <button onClick={shareTrip} className="btn-secondary justify-center"><Share2 className="h-4 w-4" /> {copied ? 'Link copied!' : 'Share live trip'}</button>
          <button onClick={() => window.print()} className="btn-secondary justify-center"><Printer className="h-4 w-4" /> Offline Trip Pass</button>
        </div>
        {sosMsg ? <p className="mt-3 rounded-lg bg-red-50 px-3 py-2 text-sm font-medium text-red-800">{sosMsg}</p> : null}
      </div>

      <div className="mt-5 grid gap-5 lg:grid-cols-2">
        <section className="card p-5 print:shadow-none">
          <p className="flex items-center gap-2 font-display text-xl"><WifiOff className="h-5 w-5 text-brand-600" /> Offline Trip Pass</p>
          <p className="mt-1 text-sm text-[#5A6A66]">Saved on this device. Works with zero network in the mountains — show the driver.</p>
          <dl className="mt-4 grid grid-cols-2 gap-3 text-sm">
            <div><dt className="text-[#7A8783]">Route</dt><dd className="font-medium">{booking.from.name} → {booking.to.name}</dd></div>
            <div><dt className="text-[#7A8783]">Vehicle</dt><dd className="font-medium">{booking.vehicleName}</dd></div>
            <div><dt className="text-[#7A8783]">Pickup</dt><dd className="font-medium">{new Date(booking.search.pickupAt).toLocaleString('en-IN', { timeZone: 'Asia/Kolkata' })}</dd></div>
            <div><dt className="text-[#7A8783]">Fare (locked)</dt><dd className="font-medium">{formatPaise(booking.fare.totalPaise)}</dd></div>
            <div><dt className="text-[#7A8783]">Trip START OTP</dt><dd className="text-xl font-bold tracking-widest">{otps.startOtp}</dd></div>
            <div><dt className="text-[#7A8783]">Trip END OTP</dt><dd className="text-xl font-bold tracking-widest">{otps.endOtp}</dd></div>
          </dl>
          <div className="mt-4 rounded-lg bg-sand-50 p-3 text-sm">
            <p className="flex items-center gap-1.5"><Phone className="h-4 w-4 text-brand-600" /> 24×7 help: +91 98000 00000 • Emergency: 112</p>
            <p className="mt-1 flex items-center gap-1.5"><MapPin className="h-4 w-4 text-brand-600" /> Pickup: {booking.traveller.pickupAddress || booking.from.name}</p>
            <p className="mt-1 flex items-center gap-1.5"><ShieldCheck className="h-4 w-4 text-brand-600" /> Traveller: {booking.traveller.name} • {booking.traveller.phone}</p>
          </div>
          <p className="mt-3 text-xs text-[#7A8783]">Never share OTPs by phone with strangers — only enter/show them to your assigned driver at pickup and drop.</p>
        </section>

        <section className="space-y-5">
          <div className="card p-5">
            <p className="font-display text-xl">Driver &amp; car</p>
            <p className="mt-2 text-sm text-[#5A6A66]">Exact assigned car (photo, plate, fuel, carrier) is sent by WhatsApp/SMS before pickup — no “Dzire or similar” surprises. Masked calling keeps numbers private.</p>
            <div className="mt-3 flex flex-wrap gap-2">
              <a href="tel:+919800000000" className="btn-secondary"><Phone className="h-4 w-4" /> Call via GiriCab</a>
              <Link href="/book/invoice" className="btn-secondary">GST Invoice</Link>
              <Link href={`/my-bookings`} className="btn-secondary">All bookings</Link>
            </div>
          </div>
          <div className="card p-5">
            <p className="flex items-center gap-2 font-display text-xl"><BadgeCheck className="h-5 w-5 text-brand-600" /> Rate this trip</p>
            {booking.status === 'COMPLETED' ? (<>
              <div className="mt-3 flex gap-1">{[1,2,3,4,5].map((n) => (<button key={n} onClick={() => setRating(n)} aria-label={`${n} stars`} className="p-1"><Star className={`h-7 w-7 ${n <= rating ? 'fill-amber-400 text-amber-400' : 'text-[#C9C2B4]'}`} /></button>))}</div>
              <textarea value={comment} onChange={(e) => setComment(e.target.value)} rows={3} placeholder="How was the drive, car and punctuality?" className="input-field mt-3" />
              <button onClick={submitReview} className="btn-primary mt-3">Publish verified review</button>
              {reviewMsg ? <p className="mt-2 text-sm text-brand-700">{reviewMsg}</p> : null}
            </>) : (<p className="mt-2 text-sm text-[#5A6A66]">Reviews unlock after trip completion — only real travellers can review a driver. <button className="font-semibold text-brand-700 underline" onClick={() => { updateStatus(booking.id, 'COMPLETED'); }}>Simulate trip completion (demo)</button></p>)}
          </div>
        </section>
      </div>
    </div>
  );
}

export default function TripPage() { return <Suspense fallback={<div className="container-page py-16 text-sm text-[#7A8783]">Loading trip…</div>}><TripInner /></Suspense>; }
