import Link from 'next/link';
import { notFound } from 'next/navigation';
import type { Metadata } from 'next';
import { ArrowRight, ArrowLeftRight, Clock, Route as RouteIcon, Mountain, CheckCircle2, Shield, Phone, Calendar, BookOpen, MessageCircle, BadgePercent, MapPin } from 'lucide-react';
import { ROUTES, getRouteBySlug, getRouteLabel, getFareRule, VEHICLE_CATEGORIES } from '@/lib/data';
import { GUIDES_SEED } from '@/lib/cms-data';
import { EMPTY_LEGS_SEED } from '@/lib/platform-data';
import { computeFare } from '@/lib/pricing';
import { formatKm, formatDuration, formatPaise } from '@/lib/utils';
import { Reveal, Stagger, StaggerItem } from '@/components/ui/Reveal';

type Props = { params: { slug: string } };

export function generateStaticParams() {
  return ROUTES.map((r) => ({ slug: r.slug }));
}

export function generateMetadata({ params }: Props): Metadata {
  const route = getRouteBySlug(params.slug);
  if (!route) return { title: 'Route not found' };
  const label = getRouteLabel(route);
  if (!label) return { title: 'Route not found' };
  const title = `${label.from.name} to ${label.to.name} Taxi Fare`;
  const description = `Book a ${label.from.name} to ${label.to.name} taxi with GiriCab. ${formatKm(route.distanceMeters)}, ~${formatDuration(route.durationSeconds)}. All-inclusive one-way & round-trip fares, hill-certified drivers, 24x7 support.`;
  return {
    title,
    description,
    alternates: { canonical: `/routes/${route.slug}` },
    openGraph: { title: `${title} | GiriCab`, description },
  };
}

