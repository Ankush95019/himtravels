import Link from 'next/link';
import { Phone, Mail, MapPin, MessageCircle, Shield, Clock, ArrowUpRight } from 'lucide-react';

const routeLinks = [
  { href: '/routes/chandigarh-to-shimla-taxi', label: 'Chandigarh → Shimla' },
  { href: '/routes/chandigarh-to-manali-taxi', label: 'Chandigarh → Manali' },
  { href: '/routes/chandigarh-to-dharamshala-taxi', label: 'Chandigarh → Dharamshala' },
  { href: '/routes/chandigarh-to-kasauli-taxi', label: 'Chandigarh → Kasauli' },
  { href: '/routes/chandigarh-airport-to-shimla-taxi', label: 'Airport → Shimla' },
  { href: '/routes', label: 'View all routes →' },
];

const companyLinks = [
  { href: '/#how-it-works', label: 'How it works' },
  { href: '/#why-giricab', label: 'Why GiriCab' },
  { href: '/my-bookings', label: 'My bookings' },
  { href: '/guides', label: 'Destination guides' },
  { href: '/plan', label: 'Plan my trip' },
  { href: '/whatsapp', label: 'WhatsApp booking' },
  { href: '/airport-transfers', label: 'Airport transfers' },
  { href: '/business', label: 'Business / B2B' },
  { href: '/policies/cancellation', label: 'Cancellation & refunds' },
];

const policyLinks = [
  { href: '/policies/terms', label: 'Terms of service' },
  { href: '/policies/privacy', label: 'Privacy policy' },
  { href: '/policies/cancellation', label: 'Cancellation policy' },
];

