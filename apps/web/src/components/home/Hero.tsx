'use client';

import Link from 'next/link';
import { Shield, Clock, Mountain, Star, CheckCircle2, ArrowRight, Sparkles, MapPin, ShieldCheck, Snowflake } from 'lucide-react';
import { formatPaise } from '@/lib/utils';
import { motion, useReducedMotion } from 'framer-motion';
import { SearchWidget } from '@/components/search/SearchWidget';
import { HeroScene } from '@/components/home/HeroScene';
import { AnimatedNumber } from '@/components/ui/AnimatedNumber';

const trustPoints = [
  { icon: Shield, text: 'All-inclusive price lock' },
  { icon: Mountain, text: 'Hill-certified drivers' },
  { icon: Clock, text: '24x7 support' },
];

export function Hero() {
  const reduce = useReducedMotion();
  const fade = (delay: number) =>
    reduce
      ? {}
      : {
          initial: { opacity: 0, y: 20 },
          animate: { opacity: 1, y: 0 },
          transition: { duration: 0.7, delay, ease: [0.22, 1, 0.36, 1] },
        };

  return (
    <section className="relative overflow-hidden bg-hero-gradient">
      {/* Static fallback landscape (always rendered; 3D fades over it when capable) */}
      <div className="pointer-events-none absolute inset-0" aria-hidden="true">
        <div className="absolute -top-24 right-[-10%] h-[420px] w-[420px] rounded-full bg-saffron-200/40 blur-3xl" />
        <div className="absolute top-20 left-[10%] h-[260px] w-[260px] rounded-full bg-brand-200/40 blur-3xl" />
        <svg className="absolute bottom-0 left-0 h-[55%] w-full text-brand-800/[0.07] sm:h-[60%]" viewBox="0 0 1440 520" preserveAspectRatio="none" fill="currentColor">
          <path d="M0 520V280L80 240L160 290L260 170L360 260L470 120L560 210L660 90L760 200L860 70L960 180L1060 110L1160 220L1260 140L1360 230L1440 190V520H0Z" />
        </svg>
        <svg className="absolute bottom-0 left-0 h-[42%] w-full text-brand-700/[0.08]" viewBox="0 0 1440 420" preserveAspectRatio="none" fill="currentColor">
          <path d="M0 420V260L100 230L200 280L320 180L420 250L540 140L640 240L760 120L880 220L980 150L1100 240L1220 160L1320 230L1440 200V420H0Z" />
        </svg>
        <svg className="absolute bottom-0 left-0 h-[28%] w-full text-brand-600/[0.06]" viewBox="0 0 1440 280" preserveAspectRatio="none" fill="currentColor">
          <path d="M0 280V180L120 160L240 200L360 130L500 190L620 110L760 170L880 100L1020 180L1140 130L1280 190L1440 150V280H0Z" />
        </svg>
        <svg className="absolute bottom-0 left-0 h-[180px] w-full sm:h-[220px]" viewBox="0 0 1440 220" preserveAspectRatio="none" fill="none">
          <path d="M-20 220C180 180 320 210 520 160C720 110 860 150 1040 110C1220 70 1360 90 1460 60" stroke="#D8D3C9" strokeWidth="28" />
          <path d="M-20 220C180 180 320 210 520 160C720 110 860 150 1040 110C1220 70 1360 90 1460 60" stroke="#BFCAC5" strokeWidth="20" />
          <path d="M-20 220C180 180 320 210 520 160C720 110 860 150 1040 110C1220 70 1360 90 1460 60" stroke="white" strokeWidth="2" strokeDasharray="10 14" strokeLinecap="round" />
        </svg>
        <div className="absolute bottom-[72px] left-[18%] hidden sm:block lg:left-[22%]">
          <div className="animate-float-slow">
            <svg width="64" height="34" viewBox="0 0 64 34" fill="none" aria-hidden="true">
              <path d="M10 24H6C4.89543 24 4 23.1046 4 22V18.5L9 12H28L36 6H50L58 14L60 20V22C60 23.1046 59.1046 24 58 24H54" fill="#1F5C45"/>
              <path d="M30 12H12L16 7H28L30 12Z" fill="#DFF0E9"/>
              <path d="M50 12H33L38 7H47L50 12Z" fill="#DFF0E9"/>
              <circle cx="16" cy="24" r="5" fill="#2C3F3A"/><circle cx="16" cy="24" r="2.5" fill="#A0ACA8"/>
              <circle cx="48" cy="24" r="5" fill="#2C3F3A"/><circle cx="48" cy="24" r="2.5" fill="#A0ACA8"/>
              <path d="M56 18H60L58 14H54L56 18Z" fill="#F4D9AD"/>
            </svg>
          </div>
        </div>
        <div className="absolute bottom-[90px] left-[6%] hidden text-brand-700/20 lg:block"><PineTree className="h-20 w-12" /></div>
        <div className="absolute bottom-[100px] left-[10%] hidden text-brand-700/15 lg:block"><PineTree className="h-14 w-9" /></div>
        <div className="absolute right-[8%] bottom-[110px] hidden text-brand-700/15 xl:block"><PineTree className="h-24 w-14" /></div>
        <div className="absolute right-[12%] bottom-[100px] hidden text-brand-700/10 xl:block"><PineTree className="h-16 w-10" /></div>
      </div>

      {/* 3D scene layer (lazy, capability-gated, non-blocking). Static SVG remains the fallback. */}
      <div className="pointer-events-none absolute inset-0" aria-hidden="true">
        <HeroScene />
      </div>

      {/* Floating proof cards — live-feeling, eye-catching, booking-focused (decorative) */}
      <div className="pointer-events-none absolute inset-0 z-10" aria-hidden="true">
        {/* Price-lock fare card */}
        <div className="absolute right-[3%] top-[74px] hidden w-64 rotate-2 xl:block">
          <div className="card-glass card-3d animate-float-slow p-4" style={{ animationDuration: '7s' }}>
            <div className="flex items-center justify-between">
              <span className="rounded-full bg-saffron-400 px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wider text-ink-950">Live fare</span>
              <span className="relative flex h-2.5 w-2.5">
                <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-emerald-400 opacity-70" />
                <span className="relative inline-flex h-2.5 w-2.5 rounded-full bg-emerald-500" />
              </span>
            </div>
            <p className="mt-2.5 text-sm font-semibold text-ink-950">Chandigarh → Shimla</p>
            <p className="mt-0.5 flex items-baseline gap-2">
              <span className="font-display text-2xl font-bold text-brand-700">{formatPaise(499900)}</span>
              <span className="text-sm text-[#7A8783] line-through">{formatPaise(640000)}</span>
            </p>
            <p className="mt-1 text-xs leading-relaxed text-[#5A6A66]">All-inclusive — toll, tax &amp; driver stay included. Locked at booking.</p>
            <div className="mt-3 h-1.5 overflow-hidden rounded-full bg-brand-100 dark:bg-white/10">
              <motion.div
                className="h-full rounded-full bg-gradient-to-r from-brand-500 to-saffron-400"
                initial={{ width: '0%' }}
                animate={{ width: '100%' }}
                transition={{ duration: 2.2, delay: 1.1, ease: [0.22, 1, 0.36, 1] }}
              />
            </div>
            <p className="mt-1.5 text-[11px] font-semibold text-brand-700">Price-locked till pickup</p>
          </div>
        </div>

        {/* Driver nearby card */}
        <div className="absolute left-[2%] top-[248px] hidden -rotate-2 lg:block" style={{ width: 248 }}>
          <div className="card-glass card-3d animate-float-slow p-3.5" style={{ animationDuration: '8s', animationDelay: '0.8s' }}>
            <div className="flex items-center gap-3">
              <span className="flex h-11 w-11 flex-none items-center justify-center rounded-full bg-gradient-to-br from-brand-500 to-brand-700 text-sm font-bold text-white shadow-soft">RT</span>
              <div className="min-w-0">
                <p className="truncate text-sm font-semibold text-ink-950">Ramesh Thakur</p>
                <p className="flex items-center gap-1 text-xs text-[#5A6A66]">
                  <Star className="h-3.5 w-3.5 fill-saffron-400 text-saffron-400" aria-hidden /> 4.9 · 620+ trips
                </p>
              </div>
            </div>
            <p className="mt-2.5 text-xs text-[#5A6A66]">Maruti Dzire · <span className="font-mono font-semibold text-ink-900">HP 02 A 4521</span></p>
            <p className="mt-1.5 flex items-center gap-1.5 text-xs font-semibold text-emerald-600 dark:text-emerald-400">
              <span className="h-2 w-2 rounded-full bg-emerald-500" /> Available near you
            </p>
          </div>
        </div>

        {/* Snow-ready chip */}
        <div className="absolute bottom-[190px] left-[4%] hidden xl:block">
          <div className="card-glass card-3d animate-float-slow inline-flex items-center gap-2 rounded-full py-2 pl-3 pr-4" style={{ animationDuration: '6.5s', animationDelay: '1.6s' }}>
            <Snowflake className="h-4 w-4 text-sky-600 dark:text-sky-300" aria-hidden />
            <span className="text-xs font-semibold text-ink-900">Snow-ready fleet · Dec–Feb</span>
          </div>
        </div>

        {/* Live drivers pill */}
        <div className="absolute bottom-[150px] right-[3.5%] hidden lg:block">
          <div className="card-glass card-3d animate-float-slow inline-flex items-center gap-2.5 rounded-full py-2 pl-3.5 pr-4" style={{ animationDuration: '7.5s', animationDelay: '2.2s' }}>
            <span className="relative flex h-2.5 w-2.5">
              <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-emerald-400 opacity-70" />
              <span className="relative inline-flex h-2.5 w-2.5 rounded-full bg-emerald-500" />
            </span>
            <span className="text-xs font-semibold text-ink-900">12 drivers online</span>
            <span className="h-3.5 w-px bg-[#D8D3C9] dark:bg-white/15" />
            <ShieldCheck className="h-4 w-4 text-brand-600" aria-hidden />
            <span className="text-xs font-medium text-[#5A6A66]">Hill-certified</span>
          </div>
        </div>
      </div>

      <div className="container-page relative pb-10 pt-10 sm:pb-14 sm:pt-14 lg:pb-16 lg:pt-18">
        <div className="grid gap-10 lg:grid-cols-12 lg:items-end lg:gap-8">
          <motion.div className="lg:col-span-12 xl:col-span-5" {...fade(0)}>
            <div className="inline-flex flex-wrap items-center gap-2">
              <div className="inline-flex items-center gap-2 rounded-full border border-saffron-200 bg-white/75 px-3 py-1.5 text-xs font-semibold text-[#7A5A2A] shadow-sm backdrop-blur">
                <span className="flex h-5 w-5 items-center justify-center rounded-full bg-saffron-100 text-saffron-600">
                  <Mountain className="h-3 w-3" />
                </span>
                Himachal Pradesh ↔ Chandigarh
                <span className="ml-1 rounded-full bg-brand-50 px-2 py-0.5 text-[10px] font-bold uppercase tracking-wide text-brand-700">Now live</span>
              </div>
              <div className="hidden items-center gap-1.5 rounded-full border border-brand-200/70 bg-white/60 px-3 py-1.5 text-[11px] font-semibold text-brand-700 backdrop-blur sm:inline-flex">
                <Sparkles className="h-3 w-3" />
                Live 3D route view
              </div>
            </div>

            <h1 className="mt-5 max-w-2xl font-display text-4xl font-semibold leading-[1.06] tracking-tight text-ink-950 sm:text-5xl lg:text-[58px]">
              Hill rides,{' '}
              <span className="relative inline-block bg-gradient-to-r from-brand-700 via-brand-600 to-saffron-600 bg-clip-text text-transparent">
                done right.
                <svg className="absolute -bottom-1 left-0 w-full" height="10" viewBox="0 0 200 10" preserveAspectRatio="none" aria-hidden="true">
                  <path d="M0 7C40 2 80 2 120 5C160 8 180 6 200 4" fill="none" stroke="#E8A44A" strokeWidth="3" strokeLinecap="round" />
                </svg>
              </span>
            </h1>

            <p className="mt-5 max-w-xl text-base leading-7 text-[#52625D] sm:text-lg">
              Book reliable one-way and round-trip cabs between Chandigarh and Himachal. Transparent fares, hill-certified drivers, and no last-minute surprises.
            </p>

            <div className="mt-7 flex flex-wrap gap-x-5 gap-y-3">
              {trustPoints.map((p) => (
                <div key={p.text} className="group flex items-center gap-2 text-sm font-medium text-[#3E4F4A]">
                  <span className="flex h-7 w-7 items-center justify-center rounded-full bg-brand-100 text-brand-700 shadow-sm transition-transform duration-300 group-hover:scale-110 group-hover:-rotate-3">
                    <p.icon className="h-3.5 w-3.5" />
                  </span>
                  {p.text}
                </div>
              ))}
            </div>

            <div className="mt-8 flex flex-wrap items-center gap-4">
              <div className="flex items-center gap-2">
                <div className="flex -space-x-2">
                  {['#D9E8E1', '#F2DCC0', '#D5E3DA', '#ECDCC8'].map((bg, i) => (
                    <div key={i} className="flex h-8 w-8 items-center justify-center rounded-full border-2 border-white text-[10px] font-bold text-brand-800 shadow-sm" style={{ backgroundColor: bg }}>
                      {['A', 'R', 'P', 'S'][i]}
                    </div>
                  ))}
                </div>
                <div className="text-sm">
                  <div className="flex items-center gap-1 text-saffron-500">
                    {[1,2,3,4,5].map((i) => <Star key={i} className="h-3.5 w-3.5 fill-current" />)}
                    <span className="ml-1 font-semibold text-ink-900">4.8</span>
                  </div>
                  <p className="text-xs text-[#6B7C76]">Trusted by hill travellers</p>
                </div>
              </div>
              <div className="hidden h-8 w-px bg-[#D8D3C9] sm:block" />
              <Link href="/routes" className="group inline-flex items-center gap-1.5 text-sm font-semibold text-brand-700 hover:text-brand-800">
                View popular routes
                <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-0.5" />
              </Link>
            </div>

            {/* Quick stats - adds modern credibility strip */}
            <div className="mt-8 grid grid-cols-3 gap-3 max-w-md">
              <div className="rounded-2xl border border-white/70 bg-white/55 px-3 py-3 backdrop-blur-sm transition-all duration-300 hover:-translate-y-0.5 hover:bg-white/80 hover:shadow-soft">
                <p className="font-display text-lg font-semibold text-ink-950"><AnimatedNumber value={200} suffix="+" /></p>
                <p className="mt-0.5 text-[11px] leading-4 text-[#6B7C76]">Hill trips served</p>
              </div>
              <div className="rounded-2xl border border-white/70 bg-white/55 px-3 py-3 backdrop-blur-sm transition-all duration-300 hover:-translate-y-0.5 hover:bg-white/80 hover:shadow-soft">
                <p className="font-display text-lg font-semibold text-ink-950"><AnimatedNumber value={4.8} decimals={1} suffix="/5" /></p>
                <p className="mt-0.5 text-[11px] leading-4 text-[#6B7C76]">Average rating</p>
              </div>
              <div className="rounded-2xl border border-white/70 bg-white/55 px-3 py-3 backdrop-blur-sm transition-all duration-300 hover:-translate-y-0.5 hover:bg-white/80 hover:shadow-soft">
                <p className="font-display text-lg font-semibold text-ink-950"><AnimatedNumber value={24} suffix="x7" /></p>
                <p className="mt-0.5 text-[11px] leading-4 text-[#6B7C76]">Human support</p>
              </div>
            </div>
          </motion.div>

          <motion.div className="lg:col-span-12 xl:col-span-7" {...fade(0.15)}>
            <div className="relative">
              <div className="animate-float-slow pointer-events-none absolute -left-3 -top-5 z-10 hidden flex items-center gap-2 rounded-2xl border border-white/70 bg-white/80 px-3 py-2 text-xs font-semibold text-ink-900 shadow-lift backdrop-blur-md lg:flex" aria-hidden="true">
                <span className="flex h-6 w-6 items-center justify-center rounded-full bg-gradient-to-br from-saffron-300 to-saffron-500 text-white shadow-sm"><Star className="h-3.5 w-3.5 fill-current" /></span>
                4.8/5 traveller rating
              </div>
              <div className="animate-float-slow pointer-events-none absolute -top-5 right-8 z-10 hidden flex items-center gap-2 rounded-2xl border border-white/70 bg-white/80 px-3 py-2 text-xs font-semibold text-ink-900 shadow-lift backdrop-blur-md xl:flex" style={{ animationDelay: '1.4s' }} aria-hidden="true">
                <span className="flex h-6 w-6 items-center justify-center rounded-full bg-gradient-to-br from-sky-300 to-sky-500 text-white shadow-sm"><MapPin className="h-3.5 w-3.5" /></span>
                Live trip tracking
              </div>
              <div className="animate-float-slow pointer-events-none absolute -bottom-5 right-6 z-10 hidden flex items-center gap-2 rounded-2xl border border-white/70 bg-white/80 px-3 py-2 text-xs font-semibold text-ink-900 shadow-lift backdrop-blur-md lg:flex" style={{ animationDelay: '2.4s' }} aria-hidden="true">
                <span className="flex h-6 w-6 items-center justify-center rounded-full bg-gradient-to-br from-brand-400 to-brand-600 text-white shadow-sm"><Shield className="h-3.5 w-3.5" /></span>
                Hill-certified drivers
              </div>
              <div className="absolute -inset-1 rounded-[30px] bg-gradient-to-br from-brand-200/60 via-white/0 to-saffron-200/50 blur-md" aria-hidden="true" />
              <div className="relative rounded-[28px] border border-white/60 bg-white/30 p-2 shadow-[0_20px_60px_rgba(31,92,69,0.10)] backdrop-blur-md sm:p-3">
                <div className="mb-3 flex items-center justify-between gap-3 px-1">
                  <div>
                    <p className="text-sm font-semibold text-ink-900">Get an instant fare</p>
                    <p className="text-xs text-[#6B7C76]">No login needed to check prices</p>
                  </div>
                  <span className="hidden rounded-full bg-brand-50 px-2.5 py-1 text-[10px] font-bold uppercase tracking-wide text-brand-700 sm:inline-flex">Live pricing</span>
                </div>
                <SearchWidget />
              </div>
            </div>
          </motion.div>
        </div>

        <motion.div className="mt-8 flex flex-wrap items-center gap-x-6 gap-y-2 border-t border-[#DDD8CE]/70 pt-5 text-xs text-[#6B7C76]" {...fade(0.3)}>
          <span className="inline-flex items-center gap-1.5"><CheckCircle2 className="h-3.5 w-3.5 text-brand-600" /> No hidden charges</span>
          <span className="inline-flex items-center gap-1.5"><CheckCircle2 className="h-3.5 w-3.5 text-brand-600" /> Pay full, advance, or to driver</span>
          <span className="inline-flex items-center gap-1.5"><CheckCircle2 className="h-3.5 w-3.5 text-brand-600" /> Free cancellation up to 24 hours</span>
          <span className="inline-flex items-center gap-1.5"><CheckCircle2 className="h-3.5 w-3.5 text-brand-600" /> GST invoice</span>
        </motion.div>
      </div>
    </section>
  );
}

function PineTree({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 48 80" fill="currentColor" className={className} aria-hidden="true">
      <path d="M24 2L8 30H16L6 50H18L10 68H38L30 50H42L32 30H40L24 2Z" />
      <rect x="21" y="66" width="6" height="12" rx="1" />
    </svg>
  );
}
