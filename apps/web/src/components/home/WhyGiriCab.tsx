'use client';

import {
  BadgeIndianRupee,
  Mountain,
  ShieldCheck,
  CloudSun,
  Car,
  UserCheck,
  HeartPulse,
  Snowflake,
  MapPinned,
  Wallet,
} from 'lucide-react';
import { Reveal, Stagger, StaggerItem } from '@/components/ui/Reveal';
import { TiltCard } from '@/components/ui/TiltCard';

const features = [
  {
    icon: BadgeIndianRupee,
    title: 'All-inclusive price lock',
    description: 'Tolls, state tax, driver allowance and night charges are shown before you pay. The price you book is the price you pay.',
    tone: 'bg-gradient-to-br from-saffron-100 to-saffron-200/70 text-saffron-700 border-saffron-200 shadow-sm',
  },
  {
    icon: Mountain,
    title: 'Hill-certified drivers',
    description: 'Drivers verified for mountain experience — smooth driving, curve discipline, and snow-ready when the season demands it.',
    tone: 'bg-gradient-to-br from-brand-100 to-brand-200/60 text-brand-700 border-brand-200 shadow-sm',
  },
  {
    icon: ShieldCheck,
    title: 'Backup driver guarantee',
    description: 'If a driver cancels, we auto-reassign. No last-minute scrambling. Your trip is our responsibility.',
    tone: 'bg-gradient-to-br from-emerald-100 to-emerald-200/60 text-emerald-700 border-emerald-200 shadow-sm',
  },
  {
    icon: Wallet,
    title: 'Fair one-way pricing',
    description: 'Pay for the trip you take, not a forced round trip. We match return legs to keep one-way fares honest.',
    tone: 'bg-gradient-to-br from-amber-100 to-amber-200/60 text-amber-700 border-amber-200 shadow-sm',
  },
  {
    icon: CloudSun,
    title: 'Live road & weather alerts',
    description: 'Kiratpur–Manali, Shimla highway, Atal Tunnel — we track conditions and alert you before you get stuck.',
    tone: 'bg-gradient-to-br from-sky-100 to-sky-200/60 text-sky-700 border-sky-200 shadow-sm',
  },
  {
    icon: Car,
    title: 'The car you booked',
    description: 'Real photos, model year, boot space and a pre-trip checklist. No "or similar" surprises at pickup.',
    tone: 'bg-gradient-to-br from-stone-100 to-stone-200/70 text-stone-700 border-stone-200 shadow-sm',
  },
];

const extras = [
  { icon: HeartPulse, label: 'Care Ride for hospital visits' },
  { icon: Snowflake, label: 'Snow-ready 4x4 filter' },
  { icon: MapPinned, label: 'Plan stops on the way' },
  { icon: UserCheck, label: "Women's safety features" },
];

export function WhyGiriCab() {
  return (
    <section id="why-giricab" className="section-pad relative overflow-hidden bg-white">
      <div className="pointer-events-none absolute top-0 right-0 h-80 w-80 rounded-full bg-brand-100/40 blur-3xl" />
      <div className="container-page relative">
        <div className="grid gap-10 lg:grid-cols-12 lg:gap-12">
          <div className="lg:col-span-4">
            <Reveal>
              <span className="eyebrow">
                <span className="mr-1.5 inline-block h-1.5 w-1.5 rounded-full bg-saffron-400 align-middle animate-pulse-soft" />
                Why GiriCab
              </span>
              <h2 className="mt-4 font-display text-3xl font-semibold tracking-tight text-ink-950 sm:text-4xl">
                Built for the hills, <span className="text-brand-600">not just the highway</span>
              </h2>
              <p className="mt-4 text-base leading-7 text-[#5A6A66]">
                Mountain travel has its own rules. We built GiriCab around the real problems travellers face on Himachal roads — from surprise charges to snow closures.
              </p>
            </Reveal>

            <Reveal delay={0.1}>
              <div className="mt-8 rounded-2xl border border-brand-100 bg-gradient-to-br from-brand-50/80 to-saffron-50/40 p-5 shadow-soft">
                <p className="text-sm font-semibold text-brand-800">The simple promise</p>
                <p className="mt-2 text-sm leading-6 text-[#52625D]">
                  A fair price, a safe driver, a clean car, and someone to call when the road doesn’t go to plan.
                </p>
                <div className="mt-4 flex flex-wrap gap-2">
                  {extras.map((e) => (
                    <span key={e.label} className="inline-flex items-center gap-1.5 rounded-full bg-white/90 px-3 py-1.5 text-[11px] font-medium text-[#4D5F59] shadow-sm ring-1 ring-black/5 transition-all duration-300 hover:-translate-y-0.5 hover:shadow-soft hover:text-brand-700">
                      <e.icon className="h-3 w-3 text-brand-600" />
                      {e.label}
                    </span>
                  ))}
                </div>
              </div>
            </Reveal>
          </div>

          <div className="lg:col-span-8">
            <Stagger className="grid gap-4 sm:grid-cols-2">
              {features.map((f) => (
                <StaggerItem key={f.title} className="h-full">
                  <TiltCard className="h-full rounded-2xl" maxTilt={5}>
                  <div className="group h-full rounded-2xl border border-[#E8E5DE] bg-sand-50/50 p-5 transition-all duration-300 hover:border-brand-200 hover:bg-white hover:shadow-glow-brand">
                    <div className={`inline-flex h-11 w-11 items-center justify-center rounded-xl border ${f.tone} transition-transform duration-300 group-hover:scale-110 group-hover:rotate-[-3deg]`}>
                      <f.icon className="h-5 w-5" />
                    </div>
                    <h3 className="mt-4 text-base font-semibold text-ink-950">{f.title}</h3>
                    <p className="mt-2 text-sm leading-6 text-[#5F716B]">{f.description}</p>
                  </div>
                  </TiltCard>
                </StaggerItem>
              ))}
            </Stagger>
          </div>
        </div>
      </div>
    </section>
  );
}