export function Footer() {
  return (
    <footer className="relative overflow-hidden border-t border-[#D3DDD8] bg-[#EFF4F2] text-ink-900 dark:text-[#EAF2EE] dark:border-white/10 dark:bg-[#0B1512]">
      {/* ambient */}
      <div className="pointer-events-none absolute -top-24 left-1/3 h-72 w-72 rounded-full bg-brand-200/25 blur-3xl" />
      <div className="pointer-events-none absolute bottom-0 right-0 h-64 w-64 rounded-full bg-saffron-100/40 blur-3xl" />

      <div className="container-page section-pad relative">
        <div className="grid gap-10 lg:grid-cols-12 lg:gap-8">
          <div className="lg:col-span-4">
            <div className="flex items-center gap-2.5">
              <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-brand-600 text-white shadow-soft">
                <svg width="22" height="22" viewBox="0 0 24 24" fill="none" aria-hidden="true">
                  <path d="M3 18L9 7L13 13L15.5 9.5L21 18H3Z" fill="white" fillOpacity="0.95" />
                  <path d="M9 7L11.2 10.8L9.8 12.2L8.2 10.5L9 7Z" fill="#B9DECF" />
                  <path d="M2 19H22" stroke="white" strokeWidth="1.4" strokeLinecap="round" />
                  <circle cx="17.5" cy="6.5" r="1.8" fill="#F4D9AD" />
                </svg>
              </div>
              <div>
                <p className="font-display text-2xl font-semibold tracking-tight text-brand-800 dark:text-brand-100">
                  Giri<span className="text-saffron-500">Cab</span>
                </p>
                <p className="text-[10px] font-semibold uppercase tracking-[0.22em] text-[#6B7C76] dark:text-[#8FA79B]">Hill rides, done right</p>
              </div>
            </div>
            <p className="mt-5 max-w-sm text-sm leading-6 text-[#5A6A66] dark:text-[#A9BDB3]">
              Reliable, transparent taxi booking for the hills. Starting with Himachal Pradesh ↔ Chandigarh — built for mountain roads, real travellers, and honest fares.
            </p>

            <div className="mt-6 space-y-3 text-sm text-[#4D5F59] dark:text-[#C9D8D0]">
              <a href="tel:+919800000000" className="group flex items-center gap-3 hover:text-brand-700 dark:hover:text-brand-300 transition-colors">
                <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-white dark:bg-white/[0.07] text-brand-600 dark:text-brand-300 shadow-sm ring-1 ring-black/5 group-hover:bg-brand-50"><Phone className="h-4 w-4" /></span>
                +91 98000 00000 <span className="text-[#7A8783] dark:text-[#8FA79B]">(24x7)</span>
              </a>
              <a href="https://wa.me/919800000000" className="group flex items-center gap-3 hover:text-brand-700 dark:hover:text-brand-300 transition-colors">
                <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-white dark:bg-white/[0.07] text-brand-600 dark:text-brand-300 shadow-sm ring-1 ring-black/5 group-hover:bg-brand-50"><MessageCircle className="h-4 w-4" /></span>
                WhatsApp booking &amp; support
              </a>
              <a href="mailto:hello@giricab.in" className="group flex items-center gap-3 hover:text-brand-700 dark:hover:text-brand-300 transition-colors">
                <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-white dark:bg-white/[0.07] text-brand-600 dark:text-brand-300 shadow-sm ring-1 ring-black/5 group-hover:bg-brand-50"><Mail className="h-4 w-4" /></span>
                hello@giricab.in
              </a>
              <p className="flex items-start gap-3">
                <span className="flex h-8 w-8 flex-none items-center justify-center rounded-lg bg-white dark:bg-white/[0.07] text-brand-600 dark:text-brand-300 shadow-sm ring-1 ring-black/5"><MapPin className="h-4 w-4" /></span>
                <span>Chandigarh, India<br /><span className="text-[#7A8783] dark:text-[#8FA79B]">Serving HP ↔ Chandigarh Tricity</span></span>
              </p>
            </div>
          </div>

          <div className="lg:col-span-2">
            <h3 className="text-sm font-semibold text-ink-900 dark:text-[#EAF2EE]">Popular routes</h3>
            <ul className="mt-4 space-y-2.5">
              {routeLinks.map((l) => (
                <li key={l.href}>
                  <Link href={l.href} className="group inline-flex items-center gap-1 text-sm text-[#5A6A66] dark:text-[#A9BDB3] transition-all duration-300 hover:text-brand-700 dark:hover:text-brand-300 group-hover:translate-x-1">
                    <span className="bg-gradient-to-r from-brand-700 to-brand-700 bg-[length:0%_1px] bg-left-bottom bg-no-repeat transition-all duration-300 group-hover:bg-[length:100%_1px]">{l.label}</span>
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          <div className="lg:col-span-2">
            <h3 className="text-sm font-semibold text-ink-900 dark:text-[#EAF2EE]">Company</h3>
            <ul className="mt-4 space-y-2.5">
              {companyLinks.map((l) => (
                <li key={l.href}>
                  <Link href={l.href} className="group inline-flex items-center gap-1 text-sm text-[#5A6A66] dark:text-[#A9BDB3] transition-all duration-300 hover:text-brand-700 dark:hover:text-brand-300 group-hover:translate-x-1">
                    <span className="bg-gradient-to-r from-brand-700 to-brand-700 bg-[length:0%_1px] bg-left-bottom bg-no-repeat transition-all duration-300 group-hover:bg-[length:100%_1px]">{l.label}</span>
                  </Link>
                </li>
              ))}
            </ul>
            <h3 className="mt-8 text-sm font-semibold text-ink-900 dark:text-[#EAF2EE]">For partners</h3>
            <ul className="mt-4 space-y-2.5">
              <li><span className="text-sm text-[#5A6A66] dark:text-[#A9BDB3]">Attach your car <span className="text-[10px] text-saffron-600 font-medium">(soon)</span></span></li>
              <li><span className="text-sm text-[#5A6A66] dark:text-[#A9BDB3]">Hotel / agent portal <span className="text-[10px] text-saffron-600 font-medium">(soon)</span></span></li>
              <li><Link href="/admin" className="text-sm text-[#5A6A66] dark:text-[#A9BDB3] transition-all duration-300 hover:text-brand-700 dark:hover:text-brand-300 group-hover:translate-x-1 inline-flex items-center gap-1">Admin demo <ArrowUpRight className="h-3 w-3" /></Link></li>
            </ul>
          </div>

          <div className="lg:col-span-4">
            <h3 className="text-sm font-semibold text-ink-900 dark:text-[#EAF2EE]">The GiriCab promise</h3>
            <div className="mt-4 space-y-4">
              <div className="flex gap-3">
                <div className="flex h-9 w-9 flex-none items-center justify-center rounded-lg bg-white dark:bg-white/[0.07] text-brand-600 dark:text-brand-300 shadow-sm ring-1 ring-black/5">
                  <Shield className="h-4 w-4" />
                </div>
                <div>
                  <p className="text-sm font-medium text-ink-900 dark:text-[#EAF2EE]">All-inclusive price lock</p>
                  <p className="mt-0.5 text-xs leading-5 text-[#6B7C76] dark:text-[#8FA79B]">Tolls, taxes and driver allowance shown upfront. No end-of-trip surprises.</p>
                </div>
              </div>
              <div className="flex gap-3">
                <div className="flex h-9 w-9 flex-none items-center justify-center rounded-lg bg-white dark:bg-white/[0.07] text-brand-600 dark:text-brand-300 shadow-sm ring-1 ring-black/5">
                  <Clock className="h-4 w-4" />
                </div>
                <div>
                  <p className="text-sm font-medium text-ink-900 dark:text-[#EAF2EE]">24x7 human support</p>
                  <p className="mt-0.5 text-xs leading-5 text-[#6B7C76] dark:text-[#8FA79B]">Real people on call and WhatsApp when you need help on the road.</p>
                </div>
              </div>
            </div>

            <div className="mt-6 rounded-2xl border border-brand-200/80 bg-gradient-to-br from-brand-50 to-saffron-50/50 p-4 shadow-soft dark:border-white/10 dark:from-brand-500/10 dark:to-saffron-500/10">
              <p className="text-sm font-semibold text-brand-800 dark:text-brand-100">Expanding soon</p>
              <p className="mt-1 text-xs leading-5 text-[#5A6A66] dark:text-[#A9BDB3]">
                Starting with Himachal ↔ Chandigarh. Delhi NCR, Uttarakhand and more routes are on the way.
              </p>
              <div className="mt-3 flex gap-2">
                <input
                  type="email"
                  placeholder="Email for launch updates"
                  className="input-field min-w-0 flex-1 py-2.5 text-xs"
                  aria-label="Email for launch updates"
                />
                <button type="button" className="rounded-xl bg-brand-600 px-4 py-2.5 text-xs font-semibold text-white hover:bg-brand-700 transition-colors shadow-sm">
                  Notify me
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>

      <div className="border-t border-[#D3DDD8] bg-[#E9F0ED]/60 dark:border-white/10 dark:bg-white/[0.03]">
        <div className="container-page flex flex-col gap-4 py-5 sm:flex-row sm:items-center sm:justify-between">
          <p className="text-xs text-[#6B7C76] dark:text-[#8FA79B]">
            © {new Date().getFullYear()} GiriCab. All rights reserved. Prices shown are indicative and subject to confirmation at booking.
          </p>
          <div className="flex flex-wrap gap-x-5 gap-y-2">
            {policyLinks.map((l) => (
              <Link key={l.href} href={l.href} className="text-xs text-[#6B7C76] dark:text-[#8FA79B] hover:text-brand-700 dark:hover:text-brand-300 transition-colors">
                {l.label}
              </Link>
            ))}
          </div>
        </div>
      </div>
    </footer>
  );
}
