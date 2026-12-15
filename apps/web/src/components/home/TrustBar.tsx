'use client';

import { ShieldCheck, BadgeIndianRupee, MapPinned, Headphones } from 'lucide-react';
import { Stagger, StaggerItem } from '@/components/ui/Reveal';

const items = [
  {
    icon: BadgeIndianRupee,
    title: 'Transparent fares',
    desc: 'See every charge before you pay',
  },
  {
    icon: ShieldCheck,
    title: 'Verified hill drivers',
    desc: 'Background-checked & mountain-trained',
  },
  {
    icon: MapPinned,
    title: 'Live trip tracking',
    desc: 'Share your ride with family',
  },
  {
    icon: Headphones,
    title: '24x7 real support',
    desc: 'Call or WhatsApp, anytime',
  },
];

export function TrustBar() {
  return (
    <section className="border-y border-[#E6E2DA] bg-white/80 backdrop-blur-sm">
      <div className="container-page py-6 sm:py-7">
        <Stagger className="grid grid-cols-2 gap-5 lg:grid-cols-4 lg:gap-6">
          {items.map((item) => (
            <StaggerItem key={item.title} className="group flex items-start gap-3">
              <div className="flex h-11 w-11 flex-none items-center justify-center rounded-2xl bg-gradient-to-br from-brand-50 to-brand-100/70 text-brand-700 ring-1 ring-brand-100 transition-transform duration-200 group-hover:scale-105">
                <item.icon className="h-5 w-5" />
              </div>
              <div>
                <p className="text-sm font-semibold text-ink-900">{item.title}</p>
                <p className="mt-0.5 text-xs leading-5 text-[#6B7C76]">{item.desc}</p>
              </div>
            </StaggerItem>
          ))}
        </Stagger>
      </div>
    </section>
  );
}
