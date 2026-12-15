'use client';

import { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { Calendar, MapPin, Car, ArrowRight, XCircle, Phone, MessageCircle, Lock, KeyRound, Copy } from 'lucide-react';
import { useAppStore } from '@/lib/store';
import { api } from '@/lib/api';
import { getCustomerSession, openAuthModal, subscribeCustomerSession } from '@/lib/customer-session';
import { toast } from '@/lib/toast';
import { getLocationById } from '@/lib/data';
import { useHydrated } from '@/lib/use-hydrated';
import { formatPaise, formatDateTime, cn } from '@/lib/utils';

export default function MyBookingsPage() {
  const hydrated = useHydrated();
  const bookings = useAppStore((s) => s.bookings);
  const cancelBooking = useAppStore((s) => s.cancelBooking);
  const [serverBookings, setServerBookings] = useState<any[]>([]);
  const [loggedIn, setLoggedIn] = useState(false);
  const [serverLoading, setServerLoading] = useState(false);
  const [serverError, setServerError] = useState(false);
  const loadVersion = useRef(0);
  const [cancellingId, setCancellingId] = useState<string | null>(null);

  const loadServerBookings = async () => {
    const token = getCustomerSession()?.token;
    const version = ++loadVersion.current;
    if (!token) {
      setLoggedIn(false);
      setServerBookings([]);
      setServerError(false);
      setServerLoading(false);
      return;
    }
    setLoggedIn(true);
    setServerLoading(true);
    setServerError(false);
    try {
      const r = await api.myBookings();
      if (version === loadVersion.current && getCustomerSession()?.token === token) {
        setServerBookings(Array.isArray(r?.data) ? r.data : []);
      }
    } catch {
      if (version === loadVersion.current && getCustomerSession()?.token === token) {
        setServerBookings([]);
        setServerError(true);
      }
    } finally {
      if (version === loadVersion.current) setServerLoading(false);
    }
  };
  useEffect(() => {
    void loadServerBookings();
    return subscribeCustomerSession(() => {
      setLoggedIn(!!getCustomerSession()?.token);
      void loadServerBookings();
    });
  }, []);

  const cancelServerBooking = async (b: any) => {
    if (!confirm('Cancel this booking?')) return;
    setCancellingId(b.id);
    try {
      await api.cancelMyBooking(b.id, 'Cancelled from My bookings');
      cancelBooking(b.id);
      toast('Booking cancelled.');
      void loadServerBookings();
    } catch (err: any) {
      toast(err?.message || 'Could not cancel this booking.', 'error');
    } finally {
      setCancellingId(null);
    }
  };

  return (
    <div className="bg-sand-50 py-10 sm:py-14 relative overflow-hidden">
      <div className="pointer-events-none absolute -top-16 right-0 h-72 w-72 rounded-full bg-brand-100/40 blur-3xl" />
      <div className="pointer-events-none absolute bottom-20 left-0 h-56 w-56 rounded-full bg-saffron-100/40 blur-3xl" />
      <div className="container-page relative">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <span className="eyebrow"><span className="mr-1.5 inline-block h-1.5 w-1.5 rounded-full bg-saffron-400 align-middle" />Your account</span>
            <h1 className="mt-4 font-display text-3xl font-semibold tracking-tight text-ink-950 sm:text-4xl">My <span className="text-brand-600">bookings</span></h1>
            <p className="mt-2 text-sm text-[#6B7C76]">Your trip details will appear here once you book a cab. Bookings made while logged in sync to your account and follow you across devices.</p>
          </div>
          <Link href="/search" className="btn-primary self-start">
            Book a new cab
            <ArrowRight className="h-4 w-4" />
          </Link>
        </div>

        {hydrated && loggedIn && serverBookings.length > 0 && (
          <div className="mt-10">
            <h2 className="font-display text-xl font-semibold text-ink-950">Your bookings <span className="text-sm font-normal text-[#7A8783]">(synced to your account)</span></h2>
            <div className="mt-4 space-y-4">
              {serverBookings.map((b: any) => {
                const from = getLocationById(b.fromId);
                const to = getLocationById(b.toId);
                const total = b.totalPaise ?? b.quote?.snapshot?.totalPaise ?? 0;
                const cancellable = ['PENDING_PAYMENT', 'CONFIRMED', 'DRAFT'].includes(b.status);
                return (
                  <div key={b.id} className="card card-3d p-5 sm:p-6">
                    <div className="flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
                      <div className="flex-1">
                        <div className="flex flex-wrap items-center gap-3">
                          <p className="font-mono text-sm font-semibold text-ink-900">{b.bookingNumber}</p>
                          <span className={cn(
                            'rounded-full px-2.5 py-1 text-[11px] font-semibold',
                            b.status === 'CONFIRMED' && 'bg-emerald-50 text-emerald-700 dark:bg-emerald-500/10',
                            b.status === 'PENDING_PAYMENT' && 'bg-amber-50 text-amber-700 dark:bg-amber-500/10',
                            String(b.status).startsWith('CANCELLED') && 'bg-red-50 text-red-600 dark:bg-red-500/10',
                            b.status === 'COMPLETED' && 'bg-brand-50 text-brand-700 dark:bg-brand-500/10',
                          )}>
                            {String(b.status || '').replace(/_/g, ' ')}
                          </span>
                          <span className="text-xs text-[#7A8783]">Booked {b.createdAt ? formatDateTime(b.createdAt) : ''}</span>
                        </div>
                        <h3 className="mt-3 font-display text-xl font-semibold text-ink-950">
                          {from?.name || b.fromId} <span className="text-saffron-500">→</span> {to?.name || b.toId}
                        </h3>
                        <div className="mt-3 flex flex-wrap gap-x-5 gap-y-2 text-sm text-[#5A6A66]">
                          <span className="inline-flex items-center gap-1.5"><Car className="h-4 w-4 text-[#7A8783]" />{b.vehicleCategorySlug || ''}</span>
                          {b.driver?.name && <span className="inline-flex items-center gap-1.5"><Phone className="h-4 w-4 text-[#7A8783]" />{b.driver.name}</span>}
                        </div>
                      </div>
                      <div className="flex flex-col items-start gap-3 border-t border-[#ECEAE5] pt-4 lg:items-end lg:border-0 lg:pt-0 dark:border-white/10">
                        <div className="lg:text-right">
                          <p className="text-xs text-[#7A8783]">Total fare</p>
                          <p className="text-xl font-semibold text-ink-950">{formatPaise(total)}</p>
                          <p className="text-xs text-[#6B7C76]">
                            {b.paymentCollectionType === 'PAY_DRIVER' ? 'Pay to driver' : b.paymentCollectionType === 'FULL' ? 'Full payment' : 'Advance + driver'}
                          </p>
                        </div>
                        <div className="flex flex-wrap gap-2">
                          <Link href={`/book/confirmation?id=${encodeURIComponent(b.id)}`} className="btn-secondary py-2 text-xs">
                            View details
                          </Link>
                          <button
                            type="button"
                            aria-label={`Copy booking number ${b.bookingNumber}`}
                            onClick={() => {
                              const done = () => toast('Booking number copied.');
                              if (navigator.clipboard?.writeText) {
                                navigator.clipboard.writeText(b.bookingNumber).then(done).catch(() => toast('Booking number: ' + b.bookingNumber, 'info'));
                              } else {
                                toast('Booking number: ' + b.bookingNumber, 'info');
                              }
                            }}
                            className="btn-secondary inline-flex items-center gap-1.5 py-2 text-xs"
                          >
                            <Copy className="h-3.5 w-3.5" aria-hidden /> Copy ID
                          </button>
                          {cancellable && (
                            <button
                              type="button"
                              disabled={cancellingId === b.id}
                              onClick={() => void cancelServerBooking(b)}
                              className="inline-flex items-center gap-1.5 rounded-xl border border-red-200 bg-white px-4 py-2 text-xs font-semibold text-red-700 transition hover:bg-red-50 disabled:opacity-60 dark:border-red-500/30 dark:bg-white/5 dark:hover:bg-red-500/10"
                            >
                              <XCircle className="h-3.5 w-3.5" />
                              {cancellingId === b.id ? 'Cancelling…' : 'Cancel'}
                            </button>
                          )}
                        </div>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {hydrated && !loggedIn ? (
          <div className="card card-3d mx-auto mt-10 max-w-xl p-8 text-center sm:p-10">
            <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-brand-50 text-brand-700 dark:bg-brand-500/10">
              <Lock className="h-7 w-7" aria-hidden />
            </div>
            <h2 className="mt-5 font-display text-2xl font-semibold text-ink-950">Login to see your bookings</h2>
            <p className="mx-auto mt-2 max-w-md text-sm leading-relaxed text-[#5A6A66]">
              Your trips are saved securely to your account — visible only to you, on any device.
              Login to view trip details, driver info, and cancel or rebook anytime.
            </p>
            <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
              <button type="button" onClick={openAuthModal} className="btn-primary inline-flex items-center gap-2">
                <KeyRound className="h-4 w-4" aria-hidden /> Login / Sign up
              </button>
              <Link href="/routes" className="btn-secondary">Browse routes</Link>
            </div>
            <p className="mt-4 text-xs leading-relaxed text-[#7A8783]">
              Only bookings created while signed in appear here. For a previous device-only booking, use its confirmation page or contact support.
            </p>
          </div>
        ) : !hydrated || (loggedIn && serverLoading) ? (
          <div className="mt-10 space-y-4" aria-busy="true" aria-label="Loading your bookings">
            {[0, 1, 2].map((i) => (
              <div key={i} className="card p-5 sm:p-6">
                <div className="flex items-center gap-3">
                  <div className="h-4 w-32 animate-pulse rounded bg-sand-200/80" />
                  <div className="h-5 w-20 animate-pulse rounded-full bg-brand-100/80" />
                </div>
                <div className="mt-4 h-4 w-2/3 animate-pulse rounded bg-sand-200/70" />
                <div className="mt-2 h-4 w-1/2 animate-pulse rounded bg-sand-200/70" />
              </div>
            ))}
          </div>
        ) : loggedIn && serverError ? (
          <div className="card mt-10 p-8 text-center">
            <h2 className="font-display text-xl font-semibold text-ink-950">Could not load your bookings</h2>
            <p className="mt-2 text-sm text-[#6B7C76]">Your booking details remain private. Check your connection and try again.</p>
            <button type="button" onClick={() => void loadServerBookings()} className="btn-secondary mt-5">Try again</button>
          </div>
        ) : loggedIn && serverBookings.length === 0 ? (
          <div className="card mt-10 p-10 text-center">
            <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-brand-50 text-brand-700">
              <Car className="h-6 w-6" />
            </div>
            <h2 className="mt-4 font-display text-2xl font-semibold text-ink-950">No bookings yet</h2>
            <p className="mt-2 text-sm text-[#6B7C76]">Your hill ride is a few clicks away.</p>
            <Link href="/search" className="btn-primary mt-6">Find a cab</Link>
          </div>
        ) : loggedIn ? null : (
          <div className="mt-10 space-y-4">
            {bookings.map((b) => (
              <div key={b.id} className="card p-5 sm:p-6">
                <div className="flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
                  <div className="flex-1">
                    <div className="flex flex-wrap items-center gap-3">
                      <p className="font-mono text-sm font-semibold text-ink-900">{b.bookingNumber}</p>
                      <span className={cn(
                        'rounded-full px-2.5 py-1 text-[11px] font-semibold',
                        b.status === 'CONFIRMED' && 'bg-emerald-50 text-emerald-700',
                        b.status === 'CANCELLED_BY_CUSTOMER' && 'bg-red-50 text-red-700',
                        b.status === 'COMPLETED' && 'bg-brand-50 text-brand-700'
                      )}>
                        {b.status.replace(/_/g, ' ')}
                      </span>
                      <span className="text-xs text-[#7A8783]">Booked {formatDateTime(b.createdAt)}</span>
                    </div>

                    <h2 className="mt-3 font-display text-xl font-semibold text-ink-950">
                      {b.from.name} <span className="text-saffron-500">→</span> {b.to.name}
                    </h2>

                    <div className="mt-3 flex flex-wrap gap-x-5 gap-y-2 text-sm text-[#5A6A66]">
                      <span className="inline-flex items-center gap-1.5"><Calendar className="h-4 w-4 text-[#7A8783]" />{formatDateTime(new Date(b.search.pickupAt).toISOString())}</span>
                      <span className="inline-flex items-center gap-1.5"><Car className="h-4 w-4 text-[#7A8783]" />{b.vehicleName}</span>
                      <span className="inline-flex items-center gap-1.5"><MapPin className="h-4 w-4 text-[#7A8783]" />{b.search.passengers} passenger{b.search.passengers > 1 ? 's' : ''}</span>
                    </div>
                  </div>

                  <div className="flex flex-col items-start gap-3 border-t border-[#ECEAE5] pt-4 lg:items-end lg:border-0 lg:pt-0">
                    <div className="lg:text-right">
                      <p className="text-xs text-[#7A8783]">Total fare</p>
                      <p className="text-xl font-semibold text-ink-950">{formatPaise(b.fare.totalPaise)}</p>
                      <p className="text-xs text-[#6B7C76]">
                        {b.paymentCollectionType === 'FULL' ? 'Full payment' : b.paymentCollectionType === 'PAY_DRIVER' ? 'Pay to driver' : `Advance ${formatPaise(b.fare.advancePaise)}`}
                      </p>
                    </div>
                    <div className="flex flex-wrap gap-2">
                      <Link href={`/book/confirmation?id=${encodeURIComponent(b.id)}`} className="btn-secondary py-2 text-xs">
                        View details
                      </Link>
                      {b.status === 'CONFIRMED' && (
                        <button
                          type="button"
                          onClick={() => {
                            if (confirm('Cancel this booking? (Demo: no real refund is processed.)')) cancelBooking(b.id);
                          }}
                          className="inline-flex items-center gap-1.5 rounded-xl border border-red-200 bg-white px-4 py-2 text-xs font-semibold text-red-700 hover:bg-red-50"
                        >
                          <XCircle className="h-3.5 w-3.5" />
                          Cancel
                        </button>
                      )}
                    </div>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}

        <div className="mt-10 card p-5 sm:p-6">
          <h2 className="text-sm font-semibold text-ink-900">Need help with a booking?</h2>
          <p className="mt-1 text-sm text-[#6B7C76]">Our team is available 24x7 for pickup issues, changes, and support.</p>
          <div className="mt-4 flex flex-wrap gap-3">
            <a href="tel:+919800000000" className="btn-secondary py-2.5"><Phone className="h-4 w-4" /> Call support</a>
            <a href="https://wa.me/919800000000" className="btn-secondary py-2.5"><MessageCircle className="h-4 w-4" /> WhatsApp</a>
          </div>
        </div>
      </div>
    </div>
  );
}
