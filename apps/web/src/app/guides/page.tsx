'use client';
import { useEffect, useState } from 'react';
import Link from 'next/link';
import { BookOpen, CalendarDays, ArrowRight } from 'lucide-react';
import { api, isApiEnabled } from '@/lib/api';
import { GUIDES_SEED } from '@/lib/cms-data';
import { TiltCard } from '@/components/ui/TiltCard';

export default function GuidesPage() {
  const [guides, setGuides] = useState<any[]>(GUIDES_SEED);
  useEffect(() => { if (isApiEnabled()) api.guides().then((r) => { if (r?.data?.length) setGuides(r.data); }).catch(() => {}); }, []);
  return (
    <div className="container-page py-10 sm:py-14">
      <span className="eyebrow"><BookOpen className="h-3.5 w-3.5" /> Destination guides (CMS)</span>
      <h1 className="mt-4 font-display text-4xl sm:text-5xl">Hill guides travellers <span className="text-brand-700">actually use</span></h1>
      <p className="mt-3 max-w-2xl text-[#5A6A66]">Best seasons, honest route tips, permit checklists and FAQs — written for the Chandigarh ↔ Himachal corridor, and editable by our content team without touching code.</p>
      <div className="mt-8 grid gap-4 md:grid-cols-2">
        {guides.map((g: any) => (
          <TiltCard key={g.slug} maxTilt={5}>
          <Link href={`/guides/${g.slug}`} className="card card-3d shine-sweep group block h-full p-6">
            <p className="font-display text-2xl font-semibold group-hover:text-brand-700">{g.title}</p>
            <p className="mt-1 text-sm text-[#5A6A66]">{g.subtitle}</p>
            <p className="mt-3 flex items-center gap-1.5 text-xs font-semibold text-brand-700"><CalendarDays className="h-3.5 w-3.5" /> Best: {g.bestTime} • {g.daysRecommended}</p>
            <span className="mt-4 inline-flex items-center gap-1 text-sm font-semibold text-brand-700">Read guide <ArrowRight className="h-4 w-4 transition group-hover:translate-x-0.5" /></span>
          </Link>
          </TiltCard>
        ))}
      </div>
    </div>
  );
}
