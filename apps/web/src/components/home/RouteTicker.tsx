import Link from 'next/link';
import { Mountain } from 'lucide-react';
import { getFareRule, getPopularRoutes, getRouteLabel } from '@/lib/data';
import { computeFare } from '@/lib/pricing';
import { formatPaise } from '@/lib/utils';

/**
 * Infinite marquee of popular routes with live sedan fares (same local
 * pricing engine as the route cards). Animation pauses on hover and is
 * disabled under prefers-reduced-motion via the global CSS rules.
 */
export function RouteTicker() {
  const rule = getFareRule('SEDAN', 'ONE_WAY');
  const pickupAt = new Date(Date.now() + 86400000).toISOString();

  const items = getPopularRoutes()
    .map((route) => {
      const label = getRouteLabel(route);
      if (!label) return null;
      const quote = rule ? computeFare({ bookingType: 'ONE_WAY', route, rule, pickupAt }) : null;
      return {
        slug: route.slug,
        text: `${label.from.city} → ${label.to.city}`,
        fare: quote ? formatPaise(quote.totalPaise) : null,
      };
    })
    .filter(Boolean) as { slug: string; text: string; fare: string | null }[];

  if (items.length === 0) return null;

  const strip = (keyPrefix: string) => (
    <div className="flex shrink-0 items-center" aria-hidden={keyPrefix === 'b'}>
      {items.map((it) => (
        <Link
          key={`${keyPrefix}-${it.slug}`}
          href={`/routes/${it.slug}`}
          tabIndex={keyPrefix === 'b' ? -1 : undefined}
          className="group inline-flex items-center gap-2 whitespace-nowrap px-6 text-[13px] font-medium text-brand-50 transition-colors hover:text-white"
        >
          <Mountain className="h-3.5 w-3.5 text-saffron-300" aria-hidden />
          <span>{it.text}</span>
          {it.fare ? <span className="text-brand-200 group-hover:text-saffron-200">from {it.fare}</span> : null}
        </Link>
      ))}
    </div>
  );

  return (
    <div className="relative overflow-hidden border-b border-brand-900/40 bg-brand-800" aria-label="Popular routes">
      <div className="animate-marquee flex w-max py-2.5 hover:[animation-play-state:paused]">
        {strip('a')}
        {strip('b')}
      </div>
      <div className="pointer-events-none absolute inset-y-0 left-0 w-16 bg-gradient-to-r from-brand-800 to-transparent" aria-hidden />
      <div className="pointer-events-none absolute inset-y-0 right-0 w-16 bg-gradient-to-l from-brand-800 to-transparent" aria-hidden />
    </div>
  );
}
