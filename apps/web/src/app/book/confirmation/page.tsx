'use client';

import { Suspense, useEffect, useState } from 'react';
import { useSearchParams } from 'next/navigation';
import Link from 'next/link';
import { CheckCircle2, Phone, MessageCircle, Calendar, MapPin, Car, ArrowRight, Copy, Shield, UserCheck, FileText, Clock, BadgeCheck } from 'lucide-react';
import { useAppStore } from '@/lib/store';
import { useHydrated } from '@/lib/use-hydrated';
import { formatPaise, formatDateTime, formatKm } from '@/lib/utils';
import { api, isApiEnabled } from '@/lib/api';

function ConfirmationContent() {
  const params = useSearchParams();
  const id = params.get('id');
  const hydrated = useHydrated();
  const bookings = useAppStore((s) => s.bookings);
  const [copied, setCopied] = useState(false);
  const [liveBooking, setLiveBooking] = useState<any | null>(null);
  const [liveError, setLiveError] = useState<string | null>(null);

  const localBooking = id ? bookings.find((b) => b.id === id) : undefined;

  // Fetch live booking from API (so driver assignment / status updates show up)
  useEffect(() => {
    if (!id || !isApiEnabled()) return;
    let cancelled = false;
    const load = async () => {
      try {
        const res = await api.getBooking(id);
        if (!cancelled) { setLiveBooking(res.data); setLiveError(null); }
      } catch (e: any) {
        // Not found in API is fine for local-demo bookings
        if (!cancelled) setLiveError(e?.message || null);
      }
    };
    load();
    const t = setInterval(load, 8000);
    return () => { cancelled = true; clearInterval(t); };
  }, [id]);

  if (!hydrated) {
    return <div className="container-page py-20 text-center text-sm text-[#6B7C76]">Loading confirmation...</div>;
  }

  const booking = localBooking;
  if (!booking) {
    return (
      <div className="container-page py-20 text-center">
        <h1 className="font-display text-2xl font-semibold text-ink-950">Booking not found</h1>
        <p className="mt-2 text-sm text-[#6B7C76]">This confirmation is stored in your browser session.</p>
        <Link href="/" className="btn-primary mt-6">Go home</Link>
      </div>
    );
  }

  const status = liveBooking?.status || booking.status;
  const driver = liveBooking?.driver || (booking as any).driver || null;
  const invoiceNumber = liveBooking?.invoiceNumber || null;
  const bookingNumber = liveBooking?.bookingNumber || booking.bookingNumber;
  const isAssigned = status === 'DRIVER_ASSIGNED' || status === 'DRIVER_EN_ROUTE' || status === 'ARRIVED' || status === 'IN_TRIP' || status === 'COMPLETED';

  const copyNumber = async () => {
    try {
      await navigator.clipboard.writeText(bookingNumber);
      setCopied(true);
      setTimeout(() => setCopied(false), 1500);
    } catch {}
  };

  const whatsappText = encodeURIComponent(
    `Hi GiriCab, I have a booking ${bookingNumber} from ${booking.from.name} to ${booking.to.name} on ${formatDateTime(new Date(booking.search.pickupAt).toISOString())}.`
  );

  return (
    <div className="bg-dawn-mesh py-10 sm:py-14 relative overflow-hidden">
      <div className="pointer-events-none absolute -top-16 right-0 h-72 w-72 rounded-full bg-brand-100/40 blur-3xl" />
      <div className="pointer-events-none absolute bottom-10 left-0 h-56 w-56 rounded-full bg-saffron-100/40 blur-3xl" />
      <div className="container-page relative">
        <div className="mx-auto max-w-3xl">
          <div className="card overflow-hidden reveal">
            <div className="relative bg-gradient-to-br from-brand-700 via-brand-600 to-brand-800 px-6 py-8 text-center text-white sm:px-10">
              <div className="pointer-events-none absolute inset-0" aria-hidden="true">
                <div className="absolute -top-10 right-10 h-40 w-40 rounded-full bg-saffron-400/25 blur-3xl" />
                <div className="absolute bottom-0 left-0 h-32 w-32 rounded-full bg-white/10 blur-2xl" />
              </div>
              <div className="relative">
                <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-white/15 ring-1 ring-white/20">
                  <CheckCircle2 className="h-8 w-8 text-white" />
                </div>
                <p className="mt-4 text-sm font-medium text-brand-100">{isAssigned ? 'Driver assigned' : 'Booking confirmed'}</p>
                <h1 className="mt-2 font-display text-3xl font-semibold tracking-tight sm:text-4xl">
                  {isAssigned ? 'Your driver is set!' : "You're going to the hills!"}
                </h1>
                <p className="mx-auto mt-3 max-w-md text-sm leading-6 text-brand-100/85">
                  {isAssigned
                    ? 'Your driver details are below. Have a safe ride — we’ll be here if you need anything.'
                    : 'Your booking is confirmed. Driver details will appear here once ops assigns a driver.'}
                </p>
              </div>
            </div>

            <div className="p-6 sm:p-8">
              <div className="flex flex-col items-start justify-between gap-4 rounded-2xl border border-[#E6E2DA] bg-sand-50 p-4 sm:flex-row sm:items-center">
                <div>
                  <p className="text-xs font-semibold uppercase tracking-wide text-[#7A8783]">Booking ID</p>
                  <p className="mt-1 font-mono text-xl font-semibold text-ink-950">{bookingNumber}</p>
                  <div className="mt-2 flex items-center gap-2">
                    <StatusPill status={status} />
                    {liveBooking && <span className="text-[11px] text-brand-700">Live status</span>}
                  </div>
                </div>
                <div className="flex gap-2">
                  <button type="button" onClick={copyNumber} className="btn-secondary py-2.5">
                    <Copy className="h-4 w-4" />
                    {copied ? 'Copied' : 'Copy ID'}
                  </button>
                  {id && (
                    <Link href={`/book/invoice?id=${encodeURIComponent(id)}`} className="btn-secondary py-2.5" target="_blank">
                      <FileText className="h-4 w-4" />
                      Invoice
                    </Link>
                  )}
                </div>
              </div>

              {driver && (
                <div className="mt-6 rounded-2xl border border-brand-200 bg-gradient-to-br from-brand-50 to-white p-5">
                  <div className="flex items-start justify-between gap-4">
                    <div className="flex items-start gap-4">
                      <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-brand-600 text-white shadow-soft">
                        <UserCheck className="h-6 w-6" />
                      </div>
                      <div>
                        <p className="text-xs font-semibold uppercase tracking-wide text-brand-700">Your driver</p>
                        <p className="mt-1 font-display text-xl font-semibold text-ink-950">{driver.name}</p>
                        <p className="mt-1 text-sm text-[#5A6A66]">{driver.vehicleModel} · <span className="font-mono font-medium text-ink-900">{driver.vehicleNumber}</span></p>
                        <div className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-xs text-[#6B7C76]">
                          <span className="inline-flex items-center gap-1"><BadgeCheck className="h-3.5 w-3.5 text-brand-600" /> Hill-certified</span>
                          <span className="inline-flex items-center gap-1">★ {driver.rating}</span>
                          {driver.languages?.length ? <span>{driver.languages.join(', ')}</span> : null}
                        </div>
                      </div>
                    </div>
                    <a href={`tel:${driver.phone.replace(/\s/g, '')}`} className="btn-primary py-2.5">
                      <Phone className="h-4 w-4" /> Call
                    </a>
                  </div>
                </div>
              )}

              <div className="mt-6 grid gap-6 sm:grid-cols-2">
                <div className="space-y-4">
                  <div className="flex gap-3">
                    <MapPin className="mt-0.5 h-4 w-4 flex-none text-brand-600" />
                    <div>
                      <p className="text-xs font-semibold uppercase tracking-wide text-[#7A8783]">Route</p>
                      <p className="mt-1 text-sm font-medium text-ink-900">{booking.from.name} → {booking.to.name}</p>
                      <p className="mt-0.5 text-xs text-[#6B7C76]">{formatKm(booking.fare.billableDistanceMeters)} billable</p>
                    </div>
                  </div>
                  <div className="flex gap-3">
                    <Calendar className="mt-0.5 h-4 w-4 flex-none text-brand-600" />
                    <div>
                      <p className="text-xs font-semibold uppercase tracking-wide text-[#7A8783]">Pickup</p>
                      <p className="mt-1 text-sm font-medium text-ink-900">{formatDateTime(new Date(booking.search.pickupAt).toISOString())}</p>
                      {booking.search.bookingType === 'ROUND_TRIP' && booking.search.returnAt && (
                        <p className="mt-0.5 text-xs text-[#6B7C76]">Return: {formatDateTime(new Date(booking.search.returnAt).toISOString())}</p>
                      )}
                    </div>
                  </div>
                </div>
                <div className="space-y-4">
                  <div className="flex gap-3">
                    <Car className="mt-0.5 h-4 w-4 flex-none text-brand-600" />
                    <div>
                      <p className="text-xs font-semibold uppercase tracking-wide text-[#7A8783]">Vehicle</p>
                      <p className="mt-1 text-sm font-medium text-ink-900">{booking.vehicleName}</p>
                      <p className="mt-0.5 text-xs text-[#6B7C76]">{booking.search.passengers} passenger{booking.search.passengers > 1 ? 's' : ''}</p>
                    </div>
                  </div>
                  <div className="flex gap-3">
                    <Shield className="mt-0.5 h-4 w-4 flex-none text-brand-600" />
                    <div>
                      <p className="text-xs font-semibold uppercase tracking-wide text-[#7A8783]">Fare (locked)</p>
                      <p className="mt-1 text-sm font-semibold text-ink-900">{formatPaise(booking.fare.totalPaise)}</p>
                      <p className="mt-0.5 text-xs text-[#6B7C76]">
                        {booking.paymentCollectionType === 'FULL' ? 'Paid in full (demo)' :
                         booking.paymentCollectionType === 'PAY_DRIVER' ? 'Pay to driver' :
                         `${formatPaise(booking.fare.advancePaise)} advance · ${formatPaise(booking.fare.balancePaise)} to driver`}
                      </p>
                    </div>
                  </div>
                </div>
              </div>

              <div className="mt-8 rounded-2xl border border-brand-100 bg-brand-50/60 p-5">
                <h2 className="text-sm font-semibold text-brand-800">What happens next</h2>
                <ol className="mt-4 space-y-3">
                  {[
                    { text: 'Booking confirmed and fare locked.', done: true },
                    { text: 'Ops assigns a hill-certified driver and shares car & driver details.', done: isAssigned },
                    { text: 'Driver arrives at pickup. Share your live trip with family (production).', done: false },
                    { text: 'Pay the locked fare — no hidden charges at the end.', done: false },
                  ].map((step, i) => (
                    <li key={i} className="flex gap-3 text-sm text-[#4D5F59]">
                      <span className={`flex h-6 w-6 flex-none items-center justify-center rounded-full text-xs font-semibold shadow-sm ${step.done ? 'bg-brand-600 text-white' : 'bg-white text-brand-700'}`}>{step.done ? '✓' : i + 1}</span>
                      <span className="pt-0.5">{step.text}</span>
                    </li>
                  ))}
                </ol>
                {!isAssigned && liveBooking && (
                  <p className="mt-4 flex items-center gap-2 text-xs text-[#6B7C76]"><Clock className="h-3.5 w-3.5" /> This page refreshes automatically for driver assignment updates.</p>
                )}
              </div>

              <div className="mt-8 flex flex-col gap-3 sm:flex-row sm:flex-wrap">
                <Link href="/my-bookings" className="btn-primary">
                  View my bookings
                  <ArrowRight className="h-4 w-4" />
                </Link>
                <a href={`https://wa.me/919800000000?text=${whatsappText}`} className="btn-secondary">
                  <MessageCircle className="h-4 w-4" />
                  WhatsApp support
                </a>
                <a href="tel:+919800000000" className="btn-secondary">
                  <Phone className="h-4 w-4" />
                  Call support
                </a>
              </div>

              <p className="mt-6 text-xs leading-5 text-[#7A8783]">
                {liveBooking
                  ? `Live booking from API (${status}). ${invoiceNumber ? `Invoice ${invoiceNumber} generated.` : 'Invoice will be available once confirmed.'} Payment is in demo/mock mode unless real gateway keys are configured.`
                  : 'Demo confirmation (local session). In production this follows OTP verification and real payment confirmation, and driver details come from ops assignment.'}
              </p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

function StatusPill({ status }: { status: string }) {
  const map: Record<string, string> = {
    CONFIRMED: 'bg-emerald-50 text-emerald-700 ring-1 ring-emerald-200/60',
    DRIVER_ASSIGNED: 'bg-brand-50 text-brand-700 ring-1 ring-brand-200/60',
    COMPLETED: 'bg-sky-50 text-sky-700 ring-1 ring-sky-200/60',
    IN_TRIP: 'bg-saffron-50 text-saffron-700 ring-1 ring-saffron-200/60',
    PENDING_PAYMENT: 'bg-amber-50 text-amber-700 ring-1 ring-amber-200/60',
  };
  return <span className={`inline-flex rounded-full px-2.5 py-1 text-[11px] font-semibold ${map[status] || 'bg-gray-100 text-gray-700'}`}>{status.replace(/_/g, ' ')}</span>;
}

export default function ConfirmationPage() {
  return (
    <Suspense fallback={<div className="container-page py-20 text-center text-sm text-[#6B7C76]">Loading...</div>}>
      <ConfirmationContent />
    </Suspense>
  );
}
