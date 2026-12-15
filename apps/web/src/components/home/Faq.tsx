'use client';

import { useState } from 'react';
import { ChevronDown, Phone } from 'lucide-react';
import { cn } from '@/lib/utils';
import { Reveal, Stagger, StaggerItem } from '@/components/ui/Reveal';
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';

const faqs = [
  {
    q: 'Is the fare shown on the website final?',
    a: 'Yes. Your fare is itemised before you pay — tolls, state tax, driver allowance and night charges are included where applicable. The price is locked at booking. Extra charges apply only for things you choose, like extra km beyond the plan, extra waiting, or added stops.',
  },
  {
    q: 'Do you charge return fare for one-way trips?',
    a: 'No. GiriCab offers genuine one-way pricing. You pay for the trip you take. We reduce empty return runs by matching return legs, which helps keep one-way fares fair.',
  },
  {
    q: 'What if my driver cancels?',
    a: 'We trigger a backup-driver reassignment immediately. You’ll be updated on WhatsApp/SMS. If we can’t provide a replacement in time, you get a full refund and wallet compensation as per policy.',
  },
  {
    q: 'Are your drivers experienced on hill roads?',
    a: 'We onboard drivers with mountain-route experience and verify documents. Hill-Certified drivers are tagged based on verified hill driving experience and trip performance. For winter routes, you can request snow-ready vehicles where available.',
  },
  {
    q: 'Can I book without creating an account?',
    a: 'Yes. Guest checkout works with just your name and mobile number (OTP verified). You’ll still get booking updates on WhatsApp/SMS and can access your trip details.',
  },
  {
    q: 'What payment options do you support?',
    a: 'You can pay fully online, pay a partial advance, or choose to pay the balance to the driver. Online payments support UPI, cards, net banking and wallets through Razorpay. GST invoices are available.',
  },
  {
    q: 'What happens if there is a landslide or road closure?',
    a: 'We monitor key Himachal stretches and weather conditions. If an official closure affects your trip, we’ll proactively notify you and offer a free reschedule or refund as per policy.',
  },
  {
    q: 'Do you do airport and railway station pickups?',
    a: 'Yes. We cover Chandigarh Airport (IXC), Chandigarh Railway Station and ISBT pickups/drops. For flights and trains, we track delays and provide a free waiting window after actual arrival (policy applies).',
  },
];

export function Faq() {
  const [open, setOpen] = useState<number | null>(0);
  const reduce = useReducedMotion();

  return (
    <section className="section-pad relative overflow-hidden bg-white">
      <div className="pointer-events-none absolute -left-24 top-20 h-72 w-72 rounded-full bg-brand-100/30 blur-3xl" />
      <div className="container-page relative">
        <div className="grid gap-10 lg:grid-cols-12 lg:gap-12">
          <div className="lg:col-span-4">
            <Reveal>
              <span className="eyebrow">
                <span className="mr-1.5 inline-block h-1.5 w-1.5 rounded-full bg-saffron-400 align-middle animate-pulse-soft" />
                FAQs
              </span>
              <h2 className="mt-4 font-display text-3xl font-semibold tracking-tight text-ink-950 sm:text-4xl">
                Questions travellers <span className="text-brand-600">actually ask</span>
              </h2>
              <p className="mt-4 text-base leading-7 text-[#5A6A66]">
                Clear answers, no fine-print surprises. Still unsure? Call or WhatsApp us — a real person will help.
              </p>
              <div className="mt-6 rounded-2xl border border-[#E6E2DA] bg-gradient-to-br from-sand-50 to-brand-50/40 p-5 shadow-soft">
                <p className="text-sm font-semibold text-ink-900">Need help planning a trip?</p>
                <p className="mt-1 text-sm text-[#5F716B]">We’ll help you pick the right car and route.</p>
                <a href="tel:+919800000000" className="btn-secondary mt-4 w-full group">
                  <Phone className="h-4 w-4 text-brand-600" />
                  Call +91 98000 00000
                </a>
              </div>
            </Reveal>
          </div>

          <div className="lg:col-span-8">
            <Stagger className="space-y-3">
              {faqs.map((faq, i) => {
                const isOpen = open === i;
                return (
                  <StaggerItem key={faq.q}>
                    <div className={cn('rounded-2xl border bg-white transition-all duration-200', isOpen ? 'border-brand-200 shadow-lift' : 'border-[#E6E2DA] hover:border-brand-200 hover:shadow-soft')}>
                      <button
                        type="button"
                        className="flex w-full items-start justify-between gap-4 px-5 py-4 text-left"
                        onClick={() => setOpen(isOpen ? null : i)}
                        aria-expanded={isOpen}
                      >
                        <span className={cn('text-sm font-semibold sm:text-base transition-colors', isOpen ? 'text-brand-800' : 'text-ink-900')}>{faq.q}</span>
                        <span className={cn('mt-0.5 flex h-7 w-7 flex-none items-center justify-center rounded-full transition-all', isOpen ? 'bg-brand-100 text-brand-700 rotate-180' : 'bg-sand-100 text-[#7A8783]')}>
                          <ChevronDown className="h-4 w-4" />
                        </span>
                      </button>
                      <AnimatePresence initial={false}>
                        {isOpen && (
                          <motion.div
                            key="content"
                            initial={{ height: 0, opacity: 0 }}
                            animate={{ height: 'auto', opacity: 1 }}
                            exit={{ height: 0, opacity: 0 }}
                            transition={{ duration: reduce ? 0.01 : 0.38, ease: [0.22, 1, 0.36, 1] }}
                            className="overflow-hidden"
                          >
                            <div className="px-5 pb-5">
                              <p className="text-sm leading-7 text-[#5F716B]">{faq.a}</p>
                            </div>
                          </motion.div>
                        )}
                      </AnimatePresence>
                    </div>
                  </StaggerItem>
                );
              })}
            </Stagger>
          </div>
        </div>
      </div>
    </section>
  );
}
