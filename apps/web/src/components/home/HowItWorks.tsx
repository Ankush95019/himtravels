'use client';

import { Search, CarFront, PhoneCall, MapPinned } from 'lucide-react';
import { Reveal, Stagger, StaggerItem } from '@/components/ui/Reveal';
import { TiltCard } from '@/components/ui/TiltCard';
import { motion } from 'framer-motion';

const steps = [
  {
    icon: Search,
    title: 'Search your route',
    description: 'Enter pickup, drop, date and passengers. See all-inclusive fares for every vehicle instantly.',
    num: '01',
  },
  {
    icon: CarFront,
    title: 'Choose your cab',
    description: 'Pick the right car, add stops or extras, and pay fully, partially, or to the driver.',
    num: '02',
  },
  {
    icon: PhoneCall,
    title: 'Get driver details',
    description: 'We confirm your booking and share driver & car details before pickup on WhatsApp/SMS.',
    num: '03',
  },
  {
    icon: MapPinned,
    title: 'Ride with confidence',
    description: 'Track your trip, share it with family, and pay the locked price. No surprises at the end.',
    num: '04',
  },
];

export function HowItWorks() {
  return (
    <section id="how-it-works" className="section-pad relative overflow-hidden bg-white">
      <div className="pointer-events-none absolute left-1/2 top-0 h-64 w-[40rem] -translate-x-1/2 rounded-full bg-brand-100/30 blur-3xl" />
      <div className="container-page relative">
        <Reveal>
          <div className="mx-auto max-w-2xl text-center">
            <span className="eyebrow">
              <span className="mr-1.5 inline-block h-1.5 w-1.5 rounded-full bg-saffron-400 align-middle animate-pulse-soft" />
              How it works
            </span>
            <h2 className="mt-4 font-display text-3xl font-semibold tracking-tight text-ink-950 sm:text-4xl">
              Book in minutes. <span className="text-brand-600">Travel in peace.</span>
            </h2>
            <p className="mt-3 text-base leading-7 text-[#5A6A66]">
              No calls back and forth. No haggling. Just a clear fare and a reliable ride.
            </p>
          </div>
        </Reveal>

        <div className="relative mt-12">
          <motion.div
            className="absolute top-12 left-[10%] hidden h-[3px] w-[80%] origin-left rounded-full bg-gradient-to-r from-brand-300 via-saffron-300 to-brand-300 lg:block"
            initial={{ scaleX: 0 }}
            whileInView={{ scaleX: 1 }}
            viewport={{ once: true, margin: '-80px' }}
            transition={{ duration: 1.3, ease: [0.22, 1, 0.36, 1] }}
            aria-hidden="true"
          >
            <span className="animate-travel-x absolute top-1/2 h-2.5 w-2.5 -translate-y-1/2 rounded-full bg-saffron-400 shadow-[0_0_14px_rgba(242,169,59,0.95)] ring-2 ring-white" />
          </motion.div>
          <Stagger className="grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
            {steps.map((step, i) => (
              <StaggerItem key={step.num} className="relative h-full">
                <TiltCard className="h-full rounded-2xl" maxTilt={5}>
                <div className="card group relative h-full p-6 transition-all duration-300 hover:shadow-lift hover:border-brand-200/80">
                  <div className="flex items-start justify-between gap-4">
                    <div className="relative">
                      <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-gradient-to-br from-brand-500 to-brand-700 text-white shadow-glow-brand transition-transform duration-300 group-hover:scale-110 group-hover:rotate-[-3deg]">
                        <step.icon className="h-5 w-5" />
                      </div>
                      <span className="absolute -right-1 -top-1 flex h-5 w-5 items-center justify-center rounded-full bg-saffron-400 text-[9px] font-bold text-white shadow-sm ring-2 ring-white">
                        {i + 1}
                      </span>
                    </div>
                    <span className="font-display text-3xl font-semibold text-brand-100 transition-colors group-hover:text-brand-200">{step.num}</span>
                  </div>
                  <h3 className="mt-5 text-lg font-semibold text-ink-950">{step.title}</h3>
                  <p className="mt-2 text-sm leading-6 text-[#5F716B]">{step.description}</p>
                </div>
                </TiltCard>
              </StaggerItem>
            ))}
          </Stagger>
        </div>
      </div>
    </section>
  );
}
