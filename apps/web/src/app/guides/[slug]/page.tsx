import type { Metadata } from 'next';
import Link from 'next/link';
import { ArrowRight, CalendarDays, Clock3, ShieldCheck, BadgeCheck } from 'lucide-react';
import { GUIDES_SEED, getGuideSeed } from '@/lib/cms-data';
import { LOCATIONS } from '@/lib/data';

export function generateStaticParams() { return GUIDES_SEED.map((g) => ({ slug: g.slug })); }

export function generateMetadata({ params }: { params: { slug: string } }): Metadata {
  const g = getGuideSeed(params.slug);
  if (!g) return { title: 'Guide not found' };
  return { title: `${g.title} Trip Guide — Best Time, Route Tips & Cab Fare`, description: `${g.subtitle}. Best time to visit, ${g.daysRecommended}, route tips, permits and FAQs for Chandigarh to ${g.title} taxi travel.` };
}

const ROUTE_ID: Record<string, string> = { shimla: 'shimla', manali: 'manali', dharamshala: 'dharamshala', spiti: 'kaza', kasauli: 'kasauli' };

export default function GuidePage({ params }: { params: { slug: string } }) {
  const g = getGuideSeed(params.slug);
  if (!g) return <div className="container-page py-16"><h1 className="font-display text-3xl">Guide coming soon</h1><p className="mt-2 text-[#5A6A66]">This destination guide is being written. <Link href="/guides" className="font-semibold text-brand-700 underline">See other guides</Link></p></div>;
  const toId = ROUTE_ID[g.slug] || 'shimla';
  const toLabel = LOCATIONS.find((l) => l.id === toId)?.name || g.title;
  return (
    <div className="container-page py-10 sm:py-14">
      <p className="text-sm text-[#7A8783]"><Link href="/guides" className="hover:text-brand-700">Guides</Link> / {g.title}</p>
      <h1 className="mt-3 font-display text-4xl sm:text-5xl">{g.title} <span className="text-brand-700">trip guide</span></h1>
      <p className="mt-3 max-w-2xl text-lg text-[#5A6A66]">{g.subtitle}</p>
      <div className="mt-4 flex flex-wrap gap-2 text-sm">
        <span className="inline-flex items-center gap-1.5 rounded-full bg-brand-50 px-3 py-1.5 font-semibold text-brand-800"><CalendarDays className="h-4 w-4" /> Best time: {g.bestTime}</span>
        <span className="inline-flex items-center gap-1.5 rounded-full bg-sand-100 px-3 py-1.5 font-semibold text-ink-900"><Clock3 className="h-4 w-4" /> {g.daysRecommended}</span>
      </div>

      <div className="mt-10 grid gap-8 lg:grid-cols-[1fr_340px]">
        <div className="space-y-8">
          <section><h2 className="font-display text-2xl">Highlights</h2><ul className="mt-3 space-y-2">{g.highlights.map((h) => <li key={h} className="flex gap-2 text-[#3E4F4A]"><BadgeCheck className="mt-0.5 h-4 w-4 shrink-0 text-brand-600" />{h}</li>)}</ul></section>
          <section><h2 className="font-display text-2xl">Route tips from our drivers</h2><ul className="mt-3 space-y-2">{g.routeTips.map((r) => <li key={r} className="rounded-xl bg-sand-50 px-4 py-3 text-sm text-[#3E4F4A]">{r}</li>)}</ul></section>
          <section><h2 className="font-display text-2xl">Permits &amp; paperwork</h2><ul className="mt-3 space-y-2">{g.permits.map((p) => <li key={p} className="flex gap-2 text-[#3E4F4A]"><ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-brand-600" />{p}</li>)}</ul></section>
          <section><h2 className="font-display text-2xl">FAQs</h2><div className="mt-3 space-y-3">{g.faqs.map((f) => <details key={f.q} className="card p-4"><summary className="cursor-pointer font-semibold">{f.q}</summary><p className="mt-2 text-sm text-[#5A6A66]">{f.a}</p></details>)}</div></section>
          <p className="text-xs text-[#7A8783]">Last reviewed {g.updatedAt} by GiriCab content team. Road conditions change — always check the <Link href="/road-status" className="font-semibold text-brand-700 underline">Live Road Board</Link> before departure.</p>
        </div>
        <aside className="card h-fit p-5 lg:sticky lg:top-24">
          <p className="font-display text-xl">Book Chandigarh → {toLabel}</p>
          <p className="mt-2 text-sm text-[#5A6A66]">All-inclusive Price Lock, hill-certified drivers, live tracking and Offline Trip Pass on every ride.</p>
          <Link href={`/search?from=chd-city&to=${toId}`} className="btn-primary mt-4 w-full justify-center">See live fares <ArrowRight className="h-4 w-4" /></Link>
          <Link href="/plan" className="btn-secondary mt-2 w-full justify-center">Plan a {g.daysRecommended} itinerary</Link>
          <p className="mt-3 text-xs text-[#7A8783]">Updated {g.updatedAt} • Content editable in Admin → CMS (API-backed)</p>
        </aside>
      </div>
    </div>
  );
}
