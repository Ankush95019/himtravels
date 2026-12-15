'use client';

import { useEffect, useMemo, useState } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import {
  ArrowLeft, CheckCircle2, Shield, Lock, Phone, User, Mail, MapPin,
  MessageSquare, Plane, Tag, ChevronRight, AlertCircle, CreditCard, Banknote, Wallet, Loader2, KeyRound
} from 'lucide-react';
import { ADD_ONS, getFareRule, getLocationById, findRoute, VEHICLE_CATEGORIES } from '@/lib/data';
import { computeFare } from '@/lib/pricing';
import { formatPaise, formatDateTime, formatKm, formatDuration, cn } from '@/lib/utils';
import { useAppStore, type BookingRecord } from '@/lib/store';
import { getCustomerSession, openAuthModal, subscribeCustomerSession } from '@/lib/customer-session';
import { toast } from '@/lib/toast';
import { RouteMap } from '@/components/ui/RouteMap';
import { api, isApiEnabled } from '@/lib/api';
import { AnimatePresence, motion } from 'framer-motion';

function makeBookingNumber() {
  const d = new Date();
  const y = d.getFullYear().toString().slice(-2);
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  const rand = Math.random().toString(36).slice(2, 7).toUpperCase();
  return `GC${y}${m}${day}-${rand}`;
}

declare global {
  interface Window {
    Razorpay?: new (opts: any) => { open: () => void; on: (event: string, cb: (r: any) => void) => void };
  }
}

async function loadRazorpayScript(): Promise<boolean> {
  if (typeof window === 'undefined') return false;
  if (window.Razorpay) return true;
  return new Promise((resolve) => {
    const script = document.createElement('script');
    script.src = 'https://checkout.razorpay.com/v1/checkout.js';
    script.async = true;
    script.onload = () => resolve(true);
    script.onerror = () => resolve(false);
    document.body.appendChild(script);
  });
}

function openRazorpayCheckout(opts: {
  keyId: string;
  orderId: string;
  amountPaise: number;
  currency: string;
  name: string;
  email?: string;
  phone: string;
  bookingNumber: string;
  description: string;
}): Promise<{ razorpay_payment_id: string; razorpay_order_id: string; razorpay_signature: string }> {
  return new Promise(async (resolve, reject) => {
    const ok = await loadRazorpayScript();
    if (!ok || !window.Razorpay) {
      reject(new Error('Razorpay checkout could not be loaded. Please check your connection and try again.'));
      return;
    }
    const rz = new window.Razorpay({
      key: opts.keyId,
      amount: opts.amountPaise,
      currency: opts.currency || 'INR',
      name: 'GiriCab',
      description: opts.description,
      order_id: opts.orderId,
      prefill: { name: opts.name, email: opts.email || '', contact: opts.phone },
      notes: { bookingNumber: opts.bookingNumber },
      theme: { color: '#1E6A50' },
      modal: { ondismiss: () => reject(new Error('Payment was not completed. You can try again.')) },
      handler: (response: any) => resolve(response),
    });
    rz.on('payment.failed', (resp: any) => {
      reject(new Error(resp?.error?.description || 'Payment failed. Please try again.'));
    });
    rz.open();
  });
}