export default function RouteDetailPage({ params }: Props) {
  const route = getRouteBySlug(params.slug);
  if (!route) notFound();
  const label = getRouteLabel(route);
  if (!label) notFound();
  const { from, to } = label;

  const reverseRoute = ROUTES.find((r) => r.fromId === route.toId && r.toId === route.fromId);
  const GUIDE_ALIAS: Record<string, string> = { kaza: 'spiti', spiti: 'spiti', bir: 'bir-billing', billing: 'bir-billing', jibhi: 'jibhi-tirthan', tirthan: 'jibhi-tirthan' };
  const destKey = to.name.toLowerCase();
  const destGuide =
    GUIDES_SEED.find((g) => g.slug === (GUIDE_ALIAS[destKey.split(' ')[0]] || '')) ||
    GUIDES_SEED.find((g) => `${g.slug} ${g.title}`.toLowerCase().includes(destKey) || destKey.includes(g.slug));
  const sameOriginRoutes = ROUTES.filter((r) => r.fromId === route.fromId && r.id !== route.id)
    .slice(0, 5)
    .flatMap((r) => { const l = getRouteLabel(r); return l ? [{ route: r, label: l }] : []; });
  const matchingLeg = EMPTY_LEGS_SEED.find(
    (l) => l.fromCity.toLowerCase() === from.name.toLowerCase() && l.toCity.toLowerCase() === to.name.toLowerCase(),
  );
  const whatsappHref = `https://wa.me/919800000000?text=${encodeURIComponent(`Hi GiriCab! I need a cab from ${from.name} to ${to.name}. Please share the fare and availability.`)}`;

  const pickupIso = new Date(Date.now() + 86400000).toISOString();
  const quotes = VEHICLE_CATEGORIES.map((cat) => {
    const oneWayRule = getFareRule(cat.slug, 'ONE_WAY');
    const roundRule = getFareRule(cat.slug, 'ROUND_TRIP');
    const oneWay = oneWayRule ? computeFare({ bookingType: 'ONE_WAY', route, rule: oneWayRule, pickupAt: pickupIso }) : null;
    const returnIso = new Date(Date.now() + 86400000 * 3).toISOString();
    const round = roundRule ? computeFare({ bookingType: 'ROUND_TRIP', route, rule: roundRule, pickupAt: pickupIso, returnAt: returnIso }) : null;
    return { cat, oneWay, round };
  });

  const bookHref = `/search?from=${encodeURIComponent(route.fromId)}&to=${encodeURIComponent(route.toId)}&type=ONE_WAY&pickup=${encodeURIComponent(new Date(Date.now() + 86400000).toISOString().slice(0, 16))}&pax=2&bags=2`;

  const faqs = [
    {
      q: `What is the ${from.name} to ${to.name} taxi fare?`,
      a: `GiriCab one-way fares for ${from.name} to ${to.name} start from ${quotes[0]?.oneWay ? formatPaise(quotes[0].oneWay.totalPaise) : '—'} for a hatchback and ${quotes[1]?.oneWay ? formatPaise(quotes[1].oneWay.totalPaise) : '—'} for a sedan (indicative, all-inclusive). Final fare depends on date, pickup time and add-ons — shown before you pay.`,
    },
    {
      q: `How long does it take to travel from ${from.name} to ${to.name}?`,
      a: `The distance is approximately ${formatKm(route.distanceMeters)} and the typical travel time is around ${formatDuration(route.durationSeconds)}. Actual time can vary with traffic, weather and road conditions.`,
    },
    {
      q: 'Is the fare all-inclusive?',
      a: 'Yes. We show tolls, state tax, driver allowance and night charges upfront where applicable. The booked price is locked. Extra km beyond the plan, extra waiting, or optional add-ons are the only additional charges.',
    },
    {
      q: 'Can I book a one-way cab?',
      a: 'Yes. GiriCab offers genuine one-way pricing — you do not pay a forced return fare.',
    },
  ];

  const faqSchema = {
    '@context': 'https://schema.org',
    '@type': 'FAQPage',
    mainEntity: faqs.map((f) => ({ '@type': 'Question', name: f.q, acceptedAnswer: { '@type': 'Answer', text: f.a } })),
  };
  const breadcrumbSchema = {
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    itemListElement: [
      { '@type': 'ListItem', position: 1, name: 'Home', item: 'https://giricab.in/' },
      { '@type': 'ListItem', position: 2, name: 'Routes', item: 'https://giricab.in/routes' },
      { '@type': 'ListItem', position: 3, name: `${from.name} to ${to.name} Taxi`, item: `https://giricab.in/routes/${route.slug}` },
    ],
  };

  return (
    <div className="bg-sand-50 pb-16">
      <div className="relative overflow-hidden border-b border-[#E6E2DA] bg-white">
        <div className="pointer-events-none absolute -top-16 right-0 h-72 w-72 rounded-full bg-brand-100/40 blur-3xl" />
        <div className="pointer-events-none absolute bottom-0 left-10 h-48 w-48 rounded-full bg-saffron-100/50 blur-3xl" />
        <div className="container-page relative py-10 sm:py-14">
          <Reveal>
            <div className="flex flex-wrap items-center gap-2 text-sm text-[#6B7C76]">
              <Link href="/" className="hover:text-brand-700 transition-colors">Home</Link>
              <span>/</span>
              <Link href="/routes" className="hover:text-brand-700 transition-colors">Routes</Link>
              <span>/</span>
              <span className="text-ink-900">{from.name} to {to.name}</span>
            </div>
          </Reveal>

          <div className="mt-5 grid gap-8 lg:grid-cols-12 lg:items-end">
            <div className="lg:col-span-8">
              <Reveal delay={0.05}>
                <span className="eyebrow"><span className="mr-1.5 inline-block h-1.5 w-1.5 rounded-full bg-saffron-400 align-middle" />Route fare</span>
                <h1 className="mt-4 font-display text-3xl font-semibold tracking-tight text-ink-950 sm:text-5xl">
                  {from.name} to {to.name} <span className="text-brand-600">taxi</span>
                </h1>
                <p className="mt-4 max-w-2xl text-base leading-7 text-[#5A6A66]">
                  Book a reliable cab from {from.name} to {to.name} with transparent, all-inclusive pricing. {route.isHillRoute ? 'Hill-certified drivers and mountain-ready vehicles for a safe ride.' : 'Comfortable, verified drivers and clean cars.'}
                </p>
                {route.notes ? <p className="mt-3 flex items-center gap-1.5 text-sm text-[#7A8783]"><MapPin className="h-4 w-4 flex-none text-saffron-500" />{route.notes}</p> : null}

                <div className="mt-6 flex flex-wrap gap-x-5 gap-y-3 text-sm text-[#4D5F59]">
                  <span className="inline-flex items-center gap-2 rounded-full bg-sand-50 px-3 py-1.5 ring-1 ring-[#EAE7E0]"><RouteIcon className="h-4 w-4 text-brand-600" />{formatKm(route.distanceMeters)}</span>
                  <span className="inline-flex items-center gap-2 rounded-full bg-sand-50 px-3 py-1.5 ring-1 ring-[#EAE7E0]"><Clock className="h-4 w-4 text-brand-600" />~{formatDuration(route.durationSeconds)}</span>
                  {route.isHillRoute && <span className="inline-flex items-center gap-2 rounded-full bg-brand-50 px-3 py-1.5 text-brand-700 ring-1 ring-brand-100"><Mountain className="h-4 w-4 text-brand-600" />Hill route</span>}
                  <span className="inline-flex items-center gap-2 rounded-full bg-sand-50 px-3 py-1.5 ring-1 ring-[#EAE7E0]"><Shield className="h-4 w-4 text-brand-600" />All-inclusive fare</span>
                </div>
              </Reveal>
            </div>
            <div className="lg:col-span-4 lg:text-right">
              <Reveal delay={0.1}>
                <p className="text-sm text-[#6B7C76]">One-way sedan from</p>
                <p className="mt-1 font-display text-4xl font-semibold tracking-tight text-ink-950">
                  {quotes[1]?.oneWay ? formatPaise(quotes[1].oneWay.totalPaise) : '—'}
                </p>
                <Link href={bookHref} className="btn-accent mt-5 w-full sm:w-auto group">
                  Book this route
                  <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-0.5" />
                </Link>
              </Reveal>
            </div>
          </div>
        </div>
      </div>

      <div className="container-page mt-10 grid gap-8 lg:grid-cols-12">
        <div className="lg:col-span-8 space-y-8">
          <Reveal>
            <div className="card overflow-hidden">
              <div className="border-b border-[#ECEAE5] px-6 py-5 bg-gradient-to-r from-white to-brand-50/30">
                <h2 className="text-lg font-semibold text-ink-950">Fares for {from.name} to {to.name}</h2>
                <p className="mt-1 text-sm text-[#6B7C76]">Indicative all-inclusive fares. Final price is shown before payment.</p>
              </div>
              <div className="overflow-x-auto">
                <table className="min-w-full text-left text-sm">
                  <thead className="bg-sand-50 text-xs uppercase tracking-wide text-[#6B7C76]">
                    <tr>
                      <th className="px-6 py-3 font-semibold">Vehicle</th>
                      <th className="px-6 py-3 font-semibold">Seats</th>
                      <th className="px-6 py-3 font-semibold">One-way</th>
                      <th className="px-6 py-3 font-semibold">Round trip*</th>
                      <th className="px-6 py-3 font-semibold"></th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#ECEAE5]">
                    {quotes.map(({ cat, oneWay, round }) => (
                      <tr key={cat.slug} className="hover:bg-brand-50/30 transition-colors">
                        <td className="px-6 py-4">
                          <p className="font-medium text-ink-900">{cat.name}</p>
                          <p className="mt-0.5 text-xs text-[#7A8783]">{cat.idealFor[0]}</p>
                        </td>
                        <td className="px-6 py-4 text-[#5A6A66]">{cat.seats}</td>
                        <td className="px-6 py-4 font-semibold text-ink-900">{oneWay ? formatPaise(oneWay.totalPaise) : '—'}</td>
                        <td className="px-6 py-4 text-[#5A6A66]">{round ? formatPaise(round.totalPaise) : '—'}</td>
                        <td className="px-6 py-4 text-right">
                          <Link href={`/search?from=${route.fromId}&to=${route.toId}&type=ONE_WAY&pickup=${encodeURIComponent(new Date(Date.now() + 86400000).toISOString().slice(0, 16))}&pax=2&bags=2`} className="inline-flex items-center gap-1 text-sm font-semibold text-brand-700 hover:text-brand-800 group">
                            Book <ArrowRight className="h-3.5 w-3.5 transition-transform group-hover:translate-x-0.5" />
                          </Link>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              <div className="border-t border-[#ECEAE5] bg-sand-50 px-6 py-3 text-xs text-[#7A8783]">
                * Round-trip sample is for a 2-day trip. Actual fare depends on travel dates, return time and route plan.
              </div>
            </div>
          </Reveal>

          <div className="grid gap-6 sm:grid-cols-2">
            <Reveal>
              <div className="card p-6 h-full">
                <h2 className="text-base font-semibold text-ink-950">What's included</h2>
                <ul className="mt-4 space-y-2.5">
                  {['Fuel charges', 'Driver allowance (as applicable)', 'Tolls & state taxes (as shown)', 'GST', 'All-inclusive price lock', 'Clean, commercially permitted vehicle'].map((item) => (
                    <li key={item} className="flex items-start gap-2.5 text-sm text-[#5A6A66]">
                      <CheckCircle2 className="mt-0.5 h-4 w-4 flex-none text-brand-600" />
                      {item}
                    </li>
                  ))}
                </ul>
              </div>
            </Reveal>
            <Reveal delay={0.05}>
              <div className="card p-6 h-full">
                <h2 className="text-base font-semibold text-ink-950">Good to know</h2>
                <ul className="mt-4 space-y-2.5 text-sm text-[#5A6A66]">
                  <li className="flex gap-2.5"><span className="mt-1.5 h-1.5 w-1.5 flex-none rounded-full bg-saffron-400" />Extra km beyond the plan is charged at the per-km rate.</li>
                  <li className="flex gap-2.5"><span className="mt-1.5 h-1.5 w-1.5 flex-none rounded-full bg-saffron-400" />Free waiting: 45 min (airport pickups: 60 min after actual landing).</li>
                  <li className="flex gap-2.5"><span className="mt-1.5 h-1.5 w-1.5 flex-none rounded-full bg-saffron-400" />Night charge applies 10 PM – 5 AM where applicable.</li>
                  <li className="flex gap-2.5"><span className="mt-1.5 h-1.5 w-1.5 flex-none rounded-full bg-saffron-400" />Free cancellation up to 24 hours before pickup.</li>
                  {route.isHillRoute && <li className="flex gap-2.5"><span className="mt-1.5 h-1.5 w-1.5 flex-none rounded-full bg-saffron-400" />Mountain route — hill-experienced drivers recommended (default on GiriCab).</li>}
                </ul>
              </div>
            </Reveal>
          </div>

          <Reveal>
            <div className="card p-6">
              <h2 className="text-lg font-semibold text-ink-950">Frequently asked questions</h2>
              <div className="mt-5 space-y-5">
                {faqs.map((faq) => (
                  <div key={faq.q} className="border-b border-[#ECEAE5] pb-5 last:border-0 last:pb-0">
                    <h3 className="text-sm font-semibold text-ink-900">{faq.q}</h3>
                    <p className="mt-2 text-sm leading-7 text-[#5F716B]">{faq.a}</p>
                  </div>
                ))}
              </div>
            </div>
          </Reveal>

          {destGuide || reverseRoute || sameOriginRoutes.length > 0 ? (
            <Reveal>
              <div>
                <h2 className="text-lg font-semibold text-ink-950">Keep exploring</h2>
                <div className="mt-4 grid gap-4 sm:grid-cols-2">
                  {destGuide ? (
                    <div className="card p-5 h-full">
                      <h3 className="flex items-center gap-2 text-sm font-semibold text-ink-900"><BookOpen className="h-4 w-4 text-brand-600" /> {destGuide.title} travel guide</h3>
                      <p className="mt-2 text-sm text-[#6B7C76]">{destGuide.subtitle}</p>
                      <p className="mt-1 text-xs text-[#7A8783]">Best time: {destGuide.bestTime} • {destGuide.daysRecommended}</p>
                      <Link href={`/guides/${destGuide.slug}`} className="mt-3 inline-flex items-center gap-1 text-sm font-semibold text-brand-700 hover:text-brand-800 group">
                        Read the guide <ArrowRight className="h-3.5 w-3.5 transition-transform group-hover:translate-x-0.5" />
                      </Link>
                    </div>
                  ) : null}
                  {reverseRoute ? (
                    <div className="card p-5 h-full">
                      <h3 className="flex items-center gap-2 text-sm font-semibold text-ink-900"><ArrowLeftRight className="h-4 w-4 text-brand-600" /> Going the other way?</h3>
                      <p className="mt-2 text-sm text-[#6B7C76]">{to.name} to {from.name} with the same transparent, all-inclusive fares.</p>
                      <Link href={`/routes/${reverseRoute.slug}`} className="mt-3 inline-flex items-center gap-1 text-sm font-semibold text-brand-700 hover:text-brand-800 group">
                        View {to.name} to {from.name} taxi <ArrowRight className="h-3.5 w-3.5 transition-transform group-hover:translate-x-0.5" />
                      </Link>
                    </div>
                  ) : null}
                  {sameOriginRoutes.length > 0 ? (
                    <div className="card p-5 sm:col-span-2">
                      <h3 className="text-sm font-semibold text-ink-900">More routes from {from.name}</h3>
                      <ul className="mt-3 grid gap-2 sm:grid-cols-2">
                        {sameOriginRoutes.map(({ route: r, label }) => (
                          <li key={r.id}>
                            <Link href={`/routes/${r.slug}`} className="flex items-center justify-between gap-2 rounded-lg bg-sand-50 px-3 py-2 text-sm text-[#3E4F49] transition hover:bg-brand-50 hover:text-brand-800">
                              <span className="font-medium">{label.from.name} → {label.to.name} taxi</span>
                              <span className="text-xs text-[#7A8783]">{formatKm(r.distanceMeters)} • ~{formatDuration(r.durationSeconds)}</span>
                            </Link>
                          </li>
                        ))}
                      </ul>
                    </div>
                  ) : null}
                </div>
              </div>
            </Reveal>
          ) : null}
        </div>

        <div className="lg:col-span-4">
          <div className="sticky top-24 space-y-4">
            <Reveal delay={0.1}>
              <div className="card p-5 border-brand-100">
                <h3 className="text-sm font-semibold text-ink-900">Book this route</h3>
                <p className="mt-2 text-sm text-[#6B7C76]">See exact fares for your date and vehicle.</p>
                <Link href={bookHref} className="btn-primary mt-4 w-full group">
                  <Calendar className="h-4 w-4" />
                  Check availability
                  <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-0.5" />
                </Link>
                <div className="mt-4 space-y-2 text-xs text-[#6B7C76]">
                  <p className="flex items-center gap-2"><CheckCircle2 className="h-3.5 w-3.5 text-brand-600" /> No login needed to check fares</p>
                  <p className="flex items-center gap-2"><CheckCircle2 className="h-3.5 w-3.5 text-brand-600" /> Free cancellation up to 24 hrs</p>
                </div>
                <a href={whatsappHref} target="_blank" rel="noreferrer" className="btn-secondary mt-3 w-full">
                  <MessageCircle className="h-4 w-4" /> Get this fare on WhatsApp
                </a>
              </div>
            </Reveal>
            {matchingLeg ? (
              <Reveal delay={0.12}>
                <div className="card border-brand-100 bg-gradient-to-br from-brand-700 to-brand-800 p-5 text-white">
                  <p className="flex items-center gap-2 text-sm font-semibold"><BadgePercent className="h-4 w-4" /> Empty-leg deal on this route</p>
                  <p className="mt-2 text-sm text-brand-50">{matchingLeg.fromCity} → {matchingLeg.toCity} • {matchingLeg.date}, {matchingLeg.departTime} • {matchingLeg.vehicleModel}</p>
                  <p className="mt-2 text-sm"><s className="text-brand-200">{formatPaise(matchingLeg.normalPaise)}</s> <b>{formatPaise(matchingLeg.dealPaise)}</b> <span className="text-xs font-bold">save {matchingLeg.discountPct}%</span></p>
                  <p className="mt-1 text-xs text-brand-100">A car is returning anyway — grab it at the deal fare before it’s gone.</p>
                  <Link href="/empty-leg-deals" className="btn-accent mt-3 w-full">See empty-leg deals <ArrowRight className="h-4 w-4" /></Link>
                </div>
              </Reveal>
            ) : null}
            <Reveal delay={0.15}>
              <div className="card p-5 bg-gradient-to-br from-white to-sand-50">
                <h3 className="text-sm font-semibold text-ink-900">Need help?</h3>
                <p className="mt-2 text-sm text-[#6B7C76]">Talk to a real person for custom plans, multi-city trips, or group bookings.</p>
                <a href="tel:+919800000000" className="btn-secondary mt-4 w-full">
                  <Phone className="h-4 w-4" />
                  Call +91 98000 00000
                </a>
              </div>
            </Reveal>
          </div>
        </div>
      </div>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(faqSchema) }} />
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(breadcrumbSchema) }} />
    </div>
  );
}
