'use client';

import { CloudSun, AlertTriangle, CheckCircle2, Snowflake, Mountain, ArrowRight } from 'lucide-react';
import Link from 'next/link';
import { Reveal, Stagger, StaggerItem } from '@/components/ui/Reveal';

const alerts = [
  {
    route: 'Chandigarh – Shimla (NH5)',
    status: 'Clear',
    statusTone: 'text-emerald-700 bg-emerald-50 border-emerald-200',
    icon: CheckCircle2,
    note: 'Normal traffic. Light fog possible early morning near Solan.',
    temp: '12°C',
  },
  {
    route: 'Kiratpur – Manali Highway',
    status: 'Slow',
    statusTone: 'text-amber-700 bg-amber-50 border-amber-200',
    icon: AlertTriangle,
    note: '4-laning work near Sundernagar. Add 30–45 min buffer.',
    temp: '8°C',
  },
  {
    route: 'Atal Tunnel / Sissu side',
    status: 'Snow watch',
    statusTone: 'text-sky-700 bg-sky-50 border-sky-200',
    icon: Snowflake,
    note: 'Snow forecast this week. Snow-ready vehicles recommended.',
    temp: '-2°C',
  },
];

export function RoadStatus() {
  return (
    <section className="section-pad relative overflow-hidden bg-brand-950 text-white">
      {/* ambient */}
      <div className="pointer-events-none absolute -top-20 right-10 h-72 w-72 rounded-full bg-brand-500/10 blur-3xl" />
      <div className="pointer-events-none absolute bottom-0 left-0 h-64 w-64 rounded-full bg-saffron-400/10 blur-3xl" />
      <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_at_top,_rgba(62,140,110,0.18),_transparent_60%)]" />

      <div className="container-page relative">
        <div className="grid gap-10 lg:grid-cols-12 lg:items-start lg:gap-10">
          <div className="lg:col-span-5">
            <Reveal>
              <span className="inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/5 px-3 py-1 text-xs font-semibold tracking-wide text-brand-100 uppercase">
                <CloudSun className="h-3.5 w-3.5 text-saffron-400" />
                Live road & weather board
              </span>
              <h2 className="mt-4 font-display text-3xl font-semibold tracking-tight text-white sm:text-4xl">
                Hill roads change fast. <span className="text-saffron-300">We keep you ahead.</span>
              </h2>
              <p className="mt-4 text-base leading-7 text-brand-100/80">
                Before you travel, see conditions on key Himachal stretches. When an official closure affects your trip, we proactively alert you and offer a free reschedule.
              </p>
            </Reveal>
            <Reveal delay={0.1}>
              <div className="mt-8 space-y-4">
                <div className="flex gap-3">
                  <div className="mt-0.5 flex h-9 w-9 flex-none items-center justify-center rounded-xl bg-white/10 text-saffron-400 ring-1 ring-white/10">
                    <Mountain className="h-4 w-4" />
                  </div>
                  <div>
                    <p className="text-sm font-medium text-white">Built for mountain reality</p>
                    <p className="mt-1 text-sm leading-6 text-brand-100/70">Landslides, snowfall, fog, roadwork — the stuff plain maps don't warn you about.</p>
                  </div>
                </div>
                <div className="flex gap-3">
                  <div className="mt-0.5 flex h-9 w-9 flex-none items-center justify-center rounded-xl bg-white/10 text-saffron-400 ring-1 ring-white/10">
                    <CloudSun className="h-4 w-4" />
                  </div>
                  <div>
                    <p className="text-sm font-medium text-white">Proactive alerts</p>
                    <p className="mt-1 text-sm leading-6 text-brand-100/70">We notify you on WhatsApp/SMS if conditions change before your pickup.</p>
                  </div>
                </div>
              </div>
              <Link href="/search" className="btn-accent mt-8 inline-flex group">
                Plan your trip
                <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-0.5" />
              </Link>
            </Reveal>
          </div>

          <div className="lg:col-span-7">
            <Reveal delay={0.15}>
              <div className="rounded-3xl border border-white/10 bg-white/[0.06] p-4 sm:p-6 backdrop-blur-md shadow-[0_20px_60px_rgba(0,0,0,0.25)]">
                <div className="flex items-center justify-between gap-4 border-b border-white/10 pb-4">
                  <div>
                    <p className="text-sm font-semibold text-white">Corridor status</p>
                    <p className="mt-0.5 text-xs text-brand-100/60">Sample preview — live feed connects to ops & weather in Phase 3</p>
                  </div>
                  <span className="inline-flex items-center gap-2 rounded-full bg-emerald-400/10 px-3 py-1 text-xs font-medium text-emerald-300 ring-1 ring-emerald-400/20">
                    <span className="relative flex h-2 w-2">
                      <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-emerald-400 opacity-60" />
                      <span className="relative inline-flex h-2 w-2 rounded-full bg-emerald-400" />
                    </span>
                    Updated regularly
                  </span>
                </div>

                <Stagger className="mt-4 space-y-3">
                  {alerts.map((a) => (
                    <StaggerItem key={a.route}>
                      <div className="rounded-2xl border border-white/10 bg-white/[0.04] p-4 transition-all duration-300 hover:bg-white/[0.08] hover:border-white/20">
                        <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                          <div className="flex items-start gap-3">
                            <div className="mt-0.5 flex h-9 w-9 flex-none items-center justify-center rounded-xl bg-white/10 text-white ring-1 ring-white/10">
                              <a.icon className="h-4 w-4" />
                            </div>
                            <div>
                              <p className="text-sm font-medium text-white">{a.route}</p>
                              <p className="mt-1 text-sm leading-6 text-brand-100/70">{a.note}</p>
                            </div>
                          </div>
                          <div className="flex items-center gap-2 sm:flex-col sm:items-end sm:gap-1">
                            <span className={`inline-flex rounded-full border px-2.5 py-1 text-[11px] font-semibold ${a.statusTone}`}>
                              {a.status}
                            </span>
                            <span className="text-xs text-brand-100/60">{a.temp}</span>
                          </div>
                        </div>
                      </div>
                    </StaggerItem>
                  ))}
                </Stagger>

                <p className="mt-4 text-[11px] leading-5 text-brand-100/50">
                  Road status is informational and may change quickly. Always follow local advisories and your driver's guidance. Official closure = free reschedule.
                </p>
              </div>
            </Reveal>
          </div>
        </div>
      </div>
    </section>
  );
}