export default function BookPage() {
  const router = useRouter();
  const { search, selectedVehicleSlug, addOns, setAddOns, traveller, setTraveller, addBooking, clearBookingFlow } = useAppStore();
  const [couponInput, setCouponInput] = useState('');
  const [appliedCoupon, setAppliedCoupon] = useState('');
  const [couponMsg, setCouponMsg] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);
  const [paymentType, setPaymentType] = useState<'FULL' | 'PARTIAL_ADVANCE' | 'PAY_DRIVER'>('PARTIAL_ADVANCE');
  const [onlineEnabled, setOnlineEnabled] = useState<boolean | null>(null);
  useEffect(() => {
    api.paymentsConfig().then((r: any) => {
      if (r && typeof r.onlineEnabled === 'boolean') {
        setOnlineEnabled(r.onlineEnabled);
        if (!r.onlineEnabled) setPaymentType('PAY_DRIVER');
      }
    }).catch(() => { /* fail-open: leave payment options unchanged */ });
  }, []);
  const [isGuest, setIsGuest] = useState(false);
  useEffect(() => {
    const syncSession = () => {
      const session = getCustomerSession();
      setIsGuest(!session?.token);
      if (session?.token) {
        const user = session.user;
        setTraveller({
          ...(user.name ? { name: user.name } : {}),
          ...(user.phone ? { phone: user.phone.replace(/^\+91/, '') } : {}),
          ...(user.email ? { email: user.email } : {}),
        });
      }
    };
    syncSession();
    return subscribeCustomerSession(syncSession);
  }, [setTraveller]);
  const [agreed, setAgreed] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const clearErr = (key: string) =>
    setErrors((prev) => (prev[key] ? { ...prev, [key]: '' } : prev));
  const [submitError, setSubmitError] = useState<string | null>(null);

  const fromLoc = getLocationById(search.fromId);
  const toLoc = getLocationById(search.toId);
  const route = useMemo(() => findRoute(search.fromId, search.toId), [search.fromId, search.toId]);
  const vehicle = VEHICLE_CATEGORIES.find((v) => v.slug === selectedVehicleSlug);

  useEffect(() => {
    if (!selectedVehicleSlug || !route) {
      router.replace('/search');
    }
  }, [selectedVehicleSlug, route, router]);

  const selectedAddOnObjects = useMemo(
    () => ADD_ONS.filter((a) => addOns.includes(a.code)),
    [addOns]
  );

  const fare = useMemo(() => {
    if (!route || !selectedVehicleSlug) return null;
    const rule = getFareRule(selectedVehicleSlug as any, search.bookingType);
    if (!rule) return null;
    return computeFare({
      bookingType: search.bookingType,
      route,
      rule,
      pickupAt: new Date(search.pickupAt).toISOString(),
      returnAt: search.returnAt ? new Date(search.returnAt).toISOString() : null,
      selectedAddOns: selectedAddOnObjects,
      couponCode: appliedCoupon,
      paymentCollectionType: paymentType,
    });
  }, [route, selectedVehicleSlug, search.bookingType, search.pickupAt, search.returnAt, selectedAddOnObjects, appliedCoupon, paymentType]);

  const toggleAddOn = (code: string) => {
    setAddOns(addOns.includes(code) ? addOns.filter((c) => c !== code) : [...addOns, code]);
  };

  const applyCoupon = () => {
    const code = couponInput.trim().toUpperCase();
    if (!code) return;
    if (code === 'GIRIFIRST' || code === 'SHIMLA100') {
      setAppliedCoupon(code);
      setCouponMsg({ type: 'ok', text: code === 'GIRIFIRST' ? 'GIRIFIRST applied — 10% off (up to ₹200).' : 'SHIMLA100 applied — ₹100 off.' });
    } else {
      setAppliedCoupon('');
      setCouponMsg({ type: 'err', text: 'Invalid or expired coupon code.' });
    }
  };

  const validate = () => {
    const e: Record<string, string> = {};
    if (!traveller.name.trim() || traveller.name.trim().length < 2) e.name = 'Enter your full name.';
    if (!/^(\+91)?[6-9]\d{9}$/.test(traveller.phone.trim())) e.phone = 'Enter a valid Indian mobile number.';
    if (traveller.email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(traveller.email)) e.email = 'Enter a valid email address.';
    if (!traveller.pickupAddress.trim()) e.pickupAddress = 'Enter pickup address / landmark.';
    if (!agreed) e.agreed = 'Please accept the terms and cancellation policy.';
    setErrors(e);
    return Object.keys(e).length === 0;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitError(null);
    if (!validate() || !fare || !fromLoc || !toLoc || !vehicle) return;
    const session = getCustomerSession();
    if (!session?.token) {
      toast('Login is required to create and securely manage a booking.', 'info');
      openAuthModal();
      return;
    }
    const normalizePhone = (value: string) => value.replace(/\D/g, '').replace(/^91(?=\d{10}$)/, '');
    const phoneMatches = !!session.user.phone && normalizePhone(traveller.phone) === normalizePhone(session.user.phone);
    const emailMatches = !!session.user.email && !!traveller.email && traveller.email.trim().toLowerCase() === session.user.email.trim().toLowerCase();
    const phoneIsLinked = !!session.user.phone;
    const emailIsLinked = !!session.user.email;
    if ((phoneIsLinked && !phoneMatches) || (emailIsLinked && !emailMatches)) {
      setErrors((current) => ({ ...current, phone: 'Use the contact details linked to your account so only you can access this booking.' }));
      toast('Use your account contact details to book securely.', 'error');
      return;
    }
    setSubmitting(true);

    const createLocalBooking = async () => {
      await new Promise((r) => setTimeout(r, 600));
      const booking: BookingRecord = {
        id: `bk_${Date.now()}`,
        bookingNumber: makeBookingNumber(),
        status: 'CONFIRMED',
        createdAt: new Date().toISOString(),
        search,
        from: fromLoc,
        to: toLoc,
        vehicleName: vehicle.name,
        vehicleCategorySlug: vehicle.slug,
        fare,
        traveller: { ...traveller },
        paymentCollectionType: paymentType,
        addOns: [...addOns],
      };
      addBooking(booking);
      clearBookingFlow();
      router.push(`/book/confirmation?id=${encodeURIComponent(booking.id)}`);
    };

    try {
      // Try real API first (proxied via Next.js rewrites in dev/preview).
      if (isApiEnabled()) {
        try {
          const route = findRoute(search.fromId, search.toId);
          if (!route) throw new Error('Route not found for API booking');

          const quoteRequest = {
            bookingType: search.bookingType,
            vehicleCategorySlug: selectedVehicleSlug,
            routeId: route.id,
            pickupAt: new Date(search.pickupAt).toISOString(),
            returnAt: search.returnAt ? new Date(search.returnAt).toISOString() : null,
            addOns: addOns,
            couponCode: appliedCoupon || undefined,
            paymentCollectionType: paymentType,
          };

          const created = await api.createBooking({
            quoteRequest,
            customer: { name: traveller.name, phone: traveller.phone, email: traveller.email || undefined },
            pickupAddress: traveller.pickupAddress,
            dropAddress: traveller.dropAddress || undefined,
            specialRequests: traveller.specialRequests || undefined,
            flightNumber: traveller.flightNumber || undefined,
            trainNumber: undefined,
            paymentCollectionType: paymentType,
            idempotencyKey: `web_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`,
          });

          const bookingId = created.data.id;
          const bookingNumber = created.data.bookingNumber;

          if (paymentType === 'PAY_DRIVER') {
            await api.confirmPayDriver(bookingId);
          } else {
            const order = await api.createPaymentOrder(bookingId);
            const od = order.data;
            const isMock = od?.mode === 'mock' || od?.provider === 'mock' || !od?.keyId || od?.keyId === 'rzp_test_demo';

            if (isMock) {
              // Demo/mock mode: confirm immediately (no real charge).
              await api.confirmPayment(bookingId, { orderId: od.orderId, paymentId: `pay_demo_${Date.now()}` });
            } else {
              // Real Razorpay checkout.
              const payment = await openRazorpayCheckout({
                keyId: od.keyId,
                orderId: od.orderId,
                amountPaise: od.amountPaise,
                currency: od.currency || 'INR',
                name: traveller.name,
                email: traveller.email,
                phone: traveller.phone,
                bookingNumber,
                description: `${fromLoc.name} → ${toLoc.name} (${vehicle.name})`,
              });
              await api.confirmPayment(bookingId, {
                orderId: payment.razorpay_order_id,
                paymentId: payment.razorpay_payment_id,
                signature: payment.razorpay_signature,
              });
            }
          }

          const booking: BookingRecord = {
            id: bookingId,
            bookingNumber: bookingNumber,
            status: 'CONFIRMED',
            createdAt: created.data.createdAt || new Date().toISOString(),
            search,
            from: fromLoc,
            to: toLoc,
            vehicleName: vehicle.name,
            vehicleCategorySlug: vehicle.slug,
            fare,
            traveller: { ...traveller },
            paymentCollectionType: paymentType,
            addOns: [...addOns],
          };
          addBooking(booking);
          clearBookingFlow();
          toast(isGuest ? 'Booking confirmed! Login to track this trip in My bookings.' : 'Booking confirmed! Your driver will be assigned shortly.');
          router.push(`/book/confirmation?id=${encodeURIComponent(booking.id)}`);
          return;
        } catch (apiErr) {
          console.warn('API booking failed, falling back to local demo:', apiErr);
          toast('Saved on this device only (demo) — the server could not be reached.', 'info');
          // Fall through to local demo
        }
      }

      await createLocalBooking();
    } catch (err: any) {
      console.error(err);
      setSubmitError(err?.message || 'Something went wrong. Please try again.');
      setSubmitting(false);
    }
  };

  if (!route || !fromLoc || !toLoc || !vehicle || !fare) {
    return <div className="container-page py-20 text-center text-sm text-[#6B7C76]">Loading booking details...</div>;
  }

  return (
    <div className="bg-sand-50 pb-16">
      <div className="relative overflow-hidden border-b border-[#E6E2DA] bg-white">
        <div className="pointer-events-none absolute -top-16 right-0 h-56 w-56 rounded-full bg-brand-100/40 blur-3xl" />
        <div className="pointer-events-none absolute bottom-0 left-10 h-32 w-32 rounded-full bg-saffron-100/50 blur-3xl" />
        <div className="container-page relative py-5">
          <div className="flex items-center gap-3">
            <Link href="/search" className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-[#D8D3C9] bg-white text-[#5A6A66] hover:bg-brand-50">
              <ArrowLeft className="h-4 w-4" />
            </Link>
            <div>
              <p className="text-xs font-semibold uppercase tracking-wide text-[#7A8783]">Step 2 of 2</p>
              <h1 className="font-display text-2xl font-semibold tracking-tight text-ink-950 sm:text-3xl">Review &amp; confirm your <span className="text-brand-600">booking</span></h1>
            </div>
          </div>
        </div>
      </div>

      <div className="container-page mt-8">
        <form onSubmit={handleSubmit} className="grid gap-8 lg:grid-cols-12">
          <div className="space-y-6 lg:col-span-8">
            {/* Trip summary */}
            <div className="card p-5 sm:p-6">
              <div className="flex flex-wrap items-start justify-between gap-4">
                <div>
                  <p className="text-xs font-semibold uppercase tracking-wide text-[#7A8783]">Your trip</p>
                  <h2 className="mt-1 font-display text-xl font-semibold text-ink-950">
                    {fromLoc.name} <span className="text-saffron-500">→</span> {toLoc.name}
                  </h2>
                  <p className="mt-2 text-sm text-[#5F716B]">
                    {formatDateTime(new Date(search.pickupAt).toISOString())}
                    {search.bookingType === 'ROUND_TRIP' && search.returnAt ? ` · Return ${formatDateTime(new Date(search.returnAt).toISOString())}` : ''}
                  </p>
                </div>
                <div className="rounded-xl bg-brand-50 px-3 py-2 text-right">
                  <p className="text-xs text-brand-700">{vehicle.name}</p>
                  <p className="text-sm font-semibold text-brand-800">{formatKm(route.distanceMeters)} · ~{formatDuration(route.durationSeconds)}</p>
                </div>
                <div className="rounded-xl bg-saffron-50 px-3 py-2 text-right ring-1 ring-saffron-100 dark:bg-saffron-500/10 dark:ring-saffron-400/20">
                  <p className="text-xs text-saffron-700 dark:text-saffron-300">Total fare</p>
                  <p className="text-sm font-bold tabular-nums text-ink-950">{formatPaise(fare.totalPaise)}</p>
                </div>
              </div>
            </div>

            {/* Traveller details */}
            <div className="card p-5 sm:p-6">
              <h2 className="text-lg font-semibold text-ink-950">Traveller details</h2>
              <p className="mt-1 text-sm text-[#6B7C76]">We’ll use this to send booking confirmation and driver details.</p>

              <div className="mt-5 grid gap-4 sm:grid-cols-2">
                <div>
                  <label className="label-text" htmlFor="name">Full name *</label>
                  <div className="relative">
                    <User className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#7A8783]" />
                    <input id="name" autoComplete="name" className={cn('input-field pl-10', errors.name && 'border-red-300 ring-red-100')} placeholder="Your name" value={traveller.name} onChange={(e) => { setTraveller({ name: e.target.value }); clearErr('name'); }} />
                  </div>
                  {errors.name && <p className="mt-1 text-xs text-red-600">{errors.name}</p>}
                </div>
                <div>
                  <label className="label-text" htmlFor="phone">Mobile number *</label>
                  <div className="relative">
                    <Phone className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#7A8783]" />
                    <input id="phone" autoComplete="tel" inputMode="tel" className={cn('input-field pl-10', errors.phone && 'border-red-300 ring-red-100')} placeholder="10-digit mobile number" value={traveller.phone} onChange={(e) => { setTraveller({ phone: e.target.value }); clearErr('phone'); }} />
                  </div>
                  {errors.phone && <p className="mt-1 text-xs text-red-600">{errors.phone}</p>}
                </div>
                <div>
                  <label className="label-text" htmlFor="email">Email (for invoice)</label>
                  <div className="relative">
                    <Mail className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#7A8783]" />
                    <input id="email" type="email" autoComplete="email" inputMode="email" className={cn('input-field pl-10', errors.email && 'border-red-300 ring-red-100')} placeholder="you@example.com" value={traveller.email} onChange={(e) => { setTraveller({ email: e.target.value }); clearErr('email'); }} />
                  </div>
                  {errors.email && <p className="mt-1 text-xs text-red-600">{errors.email}</p>}
                </div>
                <div>
                  <label className="label-text" htmlFor="flight">Flight / train no. (optional)</label>
                  <div className="relative">
                    <Plane className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#7A8783]" />
                    <input id="flight" autoCapitalize="characters" className="input-field pl-10" placeholder="e.g. 6E 2142 / 12011" value={traveller.flightNumber} onChange={(e) => setTraveller({ flightNumber: e.target.value })} />
                  </div>
                  <p className="mt-1 text-[11px] text-[#7A8783]">We’ll track delays for airport/railway pickups.</p>
                </div>
                <div className="sm:col-span-2">
                  <label className="label-text" htmlFor="pickupAddr">Pickup address / landmark *</label>
                  <div className="relative">
                    <MapPin className="pointer-events-none absolute left-3.5 top-3.5 h-4 w-4 text-[#7A8783]" />
                    <input id="pickupAddr" className={cn('input-field pl-10', errors.pickupAddress && 'border-red-300 ring-red-100')} placeholder="House no., hotel, gate, landmark..." value={traveller.pickupAddress} onChange={(e) => { setTraveller({ pickupAddress: e.target.value }); clearErr('pickupAddress'); }} />
                  </div>
                  {errors.pickupAddress && <p className="mt-1 text-xs text-red-600">{errors.pickupAddress}</p>}
                </div>
                <div className="sm:col-span-2">
                  <label className="label-text" htmlFor="dropAddr">Drop address / landmark</label>
                  <div className="relative">
                    <MapPin className="pointer-events-none absolute left-3.5 top-3.5 h-4 w-4 text-[#7A8783]" />
                    <input id="dropAddr" className="input-field pl-10" placeholder="Hotel / exact drop point (optional)" value={traveller.dropAddress} onChange={(e) => setTraveller({ dropAddress: e.target.value })} />
                  </div>
                </div>
                <div className="sm:col-span-2">
                  <label className="label-text" htmlFor="notes">Special requests</label>
                  <div className="relative">
                    <MessageSquare className="pointer-events-none absolute left-3.5 top-3.5 h-4 w-4 text-[#7A8783]" />
                    <textarea id="notes" className="input-field min-h-[90px] pl-10" placeholder="Luggage details, elderly traveller, need a slow/comfort ride, pet info..." value={traveller.specialRequests} onChange={(e) => setTraveller({ specialRequests: e.target.value })} />
                  </div>
                </div>
              </div>
            </div>

            {/* Add-ons */}
            <div className="card p-5 sm:p-6">
              <h2 className="text-lg font-semibold text-ink-950">Add-ons (optional)</h2>
              <p className="mt-1 text-sm text-[#6B7C76]">Make the ride fit your trip. Add-ons are included in your locked total.</p>
              <div className="mt-5 grid gap-3 sm:grid-cols-2">
                {ADD_ONS.map((a) => {
                  const active = addOns.includes(a.code);
                  return (
                    <label key={a.code} className={cn('flex cursor-pointer items-start gap-3 rounded-xl border p-4 transition-all', active ? 'border-brand-300 bg-brand-50/60 ring-1 ring-brand-200' : 'border-[#E6E2DA] bg-white hover:border-brand-200')}>
                      <input type="checkbox" checked={active} onChange={() => toggleAddOn(a.code)} className="mt-0.5 h-5 w-5 flex-none rounded border-[#C9D2CD] text-brand-600 focus:ring-brand-500" />
                      <div className="flex-1">
                        <div className="flex items-start justify-between gap-2">
                          <p className="text-sm font-medium text-ink-900">{a.label}</p>
                          <p className="text-sm font-semibold text-ink-900">{formatPaise(a.pricePaise)}{a.perDay ? <span className="font-normal text-[#7A8783]">/day</span> : ''}</p>
                        </div>
                        <p className="mt-0.5 text-xs text-[#6B7C76]">{a.description}</p>
                      </div>
                    </label>
                  );
                })}
              </div>
            </div>

            {isGuest && (
              <div className="card flex flex-col gap-3 border-saffron-300/70 bg-saffron-50/80 p-4 sm:flex-row sm:items-center sm:justify-between dark:bg-saffron-500/10">
                <p className="flex items-start gap-2.5 text-sm leading-relaxed text-[#7A5A2A] dark:text-saffron-200">
                  <KeyRound className="mt-0.5 h-4 w-4 flex-none" aria-hidden />
                  <span><b>Login required to confirm.</b> We only show booking details to the account that created the trip.</span>
                </p>
                <button type="button" onClick={openAuthModal} className="btn-accent flex-none px-4 py-2 text-sm">Login to continue</button>
              </div>
            )}

            {/* Payment */}
            <div className="card p-5 sm:p-6">
              <h2 className="text-lg font-semibold text-ink-950">Payment option</h2>
              <p className="mt-1 text-sm text-[#6B7C76]">Choose how you’d like to pay. No forced full prepayment.</p>
              {onlineEnabled === false && (
                <p className="mt-3 rounded-xl bg-saffron-50 px-3.5 py-2.5 text-xs font-medium leading-relaxed text-saffron-800 dark:bg-saffron-500/10 dark:text-saffron-300" role="status">
                  Online payments open at launch — for now, choose <b>Pay to driver</b> (UPI or cash at trip time). Your booking confirms instantly either way.
                </p>
              )}
              <div className="mt-5 grid gap-3 sm:grid-cols-3">
                {([
                  { value: 'PARTIAL_ADVANCE', icon: CreditCard, title: 'Pay advance', desc: `Pay ${formatPaise(fare.advancePaise)} now, rest to driver`, recommended: true },
                  { value: 'FULL', icon: Wallet, title: 'Pay full amount', desc: `${formatPaise(fare.totalPaise)} now`, recommended: false },
                  { value: 'PAY_DRIVER', icon: Banknote, title: 'Pay to driver', desc: 'Pay full amount at trip time', recommended: false },
                ] as const).map((opt) => (
                  <label key={opt.value} className={cn('relative cursor-pointer rounded-xl border p-4 transition-all', paymentType === opt.value ? 'border-brand-300 bg-brand-50/60 ring-1 ring-brand-200' : 'border-[#E6E2DA] bg-white hover:border-brand-200', onlineEnabled === false && opt.value !== 'PAY_DRIVER' && 'cursor-not-allowed opacity-50')}>
                    {opt.recommended && <span className="absolute -top-2 right-3 rounded-full bg-saffron-400 px-2 py-0.5 text-[10px] font-bold uppercase tracking-wide text-ink-950">Recommended</span>}
                    <input type="radio" name="paymentType" value={opt.value} checked={paymentType === opt.value} disabled={onlineEnabled === false && opt.value !== 'PAY_DRIVER'} onChange={() => setPaymentType(opt.value)} className="sr-only" />
                    <opt.icon className={cn('h-5 w-5', paymentType === opt.value ? 'text-brand-700' : 'text-[#7A8783]')} />
                    <p className="mt-3 text-sm font-semibold text-ink-900">{opt.title}</p>
                    <p className="mt-1 text-xs leading-5 text-[#6B7C76]">{opt.desc}</p>
                  </label>
                ))}
              </div>
              {onlineEnabled === false ? (
                <p className="mt-4 flex items-center gap-2 text-xs text-[#6B7C76]">
                  <Lock className="h-3.5 w-3.5" />
                  Pay your driver by UPI or cash at trip time — no advance needed right now.
                </p>
              ) : (
                <p className="mt-4 flex items-center gap-2 text-xs text-[#6B7C76]">
                  <Lock className="h-3.5 w-3.5" />
                  Online payments are secured by Razorpay. UPI, cards, net banking & wallets supported.
                </p>
              )}
            </div>

            {/* Terms */}
            <div className="card p-5 sm:p-6">
              <label className="flex items-start gap-3">
                <input type="checkbox" checked={agreed} onChange={(e) => setAgreed(e.target.checked)} className="mt-0.5 h-5 w-5 flex-none rounded border-[#C9D2CD] text-brand-600 focus:ring-brand-500" />
                <span className="text-sm leading-6 text-[#5A6A66]">
                  I agree to the <Link href="/policies/terms" className="font-medium text-brand-700 underline underline-offset-2">Terms of Service</Link>, <Link href="/policies/privacy" className="font-medium text-brand-700 underline underline-offset-2">Privacy Policy</Link> and <Link href="/policies/cancellation" className="font-medium text-brand-700 underline underline-offset-2">Cancellation Policy</Link>.
                </span>
              </label>
              {errors.agreed && <p className="mt-2 text-xs text-red-600">{errors.agreed}</p>}
              <AnimatePresence initial={false}>
                {submitError && (
                  <motion.div
                    key="submit-error"
                    initial={{ height: 0, opacity: 0 }}
                    animate={{ height: 'auto', opacity: 1 }}
                    exit={{ height: 0, opacity: 0 }}
                    transition={{ duration: 0.3, ease: [0.22, 1, 0.36, 1] }}
                    className="overflow-hidden"
                  >
                    <p className="mt-3 rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700 ring-1 ring-red-100 dark:bg-red-500/10 dark:text-red-200" role="alert">{submitError}</p>
                  </motion.div>
                )}
              </AnimatePresence>

              <div className="mt-6 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                <p className="text-xs text-[#6B7C76]">
                  <span className="font-medium text-ink-900">Secure booking:</span> Your booking is created via the GiriCab API when available (mock payment if Razorpay keys are not configured), with automatic fallback to local demo mode.
                </p>
                <button type="submit" disabled={submitting} className="btn-accent min-w-[220px]">
                  {submitting ? (<><Loader2 className="h-4 w-4 animate-spin" aria-hidden /> Confirming…</>) : paymentType === 'PAY_DRIVER' ? 'Confirm booking' : `Pay ${formatPaise(paymentType === 'FULL' ? fare.totalPaise : fare.advancePaise)} & confirm`}
                  {!submitting && <ChevronRight className="h-4 w-4" />}
                </button>
              </div>
            </div>
          </div>

          {/* Fare sidebar */}
          <div className="lg:col-span-4">
            <div className="sticky top-24 space-y-4">
              <div className="card p-5">
                <h3 className="text-sm font-semibold text-ink-900">Fare breakdown</h3>
                <div className="mt-4 space-y-2.5">
                  {fare.lines.map((line) => (
                    <div key={line.code} className="flex items-start justify-between gap-4 text-sm">
                      <span className={line.amountPaise < 0 ? 'text-emerald-700' : 'text-[#5A6A66]'}>{line.label}</span>
                      <span className={cn('font-medium tabular-nums', line.amountPaise < 0 ? 'text-emerald-700' : 'text-ink-900')}>
                        {line.amountPaise < 0 ? '− ' : ''}{formatPaise(Math.abs(line.amountPaise))}
                      </span>
                    </div>
                  ))}
                </div>
                <div className="mt-4 border-t border-[#E3E0D9] pt-4">
                  <div className="flex items-center justify-between gap-4">
                    <span className="text-base font-semibold text-ink-900">Total</span>
                    <span className="text-xl font-semibold text-ink-950">{formatPaise(fare.totalPaise)}</span>
                  </div>
                  {paymentType === 'PARTIAL_ADVANCE' && (
                    <div className="mt-3 space-y-1.5 rounded-xl bg-brand-50 p-3 text-sm">
                      <div className="flex justify-between"><span className="text-brand-800">Pay now</span><span className="font-semibold text-brand-800">{formatPaise(fare.advancePaise)}</span></div>
                      <div className="flex justify-between"><span className="text-[#5A6A66]">Pay to driver</span><span className="font-medium text-ink-900">{formatPaise(fare.balancePaise)}</span></div>
                    </div>
                  )}
                </div>

                <div className="mt-5 border-t border-[#ECEAE5] pt-4">
                  <label className="label-text" htmlFor="coupon">Coupon code</label>
                  <div className="flex gap-2">
                    <div className="relative flex-1">
                      <Tag className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#7A8783]" />
                      <input id="coupon" className="input-field pl-10 py-2.5" placeholder="Enter code" value={couponInput} onChange={(e) => setCouponInput(e.target.value)} />
                    </div>
                    <button type="button" onClick={applyCoupon} className="rounded-xl border border-brand-200 bg-brand-50 px-4 py-2.5 text-sm font-semibold text-brand-700 hover:bg-brand-100">
                      Apply
                    </button>
                  </div>
                  {couponMsg && (
                    <p className={cn('mt-2 text-xs', couponMsg.type === 'ok' ? 'text-emerald-700' : 'text-red-600')}>{couponMsg.text}</p>
                  )}
                </div>
              </div>

              {route && fromLoc && toLoc && (
                <div className="card overflow-hidden">
                  <div className="flex items-center justify-between gap-3 px-5 pt-4">
                    <h3 className="flex items-center gap-1.5 text-sm font-semibold text-ink-900">
                      <MapPin className="h-4 w-4 text-brand-600" aria-hidden /> Your route
                    </h3>
                    <span className="text-xs text-[#7A8783]">{formatKm(route.distanceMeters)} · ~{formatDuration(route.durationSeconds)}</span>
                  </div>
                  <RouteMap
                    from={{ name: fromLoc.name, lat: fromLoc.lat, lng: fromLoc.lng }}
                    to={{ name: toLoc.name, lat: toLoc.lat, lng: toLoc.lng }}
                    className="mt-3 h-52 w-full"
                  />
                  <p className="px-5 py-3 text-xs leading-relaxed text-[#6B7C76]">
                    Preview from {fromLoc.name} to {toLoc.name}. Your driver follows the fastest safe hill route on trip day.
                  </p>
                </div>
              )}              <div className="card p-5">
                <h3 className="text-sm font-semibold text-ink-900">Price lock guarantee</h3>
                <ul className="mt-4 space-y-3">
                  {[
                    'Fare is locked at booking',
                    'Tolls & taxes included as shown',
                    'No hidden driver charges',
                    'Free cancellation up to 24 hrs',
                  ].map((t) => (
                    <li key={t} className="flex items-start gap-2.5 text-sm text-[#5A6A66]">
                      <CheckCircle2 className="mt-0.5 h-4 w-4 flex-none text-brand-600" />
                      {t}
                    </li>
                  ))}
                </ul>
              </div>

              <div className="rounded-2xl border border-[#E6E2DA] bg-white p-4 text-xs leading-5 text-[#6B7C76]">
                <div className="flex items-start gap-2">
                  <AlertCircle className="mt-0.5 h-4 w-4 flex-none text-[#7A8783]" />
                  <p>By confirming, you agree to share trip details with the assigned driver. Your number is masked when calling through the app (Phase 2).</p>
                </div>
              </div>
            </div>
          </div>
        </form>
      </div>
    </div>
  );
}
