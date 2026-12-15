'use client';

import Link from 'next/link';
import { Calendar, MapPin, Car, ArrowRight, XCircle, Phone, MessageCircle } from 'lucide-react';
import { useAppStore } from '@/lib/store';
import { useHydrated } from '@/lib/use-hydrated';
import { formatPaise, formatDateTime, cn } from '@/lib/utils';

export default function MyBookingsPage() {
  const hydrated = useHydrated();
  const bookings = useAppStore((s) => s.bookings);
  const cancelBooking = useAppStore((s) => s.cancelBooking);

  return (
    <div className="bg-sand-50 py-10 sm:py-14 relative overflow-hidden">
      <div className="pointer-events-none absolute -top-16 right-0 h-72 w-72 rounded-full bg-brand-100/40 blur-3xl" />
      <div className="pointer-events-none absolute bottom-20 left-0 h-56 w-56 rounded-full bg-saffron-100/40 blur-3xl" />
      <div className="container-page relative">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <span className="eyebrow"><span className="mr-1.5 inline-block h-1.5 w-1.5 rounded-full bg-saffron-400 align-middle" />Your account</span>
            <h1 className="mt-4 font-display text-3xl font-semibold tracking-tight text-ink-950 sm:text-4xl">My <span className="text-brand-600">bookings</span></h1>
            <p className="mt-2 text-sm text-[#6B7C76]">Demo bookings are saved in this browser. In production, bookings sync to your account via OTP login.</p>
          </div>
          <Link href="/search" className="btn-primary self-start">
            Book a new cab
            <ArrowRight className="h-4 w-4" />
          </Link>
        </div>

        {!hydrated ? (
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
        ) : bookings.length === 0 ? (
          <div className="card mt-10 p-10 text-center">
            <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-brand-50 text-brand-700">
              <Car className="h-6 w-6" />
            </div>
            <h2 className="mt-4 font-display text-2xl font-semibold text-ink-950">No bookings yet</h2>
            <p className="mt-2 text-sm text-[#6B7C76]">Your hill ride is a few clicks away.</p>
            <Link href="/search" className="btn-primary mt-6">Find a cab</Link>
          </div>
        ) : (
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
