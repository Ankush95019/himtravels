'use client';
import { useEffect, useState } from 'react';
import Link from 'next/link';
import { BadgePercent, Car, Star, ArrowRight, ShieldCheck } from 'lucide-react';
import { api, isApiEnabled } from '@/lib/api';
import { EMPTY_LEGS_SEED } from '@/lib/platform-data';
import { getLocationById } from '@/lib/data';
import { formatPaise } from '@/lib/utils';
import { useAppStore } from '@/lib/store';
import { TiltCard } from '@/components/ui/TiltCard';

export default function EmptyLegDealsPage() {
  const [deals, setDeals] = useState<any[]>(EMPTY_LEGS_SEED as any);
  const setSearch = useAppStore((s) => s.setSearch);
  useEffect(() => { if (isApiEnabled()) api.emptyLegs().then((r) => { if (r?.data?.length) setDeals(r.data); }).catch(() => {}); }, []);
  const cityId = (city: string) => ({ Chandigarh: 'chd-city', Shimla: 'shimla', Manali: 'manali', Dharamshala: 'dharamshala' } as any)[city] || 'chd-city';
  return (
    <div className="container-page py-10 sm:py-14">
      <span className="eyebrow"><BadgePercent className="h-3.5 w-3.5" /> Return-leg matching</span>
      <h1 className="mt-4 font-display text-4xl sm:text-5xl">Empty-Leg Deals <span className="text-brand-700">— up to 30% off</span></h1>
      <p className="mt-3 max-w-2xl text-[#5A6A66]">Cars that are already returning to Chandigarh (or heading up to a hill town) after a drop. Same hill-certified drivers, same All-Inclusive Price Lock — just a genuine one-way fare without paying for an empty return. Prices lock at booking; nothing extra is charged later.</p>
      <div className="mt-8 grid gap-4 md:grid-cols-2">
        {deals.map((d: any) => (
          <TiltCard key={d.id} maxTilt={5}>
          <article className="card card-3d shine-sweep h-full p-5">
            <div className="flex items-start justify-between gap-3">
              <div>
                <p className="font-display text-xl font-semibold">{d.fromCity} → {d.toCity}</p>
                <p className="text-sm text-[#7A8783]">{d.date} • departs {d.departTime} • {d.vehicleModel}</p>
              </div>
              <span className="rounded-full bg-saffron-100 px-2.5 py-1 text-xs font-bold text-saffron-700">-{d.discountPct ?? 30}%</span>
            </div>
            <div className="mt-4 flex items-end gap-2">
              <span className="text-2xl font-bold text-brand-700">{formatPaise(d.dealPaise)}</span>
              <span className="pb-1 text-sm text-[#7A8783] line-through">{formatPaise(d.normalPaise)}</span>
              <span className="pb-1 text-xs text-[#7A8783]">all-inclusive</span>
            </div>
            <p className="mt-2 flex items-center gap-1.5 text-sm text-[#5A6A66]"><Car className="h-4 w-4 text-brand-600" /> {d.driver} <Star className="h-3.5 w-3.5 fill-amber-400 text-amber-400" /> {d.rating} • hill-certified</p>
            <button onClick={() => { setSearch({ fromId: cityId(d.fromCity), toId: cityId(d.toCity) }); }} className="btn-primary mt-4 w-full justify-center sm:w-auto">
              <Link href="/search" className="flex items-center gap-2">Book this return leg <ArrowRight className="h-4 w-4" /></Link>
            </button>
          </article>
          </TiltCard>
        ))}
      </div>
      <p className="mt-6 flex items-center gap-2 text-sm text-[#5A6A66]"><ShieldCheck className="h-4 w-4 text-brand-600" /> Cancellation &amp; Price-Lock terms apply exactly as on a normal booking. Limited seats per car.</p>
    </div>
  );
}
