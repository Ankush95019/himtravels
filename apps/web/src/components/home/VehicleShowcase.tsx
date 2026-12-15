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
                <div className="relative flex h-44 items-center justify-center overflow-hidden bg-gradient-to-b from-[#F0F7F4] via-[#EDF4F1] to-[#E6EEEA] px-4">
                  <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_50%_120%,rgba(31,92,69,0.14),transparent_60%)]" />
                  <div className="absolute -right-6 -top-6 h-24 w-24 rounded-full bg-saffron-200/20 blur-2xl transition-opacity duration-300 group-hover:opacity-100 opacity-60" />
                  <div className="absolute top-3 left-3 z-10">
                    {v.tags[0] && (
                      <span className="rounded-full bg-white/95 px-2.5 py-1 text-[10px] font-semibold uppercase tracking-wide text-brand-700 shadow-sm ring-1 ring-black/5">
                        {v.tags[0]}
                      </span>
                    )}
                  </div>
                  <div className="transition-transform duration-500 group-hover:scale-[1.06] group-hover:-translate-y-1.5">
                    <VehicleIllustration slug={v.slug} />
                  </div>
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

function VehicleIllustration({ slug }: { slug: string }) {
  // Simple stylised SVG vehicles per category
  const common = "drop-shadow-[0_8px_12px_rgba(31,92,69,0.12)]";
  if (slug === 'HATCHBACK') {
    return (
      <svg width="160" height="80" viewBox="0 0 160 80" fill="none" className={common} aria-hidden="true">
        <ellipse cx="80" cy="70" rx="58" ry="6" fill="#1F5C45" fillOpacity="0.08" />
        <path d="M28 54H18C15.8 54 14 52.2 14 50V44L24 30H70L86 24H112L126 40L130 48V50C130 52.2 128.2 54 126 54H118" fill="#1F5C45"/>
        <path d="M72 30H28L34 22H68L72 30Z" fill="#D8ECE4"/>
        <path d="M110 30H76L84 22H104L110 30Z" fill="#D8ECE4"/>
        <circle cx="42" cy="54" r="10" fill="#2C3F3A"/><circle cx="42" cy="54" r="5" fill="#9FB0AA"/><circle cx="42" cy="54" r="2" fill="#5F716B"/>
        <circle cx="104" cy="54" r="10" fill="#2C3F3A"/><circle cx="104" cy="54" r="5" fill="#9FB0AA"/><circle cx="104" cy="54" r="2" fill="#5F716B"/>
        <path d="M122 42H128L126 38H120L122 42Z" fill="#F4D9AD"/>
        <rect x="130" y="44" width="4" height="6" rx="1" fill="#E8A44A"/>
      </svg>
    );
  }
  if (slug === 'SEDAN') {
    return (
      <svg width="170" height="80" viewBox="0 0 170 80" fill="none" className={common} aria-hidden="true">
        <ellipse cx="85" cy="70" rx="62" ry="6" fill="#1F5C45" fillOpacity="0.08" />
        <path d="M26 54H16C13.8 54 12 52.2 12 50V44L22 32H74L96 22H128L142 40L146 48V50C146 52.2 144.2 54 142 54H134" fill="#1F5C45"/>
        <path d="M76 32H28L36 24H72L76 32Z" fill="#D8ECE4"/>
        <path d="M124 32H80L92 24H118L124 32Z" fill="#D8ECE4"/>
        <circle cx="42" cy="54" r="10" fill="#2C3F3A"/><circle cx="42" cy="54" r="5" fill="#9FB0AA"/><circle cx="42" cy="54" r="2" fill="#5F716B"/>
        <circle cx="120" cy="54" r="10" fill="#2C3F3A"/><circle cx="120" cy="54" r="5" fill="#9FB0AA"/><circle cx="120" cy="54" r="2" fill="#5F716B"/>
        <path d="M138 42H144L142 38H136L138 42Z" fill="#F4D9AD"/>
        <rect x="146" y="44" width="4" height="6" rx="1" fill="#E8A44A"/>
        <line x1="78" y1="24" x2="78" y2="52" stroke="#2C6A55" strokeWidth="1"/>
      </svg>
    );
  }
  if (slug === 'SUV_ERtIGA') {
    return (
      <svg width="170" height="90" viewBox="0 0 170 90" fill="none" className={common} aria-hidden="true">
        <ellipse cx="85" cy="78" rx="64" ry="6" fill="#1F5C45" fillOpacity="0.08" />
        <path d="M24 60H16C13.8 60 12 58.2 12 56V44L20 28H78L96 20H134L148 42L150 52V56C150 58.2 148.2 60 146 60H136" fill="#1F5C45"/>
        <path d="M78 28H24L30 22H74L78 28Z" fill="#D8ECE4"/>
        <path d="M104 28H82L92 22H100L104 28Z" fill="#D8ECE4"/>
        <path d="M132 28H108L110 22H126L132 28Z" fill="#D8ECE4"/>
        <circle cx="42" cy="60" r="11" fill="#2C3F3A"/><circle cx="42" cy="60" r="5.5" fill="#9FB0AA"/><circle cx="42" cy="60" r="2" fill="#5F716B"/>
        <circle cx="122" cy="60" r="11" fill="#2C3F3A"/><circle cx="122" cy="60" r="5.5" fill="#9FB0AA"/><circle cx="122" cy="60" r="2" fill="#5F716B"/>
        <path d="M142 46H148L146 42H140L142 46Z" fill="#F4D9AD"/>
        <rect x="10" y="48" width="5" height="8" rx="1.5" fill="#E8A44A"/>
        <line x1="80" y1="22" x2="80" y2="58" stroke="#2C6A55" strokeWidth="1"/>
        <line x1="106" y1="22" x2="106" y2="58" stroke="#2C6A55" strokeWidth="1"/>
      </svg>
    );
  }
  if (slug === 'SUV_INNOVA_CRYSTA') {
    return (
      <svg width="175" height="92" viewBox="0 0 175 92" fill="none" className={common} aria-hidden="true">
        <ellipse cx="88" cy="80" rx="66" ry="6" fill="#1F5C45" fillOpacity="0.08" />
        <path d="M22 62H14C11.8 62 10 60.2 10 58V44L18 26H84L104 16H142L156 42L158 54V58C158 60.2 156.2 62 154 62H144" fill="#234F3F"/>
        <path d="M84 26H24L32 18H80L84 26Z" fill="#D8ECE4"/>
        <path d="M112 26H88L100 18H108L112 26Z" fill="#D8ECE4"/>
        <path d="M140 26H116L118 18H134L140 26Z" fill="#D8ECE4"/>
        <circle cx="44" cy="62" r="12" fill="#2C3F3A"/><circle cx="44" cy="62" r="6" fill="#9FB0AA"/><circle cx="44" cy="62" r="2.5" fill="#5F716B"/>
        <circle cx="128" cy="62" r="12" fill="#2C3F3A"/><circle cx="128" cy="62" r="6" fill="#9FB0AA"/><circle cx="128" cy="62" r="2.5" fill="#5F716B"/>
        <path d="M150 46H156L154 42H148L150 46Z" fill="#F4D9AD"/>
        <rect x="8" y="48" width="5" height="8" rx="1.5" fill="#E8A44A"/>
        <line x1="86" y1="18" x2="86" y2="60" stroke="#3A7462" strokeWidth="1"/>
        <line x1="114" y1="18" x2="114" y2="60" stroke="#3A7462" strokeWidth="1"/>
        <rect x="60" y="10" width="30" height="4" rx="2" fill="#A0ACA8" fillOpacity="0.5" />
      </svg>
    );
  }
  // Tempo Traveller
  return (
    <svg width="180" height="95" viewBox="0 0 180 95" fill="none" className={common} aria-hidden="true">
      <ellipse cx="90" cy="84" rx="72" ry="6" fill="#1F5C45" fillOpacity="0.08" />
      <path d="M18 66H12C9.8 66 8 64.2 8 62V30C8 25.6 11.6 22 16 22H120L150 30L160 50V62C160 64.2 158.2 66 156 66H146" fill="#1F5C45"/>
      <rect x="24" y="28" width="20" height="18" rx="2" fill="#D8ECE4"/>
      <rect x="50" y="28" width="20" height="18" rx="2" fill="#D8ECE4"/>
      <rect x="76" y="28" width="20" height="18" rx="2" fill="#D8ECE4"/>
      <rect x="102" y="28" width="16" height="18" rx="2" fill="#D8ECE4"/>
      <path d="M126 30H146L154 48H126V30Z" fill="#D8ECE4"/>
      <circle cx="44" cy="66" r="11" fill="#2C3F3A"/><circle cx="44" cy="66" r="5.5" fill="#9FB0AA"/><circle cx="44" cy="66" r="2" fill="#5F716B"/>
      <circle cx="132" cy="66" r="11" fill="#2C3F3A"/><circle cx="132" cy="66" r="5.5" fill="#9FB0AA"/><circle cx="132" cy="66" r="2" fill="#5F716B"/>
      <path d="M152 50H158L156 46H150L152 50Z" fill="#F4D9AD"/>
      <rect x="6" y="50" width="5" height="8" rx="1.5" fill="#E8A44A"/>
    </svg>
  );
}
