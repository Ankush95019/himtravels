'use client';

import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { useEffect, useState } from 'react';
import { LayoutDashboard, CalendarCheck, Car, Users, Route, IndianRupee, Shield, ArrowLeft, LogOut, Mountain, Sparkles, Radar, CloudSnow, TicketPercent, Star, LifeBuoy, Wallet, ScrollText, TrendingUp, BookOpen, BarChart3, ShieldCheck, Gift, Rocket, ToggleLeft, SlidersHorizontal, MapPin } from 'lucide-react';
import { getAdminSession, clearAdminSession, type AdminSession } from '@/lib/admin-auth';

const navGroups: { label: string; items: { href: string; label: string; icon: typeof LayoutDashboard }[] }[] = [
  {
    label: 'Overview',
    items: [
      { href: '/admin', label: 'Dashboard', icon: LayoutDashboard },
      { href: '/admin/analytics', label: 'Analytics', icon: BarChart3 },
    ],
  },
  {
    label: 'Operations',
    items: [
      { href: '/admin/bookings', label: 'Bookings', icon: CalendarCheck },
      { href: '/admin/drivers', label: 'Drivers & Vehicles', icon: Car },
      { href: '/admin/customers', label: 'Customers', icon: Users },
      { href: '/admin/driver-kyc', label: 'Driver KYC', icon: ShieldCheck },
      { href: '/admin/dispatch', label: 'Dispatch AI', icon: Radar },
      { href: '/admin/road-alerts', label: 'Road alerts', icon: CloudSnow },
      { href: '/admin/tickets', label: 'Tickets', icon: LifeBuoy },
    ],
  },
  {
    label: 'Pricing',
    items: [
      { href: '/admin/routes', label: 'Routes', icon: Route },
      { href: '/admin/stations', label: 'Stations', icon: MapPin },
      { href: '/admin/fare-rules', label: 'Fare rules', icon: IndianRupee },
      { href: '/admin/coupons', label: 'Coupons', icon: TicketPercent },
      { href: '/admin/payouts', label: 'Payouts', icon: Wallet },
    ],
  },
  {
    label: 'Growth',
    items: [
      { href: '/admin/demand', label: 'Demand', icon: TrendingUp },
      { href: '/admin/referrals', label: 'Referrals', icon: Gift },
      { href: '/admin/city-launches', label: 'City launches', icon: Rocket },
      { href: '/admin/guides', label: 'Guides CMS', icon: BookOpen },
      { href: '/admin/reviews', label: 'Reviews', icon: Star },
    ],
  },
  {
    label: 'System',
    items: [
      { href: '/admin/flags', label: 'Feature flags', icon: ToggleLeft },
      { href: '/admin/settings', label: 'Site settings', icon: SlidersHorizontal },
      { href: '/admin/audit', label: 'Audit log', icon: ScrollText },
    ],
  },
];

