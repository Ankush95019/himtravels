'use client';

import { Suspense, useEffect, useMemo, useState } from 'react';
import { useSearchParams, useRouter } from 'next/navigation';
import Link from 'next/link';
import {
  ArrowLeft, ArrowRight, MapPin, Calendar, Users, Clock, Route as RouteIcon,
  CheckCircle2, Info, ChevronDown, ChevronUp, Shield, Sparkles
} from 'lucide-react';
import { LOCATIONS, VEHICLE_CATEGORIES, findRoute, getFareRule, getLocationById, type BookingType } from '@/lib/data';
import { computeFare, type FareQuote } from '@/lib/pricing';
import { formatPaise, formatKm, formatDuration, formatDateTime, cn } from '@/lib/utils';
import { useAppStore } from '@/lib/store';
import { Reveal, Stagger, StaggerItem } from '@/components/ui/Reveal';

function SearchContent() {
  const params = useSearchParams();
  const router = useRouter();
  const { search, setSearch, setSelectedVehicle } = useAppStore();
  const [expanded, setExpanded] = useState<string | null>(null);

  // Hydrate store from URL params
  useEffect(() => {
    const from = params.get('from');
    const to = params.get('to');
    const type = params.get('type') as BookingType | null;
    const pickup = params.get('pickup');
    const ret = params.get('return');
    const pax = params.get('pax');
    const bags = params.get('bags');
    const patch: any = {};
    if (from) patch.fromId = from;
    if (to) patch.toId = to;
    if (type) patch.bookingType = type;
    if (pickup) patch.pickupAt = pickup;
    if (ret) patch.returnAt = ret;
    if (pax) patch.passengers = Number(pax);
    if (bags) patch.luggage = Number(bags);
    if (Object.keys(patch).length > 0) setSearch(patch);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [params]);

  const fromLoc = getLocationById(search.fromId);
  const toLoc = getLocationById(search.toId);
  const route = useMemo(() => findRoute(search.fromId, search.toId), [search.fromId, search.toId]);

  const quotes = useMemo(() => {
    if (!route || !search.pickupAt) return [];
    return VEHICLE_CATEGORIES.map((cat) => {
      const rule = getFareRule(cat.slug, search.bookingType);
      if (!rule) return null;
      const quote = computeFare({
        bookingType: search.bookingType,
        route,
        rule,
        pickupAt: new Date(search.pickupAt).toISOString(),
        returnAt: search.returnAt ? new Date(search.returnAt).toISOString() : null,
        paymentCollectionType: 'PARTIAL_ADVANCE',
      });
      return { cat, quote };
    }).filter(Boolean) as { cat: typeof VEHICLE_CATEGORIES[number]; quote: FareQuote }[];
  }, [route, search.pickupAt, search.returnAt, search.bookingType]);

  const handleSelect = (catSlug: string, quote: FareQuote) => {
    setSelectedVehicle(catSlug, quote);
    router.push('/book');
  };

  return (
    <div className="bg-sand-50 pb-16">
      {/* Summary bar */}
      <div className="relative overflow-hidden border-b border-[#E6E2DA] bg-white">
        <div className="pointer-events-none absolute -top-16 right-0 h-56 w-56 rounded-full bg-brand-100/40 blur-3xl" />
        <div className="pointer-events-none absolute bottom-0 left-10 h-32 w-32 rounded-full bg-saffron-100/50 blur-3xl" />
        <div className="container-page relative py-5">
          <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
            <div className="flex items-start gap-3">
              <Link href="/" className="mt-1 inline-flex h-9 w-9 flex-none items-center justify-center rounded-lg border border-[#D8D3C9] bg-white text-[#5A6A66] hover:bg-brand-50 hover:text-brand-700">
                <ArrowLeft className="h-4 w-4" />
              </Link>
              <div>
                <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
                  <h1 className="font-display text-2xl font-semibold tracking-tight text-ink-950 sm:text-3xl">
                    {fromLoc?.name || 'Pickup'}
                  </h1>
                  <ArrowRight className="h-5 w-5 text-saffron-500" />
                  <h1 className="font-display text-2xl font-semibold tracking-tight text-ink-950 sm:text-3xl">
                    {toLoc?.name || 'Drop'}
                  </h1>
                </div>
                <div className="mt-2 flex flex-wrap items-center gap-x-4 gap-y-1 text-sm text-[#6B7C76]">
                  <span className="inline-flex items-center gap-1.5"><Calendar className="h-3.5 w-3.5" />{search.pickupAt ? formatDateTime(new Date(search.pickupAt).toISOString()) : 'Select date'}</span>
                  {search.bookingType === 'ROUND_TRIP' && search.returnAt && (
                    <span className="inline-flex items-center gap-1.5"><Clock className="h-3.5 w-3.5" />Return: {formatDateTime(new Date(search.returnAt).toISOString())}</span>
                  )}
                  <span className="inline-flex items-center gap-1.5"><Users className="h-3.5 w-3.5" />{search.passengers} passenger{search.passengers > 1 ? 's' : ''}</span>
                  <span className="rounded-full bg-brand-50 px-2.5 py-0.5 text-xs font-medium text-brand-700">
                    {search.bookingType.replace(/_/g, ' ').toLowerCase().replace(/\b\w/g, (c) => c.toUpperCase())}
                  </span>
                </div>
              </div>
            </div>
            <Link href="/" className="btn-secondary self-start">
              Modify search
            </Link>
          </div>
        </div>
      </div>

      <div className="container-page mt-8">
        {!route ? (
          <div className="card mx-auto max-w-2xl p-8 text-center">
            <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-saffron-50 text-saffron-600">
              <MapPin className="h-6 w-6" />
            </div>
            <h2 className="mt-4 font-display text-2xl font-semibold text-ink-950">This route isn't priced online yet</h2>
            <p className="mx-auto mt-3 max-w-md text-sm leading-6 text-[#5F716B]">
              We may still be able to serve <span className="font-medium text-ink-900">{fromLoc?.name}</span> → <span className="font-medium text-ink-900">{toLoc?.name}</span>. Share your trip details and we'll send a quick quote on WhatsApp.
            </p>
            <div className="mt-6 flex flex-col items-center justify-center gap-3 sm:flex-row">
              <a
                href={`https://wa.me/919800000000?text=${encodeURIComponent(`Hi GiriCab, I need a cab from ${fromLoc?.name || ''} to ${toLoc?.name || ''} on ${search.pickupAt || ''} for ${search.passengers} passengers.`)}`}
                className="btn-primary"
              >
                Get quote on WhatsApp
              </a>
              <Link href="/routes" className="btn-secondary">Browse available routes</Link>
            </div>
            <p className="mt-5 text-xs text-[#7A8783]">Tip: for this demo, try Chandigarh → Shimla, Manali, Dharamshala, or Kasauli.</p>
          </div>
        ) : (
          <div className="grid gap-8 lg:grid-cols-12">
            <div className="lg:col-span-8">
              <div className="mb-4 flex items-center justify-between gap-4">
                <div>
                  <h2 className="text-lg font-semibold text-ink-950">Choose your cab</h2>
                  <p className="mt-1 text-sm text-[#6B7C76]">All fares are all-inclusive. Select a car to continue.</p>
                </div>
                <div className="hidden items-center gap-2 rounded-full bg-brand-50 px-3 py-1.5 text-xs font-medium text-brand-700 sm:inline-flex">
                  <Shield className="h-3.5 w-3.5" />
                  Price lock guarantee
                </div>
              </div>

              <Stagger className="space-y-4">
                {quotes.map(({ cat, quote }) => {
                  const isOpen = expanded === cat.slug;
                  return (
                    <StaggerItem key={cat.slug}><div className="card overflow-hidden transition-all duration-300 hover:shadow-lift hover:-translate-y-0.5 hover:border-brand-200/70">
                      <div className="flex flex-col gap-4 p-5 sm:flex-row sm:items-center sm:justify-between">
                        <div className="flex items-start gap-4">
                          <div className="flex h-16 w-24 flex-none items-center justify-center rounded-xl bg-[#F3F7F5]">
                            <CarIcon slug={cat.slug} />
                          </div>
                          <div>
                            <div className="flex flex-wrap items-center gap-2">
                              <h3 className="text-lg font-semibold text-ink-950">{cat.name}</h3>
                              {cat.tags[0] && (
                                <span className={cn(
                                  'rounded-full px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wide',
                                  cat.tags[0] === 'Most popular' ? 'bg-saffron-100 text-saffron-700' : 'bg-brand-50 text-brand-700'
                                )}>
                                  {cat.tags[0]}
                                </span>
                              )}
                            </div>
                            <p className="mt-1 text-sm text-[#6B7C76]">{cat.description}</p>
                            <div className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-xs text-[#6B7C76]">
                              <span>{cat.seats} seats</span>
                              <span>{cat.bags} bags</span>
                              <span>AC</span>
                              {route.isHillRoute && <span className="text-brand-700">Hill-ready</span>}
                            </div>
                          </div>
                        </div>

                        <div className="flex items-end justify-between gap-4 border-t border-[#ECEAE5] pt-4 sm:flex-col sm:items-end sm:border-0 sm:pt-0">
                          <div className="sm:text-right">
                            <p className="text-2xl font-semibold tracking-tight text-ink-950">{formatPaise(quote.totalPaise)}</p>
                            <p className="mt-0.5 text-xs text-[#7A8783]">incl. GST & charges</p>
                          </div>
                          <button
                            type="button"
                            onClick={() => handleSelect(cat.slug, quote)}
                            className="btn-primary"
                          >
                            Select
                            <ArrowRight className="h-4 w-4" />
                          </button>
                        </div>
                      </div>

                      <div className="border-t border-[#ECEAE5] bg-[#FAFAF7] px-5 py-3">
                        <button
                          type="button"
                          onClick={() => setExpanded(isOpen ? null : cat.slug)}
                          className="flex w-full items-center justify-between gap-2 text-left text-xs font-medium text-[#5A6A66] hover:text-brand-700"
                        >
                          <span className="flex items-center gap-2">
                            <Info className="h-3.5 w-3.5" />
                            Fare breakdown & inclusions
                          </span>
                          {isOpen ? <ChevronUp className="h-4 w-4" /> : <ChevronDown className="h-4 w-4" />}
                        </button>
                        {isOpen && (
                          <div className="mt-4 grid gap-6 pb-2 sm:grid-cols-2">
                            <div>
                              <p className="text-xs font-semibold uppercase tracking-wide text-[#6B7C76]">Fare breakdown</p>
                              <div className="mt-3 space-y-2">
                                {quote.lines.map((line) => (
                                  <div key={line.code} className="flex items-center justify-between gap-4 text-sm">
                                    <span className={line.amountPaise < 0 ? 'text-emerald-700' : 'text-[#5A6A66]'}>{line.label}</span>
                                    <span className={cn('font-medium', line.amountPaise < 0 ? 'text-emerald-700' : 'text-ink-900')}>
                                      {line.amountPaise < 0 ? '− ' : ''}{formatPaise(Math.abs(line.amountPaise))}
                                    </span>
                                  </div>
                                ))}
                                <div className="flex items-center justify-between gap-4 border-t border-[#E3E0D9] pt-2 text-sm font-semibold">
                                  <span className="text-ink-900">Total</span>
                                  <span className="text-ink-900">{formatPaise(quote.totalPaise)}</span>
                                </div>
                              </div>
                            </div>
                            <div>
                              <p className="text-xs font-semibold uppercase tracking-wide text-[#6B7C76]">Includes</p>
                              <ul className="mt-3 space-y-2">
                                {quote.inclusions.map((inc) => (
                                  <li key={inc} className="flex items-start gap-2 text-sm text-[#5A6A66]">
                                    <CheckCircle2 className="mt-0.5 h-4 w-4 flex-none text-brand-600" />
                                    {inc}
                                  </li>
                                ))}
                              </ul>
                              <p className="mt-4 text-xs font-semibold uppercase tracking-wide text-[#6B7C76]">Not included</p>
                              <ul className="mt-2 space-y-1.5">
                                {quote.exclusions.slice(0, 3).map((ex) => (
                                  <li key={ex} className="text-xs text-[#7A8783]">• {ex}</li>
                                ))}
                              </ul>
                            </div>
                          </div>
                        )}
                      </div>
                    </div></StaggerItem>
                  );
                })}
              </Stagger>
            </div>

            {/* Sidebar */}
            <div className="lg:col-span-4">
              <Reveal delay={0.1}><div className="sticky top-24 space-y-4">
                <div className="card p-5">
                  <h3 className="text-sm font-semibold text-ink-900">Trip summary</h3>
                  <div className="mt-4 space-y-4">
                    <div className="flex gap-3">
                      <div className="flex flex-col items-center">
                        <span className="mt-1 h-2.5 w-2.5 rounded-full bg-brand-600" />
                        <span className="my-1 w-px flex-1 bg-[#D5DDD9]" />
                        <span className="mb-1 h-2.5 w-2.5 rounded-full bg-saffron-400" />
                      </div>
                      <div className="flex-1 space-y-4">
                        <div>
                          <p className="text-[11px] font-semibold uppercase tracking-wide text-[#7A8783]">Pickup</p>
                          <p className="text-sm font-medium text-ink-900">{fromLoc?.name}</p>
                        </div>
                        <div>
                          <p className="text-[11px] font-semibold uppercase tracking-wide text-[#7A8783]">Drop</p>
                          <p className="text-sm font-medium text-ink-900">{toLoc?.name}</p>
                        </div>
                      </div>
                    </div>
                    <div className="grid grid-cols-2 gap-3 border-t border-[#ECEAE5] pt-4 text-sm">
                      <div>
                        <p className="text-[11px] uppercase tracking-wide text-[#7A8783]">Distance</p>
                        <p className="mt-0.5 font-medium text-ink-900">{formatKm(route.distanceMeters)}</p>
                      </div>
                      <div>
                        <p className="text-[11px] uppercase tracking-wide text-[#7A8783]">Est. time</p>
                        <p className="mt-0.5 font-medium text-ink-900">~{formatDuration(route.durationSeconds)}</p>
                      </div>
                    </div>
                    {route.isHillRoute && (
                      <div className="rounded-xl bg-brand-50 p-3 text-xs leading-5 text-brand-800">
                        <span className="font-semibold">Hill route:</span> includes mountain driving. Your fare already includes a hill terrain charge where applicable.
                      </div>
                    )}
                  </div>
                </div>

                <div className="card p-5">
                  <h3 className="text-sm font-semibold text-ink-900">Why book with GiriCab</h3>
                  <ul className="mt-4 space-y-3">
                    {[
                      'No hidden charges — price is locked',
                      'Free cancellation up to 24 hours',
                      'Verified, hill-experienced drivers',
                      '24x7 phone & WhatsApp support',
                    ].map((t) => (
                      <li key={t} className="flex items-start gap-2.5 text-sm text-[#5A6A66]">
                        <CheckCircle2 className="mt-0.5 h-4 w-4 flex-none text-brand-600" />
                        {t}
                      </li>
                    ))}
                  </ul>
                </div>

                <div className="rounded-2xl border border-saffron-200 bg-saffron-50 p-4">
                  <div className="flex items-start gap-3">
                    <Sparkles className="mt-0.5 h-4 w-4 flex-none text-saffron-600" />
                    <div>
                      <p className="text-sm font-semibold text-[#7A4D12]">Have a coupon?</p>
                      <p className="mt-1 text-xs leading-5 text-[#7A5A2A]">Apply it at checkout. Try <span className="font-mono font-semibold">GIRIFIRST</span> for a demo discount.</p>
                    </div>
                  </div>
                </div>
              </div></Reveal>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

function CarIcon({ slug }: { slug: string }) {
  const map: Record<string, string> = { HATCHBACK: '🚗', SEDAN: '🚘', SUV_ERtIGA: '🚙', SUV_INNOVA_CRYSTA: '🚐', TEMPO_TRAVELLER_12: '🚌' };
  return <span className="text-4xl" role="img" aria-label={slug}>{map[slug] || '🚗'}</span>;
}

export default function SearchPage() {
  return (
    <Suspense fallback={<div className="container-page py-20 text-center text-sm text-[#6B7C76]">Loading fares...</div>}>
      <SearchContent />
    </Suspense>
  );
}
