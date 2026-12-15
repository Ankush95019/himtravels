import { Car, Snowflake, Luggage, Users, Fuel } from 'lucide-react';
import { FLEET_SHOWROOM } from '@/lib/platform-data';
import { TiltCard } from '@/components/ui/TiltCard';

export const metadata = { title: 'Our Fleet — GiriCab cars for Himachal routes' };

export default function FleetPage() {
  return (
    <div className="container-page py-10 sm:py-14">
      <span className="eyebrow"><Car className="h-3.5 w-3.5" /> Vehicle showroom</span>
      <h1 className="mt-4 font-display text-4xl sm:text-5xl">The exact car. <span className="text-brand-700">Real specs, real boot space.</span></h1>
      <p className="mt-3 max-w-2xl text-[#5A6A66]">No “Swift Dzire or similar” roulette. Your assigned car’s photo, model year, fuel, carrier and boot space are confirmed before pickup, and drivers upload a pre-trip checklist. In December–February use the Snow-Ready filter (4×4, chains, snow-trained driver).</p>
      <div className="mt-8 grid gap-4 md:grid-cols-2">
        {FLEET_SHOWROOM.map((v) => (
          <TiltCard key={v.slug} maxTilt={5}>
          <article className="card card-3d shine-sweep h-full overflow-hidden p-5">
            {v.image && (
              <div className="relative -mx-5 -mt-5 mb-5 h-44 overflow-hidden">
                <img src={v.image} alt={`${v.name} photo`} loading="lazy" className="h-full w-full object-cover" />
                <div className="absolute inset-x-0 bottom-0 h-10 bg-gradient-to-t from-black/20 to-transparent" aria-hidden />
              </div>
            )}
            <div className="flex items-start justify-between"><div><h2 className="font-display text-xl font-semibold">{v.name}</h2><p className="text-sm text-[#7A8783]">{v.examples}</p></div><span className="rounded-full bg-brand-50 px-2.5 py-1 text-xs font-bold text-brand-700">{v.priceFrom}</span></div>
            <div className="mt-4 grid grid-cols-2 gap-2 text-sm">
              <p className="flex items-center gap-1.5"><Users className="h-4 w-4 text-brand-600" /> {v.seats} seats</p>
              <p className="flex items-center gap-1.5"><Luggage className="h-4 w-4 text-brand-600" /> {v.bags} bags</p>
              <p className="flex items-center gap-1.5"><Fuel className="h-4 w-4 text-brand-600" /> {v.fuel}</p>
              <p className="flex items-center gap-1.5"><Snowflake className="h-4 w-4 text-brand-600" /> {v.snow === false ? 'Plains/seasonal' : String(v.snow)}</p>
            </div>
            <p className="mt-3 text-sm"><b>Boot:</b> {v.boot}</p>
            <p className="text-sm text-[#5A6A66]"><b>Carrier:</b> {v.carrier}</p>
            <p className="mt-2 text-sm text-brand-800"><b>Ideal for:</b> {v.ideal}</p>
          </article>
          </TiltCard>
        ))}
      </div>
      <p className="mt-4 text-xs text-[#7A8783]">*Create-rate categories (17-seater, Luxury, EV) are priced by ops per route in the admin fare rules until volume stabilises; EV is range-planned with charging stops shown. 3D showroom rotates these same specs with boot-open views (Phase 3 asset) — every 3D view has this accessible spec equivalent.</p>
    </div>
  );
}
