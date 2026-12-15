'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useEffect, useState } from 'react';
import {
  Phone, MapPin, ChevronRight, Moon, Sun, Globe, Megaphone, X,
  Route as RouteIcon, BadgePercent, CloudSun, Users, HeartPulse, TicketCheck, LifeBuoy,
} from 'lucide-react';
import { useLang, type Lang } from '@/lib/i18n';
import { cn } from '@/lib/utils';
import { AnimatePresence, motion, useReducedMotion, useScroll, useSpring, type Variants } from 'framer-motion';
import { api } from '@/lib/api';
import { Select } from '@/components/ui/Select';

const navLinks: { href: string; key: string; flag?: string; icon: typeof RouteIcon; tone: string }[] = [
  { href: '/routes', key: 'routes', icon: RouteIcon, tone: 'bg-gradient-to-br from-brand-100 to-brand-200/70 text-brand-700 ring-brand-200' },
  { href: '/empty-leg-deals', key: 'deals', flag: 'empty_leg_deals', icon: BadgePercent, tone: 'bg-gradient-to-br from-saffron-100 to-saffron-200/70 text-saffron-700 ring-saffron-200' },
  { href: '/road-status', key: 'road', icon: CloudSun, tone: 'bg-gradient-to-br from-sky-100 to-sky-200/70 text-sky-700 ring-sky-200' },
  { href: '/seat-sharing', key: 'seats', flag: 'seat_sharing', icon: Users, tone: 'bg-gradient-to-br from-violet-100 to-violet-200/70 text-violet-700 ring-violet-200' },
  { href: '/care-ride', key: 'care', flag: 'care_ride', icon: HeartPulse, tone: 'bg-gradient-to-br from-rose-100 to-rose-200/70 text-rose-600 ring-rose-200' },
  { href: '/my-bookings', key: 'bookings', icon: TicketCheck, tone: 'bg-gradient-to-br from-emerald-100 to-emerald-200/70 text-emerald-700 ring-emerald-200' },
  { href: '/support', key: 'support', icon: LifeBuoy, tone: 'bg-gradient-to-br from-amber-100 to-amber-200/70 text-amber-700 ring-amber-200' },
];

