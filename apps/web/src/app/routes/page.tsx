import Link from 'next/link';
import type { Metadata } from 'next';
import { ArrowRight, Clock, Route as RouteIcon, Mountain, MapPin } from 'lucide-react';
import { ROUTES, getRouteLabel, getFareRule } from '@/lib/data';
import { computeFare } from '@/lib/pricing';
import { formatKm, formatDuration, formatPaise } from '@/lib/utils';
import { Reveal, Stagger, StaggerItem } from '@/components/ui/Reveal';
import { DemandForm } from '@/components/home/DemandForm';

export const metadata: Metadata = {
  title: 'Taxi Routes & Fares — Himachal ↔ Chandigarh',
  description: 'Browse popular taxi routes from Chandigarh to Shimla, Manali, Dharamshala, Kasauli and more. Transparent one-way and round-trip fares with hill-certified drivers.',
};

export default function RoutesPage() {
  const routes = ROUTES.filter((r) => {
    const label = getRouteLabel(r);
    if (!label) return false;
    return true;
  });

  const fromChandigarh = routes.filter((r) => r.fromId.startsWith('chd') || r.fromId === 'mohali' || r.fromId === 'panchkula' || r.fromId === 'zirakpur');
  const toChandigarh = routes.filter((r) => r.toId.startsWith('chd') || r.toId === 'mohali' || r.toId === 'panchkula' || r.toId === 'zirakpur');

  return (
    <div className="bg-sand-50 pb-16">
      <div className="relative overflow-hidden border-b border-[#E6E2DA] bg-white">
        <div className="pointer-events-none absolute -top-16 right-0 h-72 w-72 rounded-full bg-brand-100/40 blur-3xl" />
        <div className="pointer-events-none absolute bottom-0 left-10 h-48 w-48 rounded-full bg-saffron-100/50 blur-3xl" />
        <div className="container-page relative py-10 sm:py-14">
          <Reveal>
            <span className="eyebrow"><span className="mr-1.5 inline-block h-1.5 w-1.5 rounded-full bg-saffron-400 align-middle" />Routes &amp; fares</span>
            <h1 className="mt-4 font-display text-3xl font-semibold tracking-tight text-ink-950 sm:text-5xl">
              Himachal ↔ Chandigarh <span className="text-brand-600">taxi routes</span>
            </h1>
            <p className="mt-4 max-w-2xl text-base leading-7 text-[#5A6A66]">
              Transparent, all-inclusive fares for the routes travellers use most. Pick a route to see full fare details and book in minutes.
            </p>
          </Reveal>
        </div>
      </div>

      <div className="container-page mt-10 space-y-12">
        <RouteGroup title="From Chandigarh / Tricity" subtitle="Popular outbound routes to Himachal Pradesh" routes={fromChandigarh} />
        <RouteGroup title="To Chandigarh / Tricity" subtitle="Return trips and airport/railway drops" routes={toChandigarh} />
        <DemandForm />
      </div>
    </div>
  );
}

function RouteGroup({ title, subtitle, routes }: { title: string; subtitle: string; routes: typeof ROUTES }) {
  return (
    <section>
      <Reveal>
        <div className="mb-6">
          <h2 className="font-display text-2xl font-semibold tracking-tight text-ink-950">{title}</h2>
          <p className="mt-1 text-sm text-[#6B7C76]">{subtitle}</p>
        </div>
      </Reveal>
      <Stagger className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
        {routes.map((route) => {
          const label = getRouteLabel(route);
          if (!label) return null;
          const { from, to } = label;
          const rule = getFareRule('SEDAN', 'ONE_WAY');
          const quote = rule ? computeFare({ bookingType: 'ONE_WAY', route, rule, pickupAt: new Date(Date.now() + 86400000).toISOString() }) : null;
          return (
            <StaggerItem key={route.id} className="h-full">
              <Link href={`/routes/${route.slug}`} className="card group flex h-full items-center justify-between gap-4 p-5 transition-all duration-300 hover:-translate-y-1 hover:shadow-lift hover:border-brand-200/80">
                <div className="min-w-0">
                  <div className="flex items-center gap-2 text-xs text-[#7A8783]">
                    <MapPin className="h-3.5 w-3.5 text-brand-500" />
                    <span className="truncate">{from.name}</span>
                  </div>
                  <h3 className="mt-1 font-display text-lg font-semibold text-ink-950">
                    {to.name}
                  </h3>
                  <div className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-[#6B7C76]">
                    <span className="inline-flex items-center gap-1"><RouteIcon className="h-3.5 w-3.5 text-brand-500" />{formatKm(route.distanceMeters)}</span>
                    <span className="inline-flex items-center gap-1"><Clock className="h-3.5 w-3.5 text-brand-500" />~{formatDuration(route.durationSeconds)}</span>
                    {route.isHillRoute && <span className="inline-flex items-center gap-1 text-brand-700"><Mountain className="h-3.5 w-3.5" />Hill route</span>}
                  </div>
                  <p className="mt-3 text-sm text-[#5A6A66]">
                    Sedan from <span className="font-semibold text-ink-900">{quote ? formatPaise(quote.totalPaise) : '—'}</span>
                    <span className="text-[#9AA7A3]"> · all-in</span>
                  </p>
                </div>
                <span className="flex h-10 w-10 flex-none items-center justify-center rounded-full bg-brand-50 text-brand-700 ring-1 ring-brand-100 transition-all duration-300 group-hover:bg-brand-600 group-hover:text-white group-hover:ring-brand-600 group-hover:shadow-soft">
                  <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-0.5" />
                </span>
              </Link>
            </StaggerItem>
          );
        })}
      </Stagger>
    </section>
  );
}
