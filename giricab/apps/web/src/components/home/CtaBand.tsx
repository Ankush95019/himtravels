'use client';

import Link from 'next/link';
import { ArrowRight, Phone, MessageCircle } from 'lucide-react';
import { Reveal } from '@/components/ui/Reveal';

export function CtaBand() {
  return (
    <section className="py-10 sm:py-14">
      <div className="container-page">
        <Reveal y={16}>
          <div className="relative overflow-hidden rounded-[28px] bg-gradient-to-br from-brand-800 via-brand-700 to-brand-600 px-6 py-10 text-white shadow-lift sm:px-10 sm:py-12">
            <div className="pointer-events-none absolute inset-0" aria-hidden="true">
              <div className="absolute -top-16 -right-10 h-64 w-64 rounded-full bg-saffron-400/25 blur-3xl animate-blob" />
              <div className="absolute -bottom-20 left-10 h-64 w-64 rounded-full bg-brand-300/10 blur-3xl animate-blob animation-delay-2000" />
              <div className="absolute top-1/2 right-1/4 h-40 w-40 rounded-full bg-coral-400/10 blur-3xl" />
              <svg className="absolute bottom-0 right-0 h-48 w-[55%] text-white/[0.06]" viewBox="0 0 600 200" preserveAspectRatio="none" fill="currentColor">
                <path d="M0 200L60 150L120 170L200 110L280 140L360 80L440 110L520 60L600 80V200H0Z" />
              </svg>
            </div>
            <div className="relative flex flex-col gap-8 lg:flex-row lg:items-end lg:justify-between">
              <div className="max-w-2xl">
                <p className="text-sm font-semibold uppercase tracking-[0.18em] text-brand-100/80">Ready when you are</p>
                <h2 className="mt-3 font-display text-3xl font-semibold tracking-tight text-white sm:text-4xl">
                  Your next hill ride starts with a <span className="text-saffron-300">fair fare.</span>
                </h2>
                <p className="mt-3 max-w-xl text-base leading-7 text-brand-100/85">
                  Chandigarh to Shimla, Manali, Dharamshala and more. Check the price in seconds — no login needed.
                </p>
              </div>
              <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
                <Link href="/search" className="btn-accent group">
                  Check fare &amp; book
                  <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-0.5" />
                </Link>
                <a href="https://wa.me/919800000000" className="inline-flex items-center justify-center gap-2 rounded-xl border border-white/20 bg-white/5 px-5 py-3 text-sm font-semibold text-white transition-all hover:bg-white/10 hover:border-white/30">
                  <MessageCircle className="h-4 w-4" />
                  Book on WhatsApp
                </a>
              </div>
            </div>
            <div className="relative mt-6 flex flex-wrap gap-x-5 gap-y-2 text-xs text-brand-100/75">
              <a href="tel:+919800000000" className="inline-flex items-center gap-1.5 hover:text-white transition-colors"><Phone className="h-3.5 w-3.5" /> +91 98000 00000</a>
              <span className="inline-flex items-center gap-1.5"><span className="h-1 w-1 rounded-full bg-saffron-400" />24x7 support</span>
              <span className="inline-flex items-center gap-1.5"><span className="h-1 w-1 rounded-full bg-saffron-400" />Chandigarh • Mohali • Panchkula • Zirakpur</span>
            </div>
          </div>
        </Reveal>
      </div>
    </section>
  );
}