export function Header() {
  const [open, setOpen] = useState(false);
  const [flags, setFlags] = useState<Record<string, boolean> | null>(null);
  const pathname = usePathname() || '';
  const reduce = useReducedMotion();

  useEffect(() => {
    let alive = true;
    (async () => {
      try {
        const r: any = await api.getFlags();
        if (alive && r?.data?.flags) setFlags(r.data.flags);
      } catch { /* fail-open: show all nav entries */ }
    })();
    return () => { alive = false; };
  }, []);

  const [announce, setAnnounce] = useState<string | null>(null);
  const [annDismissed, setAnnDismissed] = useState(false);
  const [supportPhone, setSupportPhone] = useState('+91 98000 00000');
  useEffect(() => {
    let alive = true;
    api
      .getPublicSettings()
      .then((r: any) => {
        if (!alive || !r?.data) return;
        if (typeof r.data.supportPhone === 'string' && r.data.supportPhone.trim()) setSupportPhone(r.data.supportPhone);
        if (r.data.announcementEnabled && typeof r.data.announcementText === 'string' && r.data.announcementText.trim()) {
          setAnnounce(r.data.announcementText);
          try {
            if (localStorage.getItem(`giricab_ann_${r.data.announcementText}`) === '1') setAnnDismissed(true);
          } catch { /* ignore */ }
        }
      })
      .catch(() => { /* fail-open: no bar, default phone */ });
    return () => { alive = false; };
  }, []);

  const visibleLinks = navLinks.filter((l) => !l.flag || flags === null || flags[l.flag] !== false);
  const isActive = (href: string) => pathname === href || pathname.startsWith(`${href}/`);

  const { scrollYProgress } = useScroll();
  const progress = useSpring(scrollYProgress, { stiffness: 120, damping: 26, mass: 0.35 });
  const { lang, setLang, t } = useLang();
  const [dark, setDark] = useState(false);
  const [scrolled, setScrolled] = useState(false);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 8);
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  useEffect(() => { const v = localStorage.getItem('giricab_theme') === 'dark'; setDark(v); document.documentElement.classList.toggle('dark', v); }, []);
  const toggleDark = () => { const v = !dark; setDark(v); document.documentElement.classList.toggle('dark', v); try { localStorage.setItem('giricab_theme', v ? 'dark' : 'light'); } catch {} };

  // Close mobile menu on navigation, Escape, or when viewport reaches desktop.
  useEffect(() => { setOpen(false); }, [pathname]);
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') setOpen(false); };
    const onResize = () => { if (window.innerWidth >= 1024) setOpen(false); };
    document.addEventListener('keydown', onKey);
    window.addEventListener('resize', onResize);
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.removeEventListener('keydown', onKey);
      window.removeEventListener('resize', onResize);
      document.body.style.overflow = prevOverflow;
    };
  }, [open]);

  const panelList: Variants = {
    hidden: {},
    show: { transition: { staggerChildren: reduce ? 0 : 0.055, delayChildren: 0.07 } },
    exit: { transition: { staggerChildren: 0.02, staggerDirection: -1 } },
  };
  const panelItem: Variants = {
    hidden: { opacity: 0, x: reduce ? 0 : -22 },
    show: { opacity: 1, x: 0, transition: { type: 'spring', stiffness: 340, damping: 30 } },
    exit: { opacity: 0, x: -10, transition: { duration: 0.12 } },
  };

  return (
    <>
      {announce && !annDismissed && (
        <div className="relative z-40 bg-gradient-to-r from-brand-800 via-brand-700 to-brand-800 px-4 py-2 text-center text-[13px] font-medium text-white shadow-sm">
          <p className="mx-auto flex max-w-4xl items-center justify-center gap-2 pr-6">
            <Megaphone className="h-4 w-4 flex-none text-saffron-300" aria-hidden />
            <span className="line-clamp-2">{announce}</span>
          </p>
          <button
            type="button"
            aria-label="Dismiss announcement"
            onClick={() => {
              setAnnDismissed(true);
              try { localStorage.setItem(`giricab_ann_${announce}`, '1'); } catch { /* ignore */ }
            }}
            className="absolute right-3 top-1/2 -translate-y-1/2 rounded-full p-1 text-white/80 transition hover:bg-white/15 hover:text-white"
          >
            <X className="h-4 w-4" aria-hidden />
          </button>
        </div>
      )}
    <header className={cn(
      'sticky top-0 z-50 border-b border-[#E8E3DA]/80 bg-[#FCFAF7]/90 backdrop-blur-xl transition-shadow duration-300 dark:border-white/10 dark:bg-[#0E1714]/90',
      scrolled && 'shadow-[0_10px_36px_rgba(18,40,32,0.10)]',
    )}>
      <div className="absolute inset-x-0 top-0 h-[2px] bg-gradient-to-r from-brand-600 via-saffron-400 to-coral-400" />
      <motion.div
        aria-hidden="true"
        className="absolute inset-x-0 bottom-0 h-[2px] origin-left bg-gradient-to-r from-brand-500 via-saffron-400 to-coral-400"
        style={{ scaleX: progress }}
      />
      <div className={cn(
        'container-page flex items-center justify-between gap-4 transition-[height] duration-300 ease-out',
        scrolled ? 'h-16' : 'h-[72px]',
      )}>
        <Link href="/" className="group flex items-center gap-2.5" aria-label="GiriCab home">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br from-brand-500 to-brand-700 text-white shadow-soft transition-all duration-300 group-hover:-rotate-3 group-hover:scale-105 group-hover:shadow-glow-brand">
            <MountainLogo />
          </div>
          <div className="flex flex-col leading-none">
            <span className="font-display text-[22px] font-semibold tracking-tight text-brand-800 dark:text-brand-100">
              Giri<span className="text-saffron-500">Cab</span>
            </span>
            <span className="mt-0.5 text-[10px] font-semibold uppercase tracking-[0.22em] text-[#6B7C76] dark:text-[#8FA79B]">
              Hill rides, done right
            </span>
          </div>
        </Link>

        <nav className="hidden items-center gap-1 lg:flex" aria-label="Primary">
          {visibleLinks.map((link) => {
            const active = isActive(link.href);
            return (
              <Link
                key={link.href}
                href={link.href}
                aria-current={active ? 'page' : undefined}
                className={cn(
                  'nav-link rounded-lg px-3.5 py-2 text-sm font-medium transition-all duration-200 hover:bg-brand-50 dark:hover:bg-white/[0.07]',
                  active ? 'text-brand-700 dark:text-brand-300' : 'text-[#4D5F59] hover:text-brand-700 dark:text-[#B9CBC2] dark:hover:text-brand-200',
                )}
              >
                {t(link.key)}
                {active && (
                  <motion.span
                    layoutId="nav-active-underline"
                    aria-hidden="true"
                    className="absolute inset-x-3.5 bottom-[5px] h-[2px] rounded-full bg-gradient-to-r from-brand-500 to-saffron-400"
                    transition={{ type: 'spring', stiffness: 420, damping: 34 }}
                  />
                )}
              </Link>
            );
          })}
        </nav>

        <div className="hidden items-center gap-3 lg:flex">
          <label className="sr-only" htmlFor="lang-select">Language</label>
          <Globe className="h-4 w-4 text-[#6B7C76] dark:text-[#8FA79B]" aria-hidden />
          <Select id="lang-select" ariaLabel="Language" size="sm" value={lang} onChange={(v) => setLang(v as Lang)} options={[{ value: 'en', label: 'EN' }, { value: 'hi', label: 'हिंदी' }, { value: 'pa', label: 'ਪੰਜਾਬੀ' }]} className="w-auto flex-none" />
          <motion.button
            type="button"
            onClick={toggleDark}
            whileTap={{ scale: 0.9 }}
            aria-label={dark ? 'Switch to light mode' : 'Switch to dark mode'}
            className="flex h-9 w-9 items-center justify-center rounded-lg border border-[#E8E3DA] bg-white text-[#4D5F59] transition-colors hover:border-brand-300 hover:text-brand-700 dark:border-white/15 dark:bg-white/5 dark:text-[#C9D8D0] dark:hover:text-brand-200"
          >
            <AnimatePresence mode="wait" initial={false}>
              <motion.span
                key={dark ? 'sun' : 'moon'}
                initial={{ rotate: reduce ? 0 : -70, opacity: 0, scale: 0.5 }}
                animate={{ rotate: 0, opacity: 1, scale: 1 }}
                exit={{ rotate: reduce ? 0 : 70, opacity: 0, scale: 0.5 }}
                transition={{ type: 'spring', stiffness: 320, damping: 22 }}
                className="flex"
              >
                {dark ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
              </motion.span>
            </AnimatePresence>
          </motion.button>
          <a
            href={`tel:${supportPhone.replace(/[^+\d]/g, '')}`}
            className="group flex items-center gap-2 rounded-lg px-2 py-2 text-sm font-medium text-[#4D5F59] transition-colors hover:text-brand-700 dark:text-[#B9CBC2] dark:hover:text-brand-200"
          >
            <Phone className="h-4 w-4 text-brand-600 transition-transform duration-300 group-hover:-rotate-12 group-hover:scale-110" aria-hidden />
            <span className="hidden xl:inline">{supportPhone}</span>
          </a>
          <Link href="/search" className="btn-primary">
            <MapPin className="h-4 w-4" aria-hidden />
            {t('book')}
          </Link>
        </div>

        {/* Animated hamburger: three lines morph into an X */}
        <motion.button
          type="button"
          whileTap={{ scale: 0.92 }}
          className={cn(
            'inline-flex h-10 w-10 items-center justify-center rounded-xl border shadow-sm transition-all duration-300 lg:hidden',
            open
              ? 'border-brand-600 bg-brand-600 text-white shadow-glow-brand'
              : 'border-[#D8D3C9] bg-white text-ink-900 hover:border-brand-300 hover:text-brand-700 dark:border-white/15 dark:bg-white/5 dark:text-white dark:hover:text-brand-200',
          )}
          aria-label={open ? 'Close menu' : 'Open menu'}
          aria-expanded={open}
          aria-controls="mobile-menu"
          onClick={() => setOpen((v) => !v)}
        >
          <span className="relative block h-5 w-5" aria-hidden="true">
            <span className={cn(
              'absolute left-0 h-[2px] w-5 rounded-full bg-current transition-all duration-300 ease-out',
              open ? 'top-[9px] rotate-45' : 'top-[3px]',
            )} />
            <span className={cn(
              'absolute left-0 top-[9px] h-[2px] w-5 rounded-full bg-current transition-all duration-300 ease-out',
              open ? '-translate-x-2 scale-x-0 opacity-0' : 'opacity-100',
            )} />
            <span className={cn(
              'absolute left-0 h-[2px] w-5 rounded-full bg-current transition-all duration-300 ease-out',
              open ? 'top-[9px] -rotate-45' : 'top-[15px]',
            )} />
          </span>
        </motion.button>
      </div>

      {/* Mobile menu: spring height + staggered links */}
      <AnimatePresence>
        {open && (
          <motion.div
            id="mobile-menu"
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: 'auto', opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            transition={{ duration: reduce ? 0.01 : 0.38, ease: [0.22, 1, 0.36, 1] }}
            className="overflow-hidden border-t border-[#E6E2DA] bg-gradient-to-b from-[#FFF9F1] to-[#FBFAF7] shadow-[0_24px_50px_rgba(18,40,32,0.12)] lg:hidden dark:border-white/10 dark:from-[#15231E] dark:to-[#0E1714]"
          >
            <motion.nav
              className="container-page flex max-h-[calc(100dvh-72px)] flex-col gap-1 overflow-y-auto py-4"
              aria-label="Mobile"
              variants={panelList}
              initial="hidden"
              animate="show"
              exit="exit"
            >
              {visibleLinks.map((link) => {
                const active = isActive(link.href);
                const Icon = link.icon;
                return (
                  <motion.div key={link.href} variants={panelItem}>
                    <Link
                      href={link.href}
                      aria-current={active ? 'page' : undefined}
                      onClick={() => setOpen(false)}
                      className={cn(
                        'group flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition-all duration-200 active:scale-[0.98]',
                        active
                          ? 'bg-brand-50 text-brand-800 ring-1 ring-brand-200 dark:bg-brand-500/15 dark:text-brand-100 dark:ring-brand-400/30'
                          : 'text-[#3E4F4A] hover:bg-brand-50 hover:text-brand-700 dark:text-[#D7E4DD] dark:hover:bg-white/[0.07] dark:hover:text-brand-100',
                      )}
                    >
                      <span className={cn(
                        'flex h-10 w-10 flex-none items-center justify-center rounded-xl ring-1 transition-transform duration-300 group-hover:-rotate-3 group-hover:scale-110',
                        link.tone,
                      )}>
                        <Icon className="h-5 w-5" aria-hidden />
                      </span>
                      <span className="flex-1">{t(link.key)}</span>
                      <ChevronRight className="h-4 w-4 text-[#A0ACA8] transition-all duration-300 group-hover:translate-x-1 group-hover:text-brand-600" aria-hidden />
                    </Link>
                  </motion.div>
                );
              })}

              <motion.div variants={panelItem} className="mt-3 border-t border-[#E6E2DA] pt-4 dark:border-white/10">
                <div className="flex items-center justify-between gap-3 px-1 pb-4">
                  <div className="flex items-center gap-2">
                    <Globe className="h-4 w-4 text-[#6B7C76] dark:text-[#8FA79B]" aria-hidden />
                    <label className="sr-only" htmlFor="lang-select-mobile">Language</label>
                    <Select id="lang-select-mobile" ariaLabel="Language" size="sm" value={lang} onChange={(v) => setLang(v as Lang)} options={[{ value: 'en', label: 'EN' }, { value: 'hi', label: 'हिंदी' }, { value: 'pa', label: 'ਪੰਜਾਬੀ' }]} className="w-auto flex-none" />
                  </div>
                  <button
                    type="button"
                    onClick={toggleDark}
                    aria-label={dark ? 'Switch to light mode' : 'Switch to dark mode'}
                    className="flex h-9 items-center gap-2 rounded-lg border border-[#E8E3DA] bg-white px-3 text-sm font-medium text-[#4D5F59] transition-all hover:border-brand-300 hover:text-brand-700 active:scale-95 dark:border-white/15 dark:bg-white/5 dark:text-[#C9D8D0]"
                  >
                    {dark ? <Sun className="h-4 w-4" aria-hidden /> : <Moon className="h-4 w-4" aria-hidden />}
                    {dark ? 'Light' : 'Dark'}
                  </button>
                </div>
                <a
                  href={`tel:${supportPhone.replace(/[^+\d]/g, '')}`}
                  className="flex items-center gap-2 rounded-lg px-3 py-2 text-sm font-medium text-[#3E4F4A] transition-colors hover:text-brand-700 dark:text-[#D7E4DD]"
                >
                  <Phone className="h-4 w-4 text-brand-600" aria-hidden />
                  {supportPhone}
                  <span className="ml-1 text-xs text-[#7A8783] dark:text-[#8FA79B]">(24x7 support)</span>
                </a>
                <Link href="/search" onClick={() => setOpen(false)} className="btn-primary mt-2 w-full justify-center">
                  <MapPin className="h-4 w-4" aria-hidden />
                  Book a cab
                </Link>
              </motion.div>
            </motion.nav>
          </motion.div>
        )}
      </AnimatePresence>
    </header>
    </>
  );
}

function MountainLogo() {
  return (
    <svg width="22" height="22" viewBox="0 0 24 24" fill="none" aria-hidden="true">
      <path d="M3 18L9 7L13 13L15.5 9.5L21 18H3Z" fill="white" fillOpacity="0.95" />
      <path d="M9 7L11.2 10.8L9.8 12.2L8.2 10.5L9 7Z" fill="#B9DECF" />
      <path d="M2 19H22" stroke="white" strokeWidth="1.4" strokeLinecap="round" />
      <circle cx="17.5" cy="6.5" r="1.8" fill="#F4D9AD" />
    </svg>
  );
}
