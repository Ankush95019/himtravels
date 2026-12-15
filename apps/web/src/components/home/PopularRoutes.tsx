'use client';

import Link from 'next/link';
import { ArrowRight, Clock, Route as RouteIcon, Mountain, Sparkles } from 'lucide-react';
import { getPopularRoutes, getRouteLabel } from '@/lib/data';
import { formatKm, formatDuration, formatPaise } from '@/lib/utils';
import { computeFare } from '@/lib/pricing';
import { getFareRule } from '@/lib/data';
import { Reveal, Stagger, StaggerItem } from '@/components/ui/Reveal';
import { RouteArtwork } from '@/components/home/RouteArtwork';
import { TiltCard } from '@/components/ui/TiltCard';

export function PopularRoutes() {
  const routes = getPopularRoutes().slice(0, 6);

  return (
    <section className="section-pad relative overflow-hidden bg-sand-50">
      {/* ambient blobs */}
      <div className="pointer-events-none absolute -top-24 -right-24 h-72 w-72 rounded-full bg-brand-200/30 blur-3xl" />
      <div className="pointer-events-none absolute bottom-0 left-[-6rem] h-64 w-64 rounded-full bg-saffron-100/50 blur-3xl" />

      <div className="container-page relative">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
          <Reveal>
            <div>
              <span className="eyebrow">
                <span className="mr-1.5 inline-block h-1.5 w-1.5 rounded-full bg-saffron-400 align-middle animate-pulse-soft" />
                Popular routes
              </span>
              <h2 className="mt-4 font-display text-3xl font-semibold tracking-tight text-ink-950 sm:text-4xl">
                Rides the hills <span className="text-brand-600">know well</span>
              </h2>
              <p className="mt-3 max-w-2xl text-base leading-7 text-[#5A6A66]">
                Fixed routes, honest fares, drivers who actually know the mountain roads. Pick a route and see your price in seconds.
              </p>
            </div>
          </Reveal>
          <Reveal delay={0.1}>
            <Link href="/routes" className="btn-secondary self-start sm:self-auto group">
              All routes
              <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-0.5" />
            </Link>
          </Reveal>
        </div>

        <Stagger className="mt-10 grid gap-5 sm:grid-cols-2 xl:grid-cols-3" delay={0.05}>
          {routes.map((route) => {
            const label = getRouteLabel(route);
            if (!label) return null;
            const { from, to } = label;
            const rule = getFareRule('SEDAN', 'ONE_WAY');
            const quote = rule
              ? computeFare({
                  bookingType: 'ONE_WAY',
                  route,
                  rule,
                  pickupAt: new Date(Date.now() + 86400000).toISOString(),
                })
              : null;

            return (
              <StaggerItem key={route.id} className="h-full">
                <TiltCard className="h-full rounded-[inherit]" maxTilt={5}>
                <Link
                  href={`/routes/${route.slug}`}
                  className="group card flex h-full flex-col overflow-hidden transition-all duration-300 hover:shadow-glow-brand hover:border-brand-300/80"
                >
                  <div className="relative h-40 overflow-hidden bg-gradient-to-br from-brand-100 via-[#E8F1EC] to-saffron-50">
                    <RouteArtwork from={from.name} to={to.name} />
                    <div className="pointer-events-none absolute inset-0 z-10 -translate-x-[160%] skew-x-[-18deg] bg-gradient-to-r from-transparent via-white/35 to-transparent transition-transform duration-700 ease-out group-hover:translate-x-[160%]" aria-hidden="true" />
                    <div className="absolute inset-0 bg-gradient-to-t from-black/[0.06] to-transparent opacity-0 transition-opacity duration-300 group-hover:opacity-100" />
                    {route.isHillRoute && (
                      <div className="absolute top-3 left-3 inline-flex items-center gap-1.5 rounded-full bg-white/95 px-2.5 py-1 text-[11px] font-semibold text-brand-700 shadow-sm backdrop-blur ring-1 ring-black/5">
                        <Mountain className="h-3 w-3" />
                        Hill route
                      </div>
                    )}
                    <div className="absolute top-3 right-3 inline-flex items-center gap-1 rounded-full bg-brand-700/90 px-2.5 py-1 text-[10px] font-semibold text-white opacity-0 shadow-sm transition-all duration-300 group-hover:opacity-100 translate-y-1 group-hover:translate-y-0">
                      <Sparkles className="h-3 w-3" /> View fares
                    </div>
                  </div>
                  <div className="flex flex-1 flex-col p-5">
                    <div className="flex items-start justify-between gap-3">
                      <div>
                        <p className="text-xs font-medium uppercase tracking-wide text-[#7A8783]">{from.name}</p>
                        <h3 className="mt-1 font-display text-xl font-semibold text-ink-950">
                          to {to.name}
                        </h3>
                      </div>
                      <span className="mt-1 flex h-9 w-9 flex-none items-center justify-center rounded-full bg-brand-50 text-brand-700 ring-1 ring-brand-100 transition-all duration-300 group-hover:bg-brand-600 group-hover:text-white group-hover:ring-brand-600 group-hover:shadow-soft group-hover:-rotate-45">
                        <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-0.5" />
                      </span>
                    </div>

                    <div className="mt-4 flex flex-wrap items-center gap-x-4 gap-y-2 text-xs text-[#6B7C76]">
                      <span className="inline-flex items-center gap-1.5">
                        <RouteIcon className="h-3.5 w-3.5 text-brand-500" />
                        {formatKm(route.distanceMeters)}
                      </span>
                      <span className="inline-flex items-center gap-1.5">
                        <Clock className="h-3.5 w-3.5 text-brand-500" />
                        ~{formatDuration(route.durationSeconds)}
                      </span>
                    </div>

                    <div className="mt-5 flex items-end justify-between border-t border-[#ECEAE5] pt-4">
                      <div>
                        <p className="text-xs text-[#7A8783]">One-way sedan from</p>
                        <p className="fare-underline mt-0.5 w-fit text-lg font-semibold text-ink-950">
                          {quote ? formatPaise(quote.totalPaise) : '—'}
                          <span className="ml-1 text-xs font-normal text-[#7A8783]">all-in</span>
                        </p>
                      </div>
                      <span className="rounded-full bg-saffron-50 px-2.5 py-1 text-[10px] font-semibold text-saffron-700 ring-1 ring-saffron-100">
                        Fixed fare
                      </span>
                    </div>
                  </div>
                </Link>
                </TiltCard>
              </StaggerItem>
            );
          })}
        </Stagger>
      </div>
    </section>
  );
}
