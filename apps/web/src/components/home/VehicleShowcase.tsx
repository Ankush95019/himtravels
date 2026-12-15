'use client';

import Link from 'next/link';
import { Users, Briefcase, Wind, ArrowRight, Check } from 'lucide-react';
import { VEHICLE_CATEGORIES } from '@/lib/data';
import { formatPaise } from '@/lib/utils';
import { Reveal, Stagger, StaggerItem } from '@/components/ui/Reveal';
import { TiltCard } from '@/components/ui/TiltCard';

export function VehicleShowcase() {
  return (
    <section className="section-pad relative overflow-hidden bg-sand-50">
      <div className="pointer-events-none absolute -top-20 left-1/4 h-72 w-72 rounded-full bg-brand-100/40 blur-3xl" />
      <div className="pointer-events-none absolute bottom-0 right-0 h-64 w-64 rounded-full bg-saffron-100/40 blur-3xl" />
      <div className="container-page relative">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
          <Reveal>
            <div>
              <span className="eyebrow">
                <span className="mr-1.5 inline-block h-1.5 w-1.5 rounded-full bg-saffron-400 align-middle animate-pulse-soft" />
                Our fleet
              </span>
              <h2 className="mt-4 font-display text-3xl font-semibold tracking-tight text-ink-950 sm:text-4xl">
                The right car for <span className="text-brand-600">the road ahead</span>
              </h2>
              <p className="mt-3 max-w-2xl text-base leading-7 text-[#5A6A66]">
                From budget hatchbacks to group tempo travellers. Every car is commercially permitted, insured, and cleaned before your trip.
              </p>
            </div>
          </Reveal>
          <Reveal delay={0.1}>
            <Link href="/search" className="btn-secondary self-start sm:self-auto group">
              Check fares
              <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-0.5" />
            </Link>
          </Reveal>
        </div>

        <Stagger className="mt-10 grid gap-5 md:grid-cols-2 xl:grid-cols-5" delay={0.05}>
          {VEHICLE_CATEGORIES.map((v) => (
            <StaggerItem key={v.slug} className="h-full">
              <TiltCard className="h-full rounded-2xl">
              <div
                className="card group flex h-full flex-col overflow-hidden transition-all duration-300 hover:shadow-lift hover:border-brand-200/80"
                style={{ transformStyle: 'preserve-3d' }}
              >
                <div className="relative h-48 overflow-hidden bg-gradient-to-b from-[#F0F7F4] to-[#E6EEEA]">
                  <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_50%_120%,rgba(31,92,69,0.14),transparent_60%)]" />
                  <div className="absolute -right-6 -top-6 h-24 w-24 rounded-full bg-saffron-200/20 blur-2xl transition-opacity duration-300 group-hover:opacity-100 opacity-60" />
                  <div className="absolute top-3 left-3 z-10">
                    {v.tags[0] && (
                      <span className="rounded-full bg-white/95 px-2.5 py-1 text-[10px] font-semibold uppercase tracking-wide text-brand-700 shadow-sm ring-1 ring-black/5">
                        {v.tags[0]}
                      </span>
                    )}
                  </div>
                  <img
                    src={v.image}
                    alt={`${v.name} — photo`}
                    loading="lazy"
                    className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-[1.06]"
                  />
                </div>
                <div className="flex flex-1 flex-col p-5">
                  <h3 className="font-display text-lg font-semibold text-ink-950">{v.name}</h3>
                  <p className="mt-1 text-xs leading-5 text-[#6B7C76]">{v.description}</p>

                  <div className="mt-4 flex flex-wrap gap-3 text-xs text-[#5A6A66]">
                    <span className="inline-flex items-center gap-1.5"><Users className="h-3.5 w-3.5 text-brand-600" />{v.seats} seats</span>
                    <span className="inline-flex items-center gap-1.5"><Briefcase className="h-3.5 w-3.5 text-brand-600" />{v.bags} bags</span>
                    {v.ac && <span className="inline-flex items-center gap-1.5"><Wind className="h-3.5 w-3.5 text-brand-600" />AC</span>}
                  </div>

                  <div className="mt-4 space-y-1.5">
                    {v.idealFor.slice(0, 2).map((t) => (
                      <div key={t} className="flex items-center gap-2 text-[11px] text-[#6B7C76]">
                        <Check className="h-3 w-3 text-brand-600" />
                        {t}
                      </div>
                    ))}
                  </div>

                  <div className="mt-5 border-t border-[#ECEAE5] pt-4">
                    <p className="text-[11px] text-[#7A8783]">Starting from</p>
                    <div className="flex items-baseline gap-1">
                      <span className="text-lg font-semibold text-ink-950">{formatPaise(v.startingPerKmPaise)}</span>
                      <span className="text-xs text-[#7A8783]">/km</span>
                    </div>
                  </div>
                </div>
              </div>
              </TiltCard>
            </StaggerItem>
          ))}
        </Stagger>

        <p className="mt-6 text-center text-xs text-[#7A8783]">
          * Prices are indicative. Final fare depends on route, dates and inclusions — always shown before you pay.
        </p>
      </div>
    </section>
  );
}
