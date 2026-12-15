'use client';

import { Star, Quote } from 'lucide-react';
import { Reveal, Stagger, StaggerItem } from '@/components/ui/Reveal';
import { TiltCard } from '@/components/ui/TiltCard';
import { motion } from 'framer-motion';

const testimonials = [
  {
    name: 'Ankit S.',
    route: 'Chandigarh → Manali',
    text: 'The fare shown on the website was exactly what I paid. No "extra for hills" drama at the end. Driver knew the Kiratpur stretch well and drove calmly.',
    rating: 5,
    tag: 'One-way trip',
  },
  {
    name: 'Priya M.',
    route: 'Chandigarh Airport → Shimla',
    text: 'Our flight landed late but the driver was tracking it. He was waiting when we came out. Super smooth pickup with parents and luggage.',
    rating: 5,
    tag: 'Airport transfer',
  },
  {
    name: 'Rohit K.',
    route: 'Chandigarh → Dharamshala (round trip)',
    text: 'Booked an Ertiga for a family trip. Clean car, polite driver, and the WhatsApp updates were helpful. Will use again for Manali.',
    rating: 5,
    tag: 'Family trip',
  },
];

export function Testimonials() {
  return (
    <section className="section-pad relative overflow-hidden bg-sand-50">
      <div className="pointer-events-none absolute -bottom-24 right-0 h-72 w-72 rounded-full bg-saffron-100/50 blur-3xl" />
      <div className="container-page relative">
        <Reveal>
          <div className="mx-auto max-w-2xl text-center">
            <span className="eyebrow">
              <span className="mr-1.5 inline-block h-1.5 w-1.5 rounded-full bg-saffron-400 align-middle animate-pulse-soft" />
              Travellers trust GiriCab
            </span>
            <h2 className="mt-4 font-display text-3xl font-semibold tracking-tight text-ink-950 sm:text-4xl">
              Real routes. <span className="text-brand-600">Real rides.</span>
            </h2>
            <p className="mt-3 text-base leading-7 text-[#5A6A66]">
              The best proof is a calm ride home. Here’s what travellers value most.
            </p>
          </div>
        </Reveal>

        <Stagger className="mt-10 grid gap-5 lg:grid-cols-3">
          {testimonials.map((t) => (
            <StaggerItem key={t.name + t.route} className="h-full">
              <TiltCard className="h-full rounded-2xl" maxTilt={4}>
              <div className="card group flex h-full flex-col p-6 transition-all duration-300 hover:shadow-lift hover:border-brand-200/70">
                <div className="flex items-center justify-between gap-4">
                  <div className="flex items-center gap-1 text-saffron-400">
                    {Array.from({ length: t.rating }).map((_, i) => (
                      <motion.span
                        key={i}
                        initial={{ scale: 0.3, rotate: -40, opacity: 0 }}
                        whileInView={{ scale: 1, rotate: 0, opacity: 1 }}
                        viewport={{ once: true, margin: '-40px' }}
                        transition={{ type: 'spring', stiffness: 380, damping: 17, delay: 0.15 + i * 0.09 }}
                        className="inline-flex"
                      >
                        <Star className="h-4 w-4 fill-current" />
                      </motion.span>
                    ))}
                  </div>
                  <div className="flex h-9 w-9 items-center justify-center rounded-full bg-brand-50 text-brand-300 transition-colors group-hover:bg-brand-100 group-hover:text-brand-500">
                    <Quote className="h-4 w-4" />
                  </div>
                </div>
                <p className="mt-4 flex-1 text-sm leading-7 text-[#4D5F59]">“{t.text}”</p>
                <div className="mt-6 flex items-center justify-between gap-4 border-t border-[#ECEAE5] pt-4">
                  <div className="flex items-center gap-3">
                    <div className="flex h-10 w-10 items-center justify-center rounded-full bg-gradient-to-br from-brand-100 to-brand-200 font-semibold text-brand-700 ring-2 ring-white shadow-sm">
                      {t.name.charAt(0)}
                    </div>
                    <div>
                      <p className="text-sm font-semibold text-ink-900">{t.name}</p>
                      <p className="text-xs text-[#6B7C76]">{t.route}</p>
                    </div>
                  </div>
                  <span className="rounded-full bg-brand-50 px-2.5 py-1 text-[10px] font-medium text-brand-700 ring-1 ring-brand-100">{t.tag}</span>
                </div>
              </div>
              </TiltCard>
            </StaggerItem>
          ))}
        </Stagger>

        <p className="mt-6 text-center text-xs text-[#7A8783]">
          * Testimonials shown as representative examples for the demo. Only completed-trip reviews will be published in production.
        </p>
      </div>
    </section>
  );
}