export default function AdminLayout({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const [session, setSession] = useState<AdminSession | null>(null);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    const s = getAdminSession();
    const authorized = !!s && ['ADMIN', 'OPS'].includes(s.user?.role);
    setSession(authorized ? s : null);
    setReady(true);
    if ((!authorized || !s) && pathname !== '/admin/login') {
      if (s) clearAdminSession();
      router.replace('/admin/login');
    }
  }, [pathname, router]);

  const logout = () => {
    clearAdminSession();
    setSession(null);
    router.push('/admin/login');
  };

  // Login page renders without the admin chrome
  if (pathname === '/admin/login') {
    return <div className="min-h-[calc(100vh-72px)] bg-[#F6F4EF]">{children}</div>;
  }

  if (!ready) {
    return (
      <div className="min-h-[calc(100vh-72px)] bg-[#F6F4EF]">
        <div className="container-page py-16" aria-busy="true" aria-label="Loading admin">
          <div className="h-8 w-48 animate-pulse rounded-lg bg-sand-200/80" />
          <div className="mt-6 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
            {[0, 1, 2, 3].map((i) => <div key={i} className="h-28 animate-pulse rounded-2xl bg-sand-200/60" />)}
          </div>
        </div>
      </div>
    );
  }

  if (!session) {
    return (
      <div className="min-h-[calc(100vh-72px)] bg-[#F6F4EF]">
        <div className="container-page py-16" aria-busy="true" aria-label="Redirecting to login">
          <div className="h-8 w-48 animate-pulse rounded-lg bg-sand-200/80" />
          <p className="mt-4 text-sm text-[#6B7C76]">Redirecting to login…</p>
        </div>
      </div>
    );
  }

  return (
    <div className="relative min-h-[calc(100vh-72px)] overflow-hidden bg-[#F6F4EF]">
      <div className="pointer-events-none absolute inset-0 -z-10">
        <div className="absolute -top-24 right-[-6rem] h-72 w-72 rounded-full bg-brand-200/35 blur-3xl" />
        <div className="absolute top-40 -left-20 h-72 w-72 rounded-full bg-saffron-100/60 blur-3xl" />
        <div className="absolute inset-0 grain opacity-[0.18]" />
      </div>

      <div className="container-page py-6 sm:py-8">
        <div className="mb-5 flex flex-wrap items-start justify-between gap-4">
          <div>
            <div className="inline-flex items-center gap-2 rounded-full border border-brand-100 bg-white/80 px-3 py-1 text-[11px] font-semibold uppercase tracking-[0.14em] text-brand-800 shadow-sm backdrop-blur">
              <Mountain className="h-3.5 w-3.5 text-saffron-500" />
              GiriCab Ops
            </div>
            <h1 className="mt-3 font-display text-3xl font-semibold tracking-tight text-ink-950 sm:text-4xl">
              Admin <span className="text-brand-700">control room</span>
            </h1>
            <p className="mt-1.5 text-sm text-[#5A6A66]">Manage bookings, assign drivers, and keep the Himachal corridor moving.</p>
          </div>
          <div className="flex items-center gap-2">
            <span className="hidden sm:inline-flex items-center gap-2 rounded-xl bg-white/80 border border-[#E6E2DA] px-3 py-2 text-xs text-[#5A6A66] shadow-sm backdrop-blur">
              <span className="inline-flex h-6 w-6 items-center justify-center rounded-full bg-brand-100 text-brand-700"><Shield className="h-3.5 w-3.5" /></span>
              <span className="max-w-[180px] truncate">{session.user.phone}</span>
              <span className="rounded-md bg-brand-50 px-1.5 py-0.5 font-semibold text-brand-700">{session.user.role}</span>
            </span>
            <button onClick={logout} className="inline-flex items-center gap-2 rounded-xl border border-[#D8D3C9] bg-white/80 px-3 py-2 text-sm font-medium text-[#5A6A66] shadow-sm backdrop-blur transition hover:bg-brand-50 hover:text-brand-800">
              <LogOut className="h-4 w-4" /> <span className="hidden sm:inline">Sign out</span>
            </button>
            <Link href="/" className="inline-flex items-center gap-2 rounded-xl border border-[#D8D3C9] bg-white/80 px-3 py-2 text-sm font-medium text-[#5A6A66] shadow-sm backdrop-blur transition hover:bg-brand-50 hover:text-brand-800">
              <ArrowLeft className="h-4 w-4" /> <span className="hidden sm:inline">Website</span>
            </Link>
          </div>
        </div>

        <div className="grid gap-6 lg:grid-cols-12">
          <aside className="lg:col-span-3 xl:col-span-2">
            <nav className="card overflow-hidden border-[#E3DDD2] bg-white/85 p-2 shadow-[0_10px_30px_rgba(22,34,29,0.05)] backdrop-blur">
              {navGroups.map((group) => (
                <div key={group.label} className="mb-1">
                  <p className="px-3 pb-1.5 pt-3 text-[10px] font-semibold uppercase tracking-[0.16em] text-[#7A8783]">{group.label}</p>
                  <div className="space-y-0.5">
                    {group.items.map((item) => {
                      const active = pathname === item.href;
                      return (
                        <Link
                          key={item.href}
                          href={item.href}
                          aria-current={active ? 'page' : undefined}
                          className={`group flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition-all ${active ? 'bg-brand-700 text-white shadow-[0_8px_18px_rgba(31,77,61,0.22)]' : 'text-[#4D5F59] hover:bg-brand-50 hover:text-brand-800'}`}
                        >
                          <span className={`flex h-8 w-8 items-center justify-center rounded-lg transition-transform duration-300 group-hover:-rotate-3 group-hover:scale-110 ${active ? 'bg-white/15 text-white' : 'bg-[#F4F6F4] text-[#5E716A] group-hover:bg-brand-100 group-hover:text-brand-700'}`}>
                            <item.icon className="h-4 w-4" />
                          </span>
                          {item.label}
                        </Link>
                      );
                    })}
                  </div>
                </div>
              ))}
              <div className="mt-2 border-t border-[#ECEAE5] px-3 py-3">
                <div className="flex items-center gap-2 text-xs text-[#7A8783]">
                  <Sparkles className="h-3.5 w-3.5 text-saffron-500" />
                  Live ops session
                </div>
                <p className="mt-1 text-[11px] leading-5 text-[#7A8783]">Actions are authenticated. Driver assignment &amp; status changes are audited.</p>
              </div>
            </nav>
          </aside>
          <div className="min-w-0 lg:col-span-9 xl:col-span-10">{children}</div>
        </div>
      </div>
    </div>
  );
}
