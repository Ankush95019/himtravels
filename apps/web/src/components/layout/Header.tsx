'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useEffect, useRef, useState } from 'react';
import {
  Phone, MapPin, ChevronRight, ChevronDown, Moon, Sun, Globe, Megaphone, X, User, LogOut,
  Route as RouteIcon, BadgePercent, CloudSun, Users, HeartPulse, TicketCheck, LifeBuoy,
} from 'lucide-react';
import { useLang, type Lang } from '@/lib/i18n';
import { cn } from '@/lib/utils';
import { AnimatePresence, motion, useReducedMotion, useScroll, useSpring, type Variants } from 'framer-motion';
import { api } from '@/lib/api';
import { Select } from '@/components/ui/Select';
import { AuthModal } from '@/components/auth/AuthModal';
import { lockScroll, resetScrollLock, unlockScroll } from '@/lib/scroll-lock';
import { toast } from '@/lib/toast';
import {
  clearCustomerSession, customerDisplayName, customerInitials, getCustomerSession,
  subscribeCustomerSession, OPEN_AUTH_EVENT, type CustomerSession,
} from '@/lib/customer-session';

const navLinks: { href: string; key: string; flag?: string; icon: typeof RouteIcon; tone: string }[] = [
  { href: '/routes', key: 'routes', icon: RouteIcon, tone: 'bg-gradient-to-br from-brand-100 to-brand-200/70 text-brand-700 ring-brand-200' },
  { href: '/empty-leg-deals', key: 'deals', flag: 'empty_leg_deals', icon: BadgePercent, tone: 'bg-gradient-to-br from-saffron-100 to-saffron-200/70 text-saffron-700 ring-saffron-200' },
  { href: '/road-status', key: 'road', icon: CloudSun, tone: 'bg-gradient-to-br from-sky-100 to-sky-200/70 text-sky-700 ring-sky-200' },
  { href: '/seat-sharing', key: 'seats', flag: 'seat_sharing', icon: Users, tone: 'bg-gradient-to-br from-violet-100 to-violet-200/70 text-violet-700 ring-violet-200' },
  { href: '/care-ride', key: 'care', flag: 'care_ride', icon: HeartPulse, tone: 'bg-gradient-to-br from-rose-100 to-rose-200/70 text-rose-600 ring-rose-200' },
  { href: '/my-bookings', key: 'bookings', icon: TicketCheck, tone: 'bg-gradient-to-br from-emerald-100 to-emerald-200/70 text-emerald-700 ring-emerald-200' },
  { href: '/support', key: 'support', icon: LifeBuoy, tone: 'bg-gradient-to-br from-amber-100 to-amber-200/70 text-amber-700 ring-amber-200' },
];

/**
 * Dynamic floating navbar (modern app style):
 * - detached glass pill that floats over the page with a live blur
 * - at the top it is wide, tall and soft; scrolled down it compacts
 *   (narrower, tighter, stronger shadow, tagline collapses away)
 * - hides while scrolling down, springs back when scrolling up
 * - active link is a sliding gradient pill (shared layout animation)
 * - announcement pill collapses away once scrolling starts
 * - mobile menu opens as a detached floating card under the pill
 */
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
  // Desktop pill shows only the core routes; everything else lives in
  // the mobile menu, footer and homepage sections.
  const primaryLinks = visibleLinks.filter((l) =>
    ['/routes', '/my-bookings', '/support'].includes(l.href),
  );
  const isActive = (href: string) => pathname === href || pathname.startsWith(`${href}/`);

  const { scrollYProgress } = useScroll();
  const progress = useSpring(scrollYProgress, { stiffness: 120, damping: 26, mass: 0.35 });
  const { lang, setLang, t } = useLang();
  const [dark, setDark] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const [hidden, setHidden] = useState(false);
  const [focusWithin, setFocusWithin] = useState(false);
  const [customer, setCustomer] = useState<CustomerSession | null>(null);
  const [authOpen, setAuthOpen] = useState(false);
  const [userMenuOpen, setUserMenuOpen] = useState(false);

  useEffect(() => {
    setCustomer(getCustomerSession());
    const unsubscribe = subscribeCustomerSession(() => setCustomer(getCustomerSession()));
    const openAuth = () => setAuthOpen(true);
    window.addEventListener(OPEN_AUTH_EVENT, openAuth);
    return () => {
      unsubscribe();
      window.removeEventListener(OPEN_AUTH_EVENT, openAuth);
    };
  }, []);
  useEffect(() => { setUserMenuOpen(false); }, [pathname]);
  const logoutCustomer = () => {
    clearCustomerSession();
    setUserMenuOpen(false);
    toast('You have been logged out. See you soon!', 'info');
  };
  const userMenuRef = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!userMenuOpen) return;
    const onPointer = (e: PointerEvent) => {
      if (userMenuRef.current && !userMenuRef.current.contains(e.target as Node)) setUserMenuOpen(false);
    };
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') setUserMenuOpen(false); };
    document.addEventListener('pointerdown', onPointer);
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('pointerdown', onPointer);
      document.removeEventListener('keydown', onKey);
    };
  }, [userMenuOpen]);
  const lastY = useRef(0);

  useEffect(() => {
    const onScroll = () => {
      const y = window.scrollY;
      setScrolled(y > 8);
      if (reduce || open || focusWithin) {
        setHidden(false);
      } else if (y > 160 && y > lastY.current + 5) {
        setHidden(true);
      } else if (y < lastY.current - 5 || y <= 160) {
        setHidden(false);
      }
      lastY.current = y;
    };
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, [open, reduce, focusWithin]);

  useEffect(() => { const v = localStorage.getItem('giricab_theme') === 'dark'; setDark(v); document.documentElement.classList.toggle('dark', v); }, []);
  const toggleDark = () => { const v = !dark; setDark(v); document.documentElement.classList.toggle('dark', v); try { localStorage.setItem('giricab_theme', v ? 'dark' : 'light'); } catch {} };

  // Close mobile menu on navigation, Escape, or when viewport reaches desktop.
  useEffect(() => { setOpen(false); resetScrollLock(); }, [pathname]);
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') setOpen(false); };
    const onResize = () => { if (window.innerWidth >= 1024) setOpen(false); };
    document.addEventListener('keydown', onKey);
    window.addEventListener('resize', onResize);
    lockScroll();
    return () => {
      document.removeEventListener('keydown', onKey);
      window.removeEventListener('resize', onResize);
      unlockScroll();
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

  const showAnnounce = announce !== null && !annDismissed;

  return (
    <div
      className="sticky top-0 z-50"
      onFocus={() => setFocusWithin(true)}
      onBlur={(e) => {
        if (!e.currentTarget.contains(e.relatedTarget as Node | null)) setFocusWithin(false);
      }}
    >
      <div
        className={cn(
          'relative px-3 transition-[padding] duration-500 ease-out sm:px-5',
          scrolled ? 'pb-2 pt-2' : 'pb-3 pt-3 sm:pt-3.5',
        )}
      >
        {/* Announcement pill — collapses away as soon as the page scrolls */}
        {showAnnounce && (
          <motion.div
            aria-hidden={scrolled}
            animate={{
              height: scrolled ? 0 : 'auto',
              opacity: scrolled ? 0 : 1,
              marginBottom: scrolled ? 0 : 8,
            }}
            initial={false}
            transition={{ duration: reduce ? 0.01 : 0.45, ease: [0.22, 1, 0.36, 1] }}
            className="overflow-hidden"
          >
            <div className="relative mx-auto flex max-w-6xl items-center justify-center gap-2 rounded-full bg-gradient-to-r from-brand-800 via-brand-700 to-brand-800 py-1.5 pl-4 pr-10 text-[12.5px] font-medium text-white shadow-soft">
              <Megaphone className="h-4 w-4 flex-none text-saffron-300" aria-hidden />
              <span className="line-clamp-1 text-center">{announce}</span>
              <button
                type="button"
                tabIndex={scrolled ? -1 : 0}
                aria-label="Dismiss announcement"
                onClick={() => {
                  setAnnDismissed(true);
                  try { localStorage.setItem(`giricab_ann_${announce}`, '1'); } catch { /* ignore */ }
                }}
                className="absolute right-2 top-1/2 -translate-y-1/2 rounded-full p-1 text-white/80 transition hover:bg-white/15 hover:text-white"
              >
                <X className="h-3.5 w-3.5" aria-hidden />
              </button>
            </div>
          </motion.div>
        )}

        {/* Floating nav pill */}
        <motion.header
          initial={{ y: reduce ? 0 : -72, opacity: 0 }}
          animate={{ y: hidden ? '-150%' : '0%', opacity: hidden ? 0 : 1 }}
          transition={
            reduce
              ? { duration: 0.01 }
              : { type: 'spring', stiffness: 300, damping: 32, mass: 0.7 }
          }
          className={cn(
            'relative mx-auto w-full rounded-full border backdrop-blur-2xl transition-[background-color,box-shadow,border-color] duration-500 ease-out lg:w-fit',
            scrolled
              ? 'border-[#E0D9C8] bg-white/90 shadow-[0_18px_44px_rgba(18,40,32,0.18)] dark:border-white/10 dark:bg-[#0F1F19]/90'
              : 'border-white/70 bg-white/75 shadow-[0_12px_34px_rgba(18,40,32,0.11)] dark:border-white/10 dark:bg-[#0F1F19]/75',
          )}
        >
          {/* brand gradient hairlines */}
          <span aria-hidden="true" className={cn(
            'pointer-events-none absolute inset-x-10 top-0 h-[2px] rounded-full bg-gradient-to-r from-brand-500 via-saffron-400 to-coral-400 transition-opacity duration-500',
            scrolled ? 'opacity-70' : 'opacity-100',
          )} />
          <motion.span
            aria-hidden="true"
            className="pointer-events-none absolute inset-x-8 bottom-0 h-[2px] origin-left rounded-full bg-gradient-to-r from-brand-500 via-saffron-400 to-coral-400"
            style={{ scaleX: progress }}
          />

          <div className={cn(
            'flex items-center justify-between gap-3 px-3 transition-[padding] duration-500 ease-out sm:px-3.5 lg:gap-7',
            scrolled ? 'py-1.5' : 'py-2.5',
          )}>
            {/* Logo — mark + wordmark shrink a touch when scrolled; tagline folds away */}
            <Link href="/" className="group flex flex-none items-center gap-2.5" aria-label="GiriCab home">
              <div className={cn(
                'flex items-center justify-center rounded-full bg-gradient-to-br from-brand-500 to-brand-700 text-white shadow-soft transition-all duration-500 group-hover:-rotate-3 group-hover:scale-105 group-hover:shadow-glow-brand',
                scrolled ? 'h-9 w-9' : 'h-10 w-10',
              )}>
                <MountainLogo />
              </div>
              <div className="flex flex-col leading-none">
                <span className={cn(
                  'font-display font-semibold tracking-tight text-brand-800 transition-all duration-500 dark:text-brand-100',
                  scrolled ? 'text-[19px]' : 'text-[22px]',
                )}>
                  Giri<span className="text-saffron-500">Cab</span>
                </span>
                <span aria-hidden={scrolled} className={cn(
                  'overflow-hidden whitespace-nowrap text-[10px] font-semibold uppercase tracking-[0.22em] text-[#6B7C76] transition-all duration-500 dark:text-[#8FA79B]',
                  scrolled ? 'mt-0 max-h-0 opacity-0' : 'mt-0.5 max-h-4 opacity-100',
                )}>
                  Hill rides, done right
                </span>
              </div>
            </Link>

            {/* Desktop links with sliding active pill */}
            <nav className="flex-none hidden items-center gap-1 lg:flex" aria-label="Primary">
              {primaryLinks.map((link) => {
                const active = isActive(link.href);
                return (
                  <Link
                    key={link.href}
                    href={link.href}
                    aria-current={active ? 'page' : undefined}
                    className={cn(
                      'relative whitespace-nowrap rounded-full px-4 py-2 text-sm font-medium transition-colors duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-500',
                      active
                        ? 'text-white'
                        : 'text-[#4D5F59] hover:bg-brand-50 hover:text-brand-700 dark:text-[#B9CBC2] dark:hover:bg-white/[0.07] dark:hover:text-brand-200',
                    )}
                  >
                    {active && (
                      <motion.span
                        layoutId="nav-active-pill"
                        aria-hidden="true"
                        className="absolute inset-0 rounded-full bg-gradient-to-r from-brand-600 to-brand-500 shadow-md shadow-brand-600/30"
                        transition={{ type: 'spring', stiffness: 480, damping: 38, mass: 0.6 }}
                      />
                    )}
                    <span className="relative z-10">{t(link.key)}</span>
                  </Link>
                );
              })}
            </nav>

            {/* Desktop actions */}
            <div className="hidden flex-none items-center gap-3 lg:flex">
              <label className="sr-only" htmlFor="lang-select">Language</label>
              <Globe className="h-4 w-4 text-[#6B7C76] dark:text-[#8FA79B]" aria-hidden />
              <Select id="lang-select" ariaLabel="Language" size="sm" value={lang} onChange={(v) => setLang(v as Lang)} options={[{ value: 'en', label: 'EN' }, { value: 'hi', label: 'हिंदी' }, { value: 'pa', label: 'ਪੰਜਾਬੀ' }]} className="w-auto flex-none" />
              <motion.button
                type="button"
                onClick={toggleDark}
                whileTap={{ scale: 0.9 }}
                aria-label={dark ? 'Switch to light mode' : 'Switch to dark mode'}
                className="flex h-9 w-9 items-center justify-center rounded-full border border-[#E8E3DA] bg-white text-[#4D5F59] transition-colors hover:border-brand-300 hover:text-brand-700 dark:border-white/15 dark:bg-white/5 dark:text-[#C9D8D0] dark:hover:text-brand-200"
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
                className="group hidden items-center gap-2 rounded-full px-2 py-2 text-sm font-medium text-[#4D5F59] transition-colors hover:text-brand-700 xl:flex dark:text-[#B9CBC2] dark:hover:text-brand-200"
              >
                <Phone className="h-4 w-4 text-brand-600 transition-transform duration-300 group-hover:-rotate-12 group-hover:scale-110" aria-hidden />
                <span>{supportPhone}</span>
              </a>
              {customer ? (
                <div className="relative flex-none" ref={userMenuRef}>
                  <button
                    type="button"
                    onClick={() => setUserMenuOpen((v) => !v)}
                    aria-haspopup="menu"
                    aria-expanded={userMenuOpen}
                    aria-label="Your account"
                    className="flex items-center gap-2 rounded-full border border-[#D8D3C9] bg-white py-1.5 pl-1.5 pr-3 text-sm font-semibold text-ink-900 shadow-sm transition-all hover:border-brand-400 active:scale-[0.97] dark:border-white/15 dark:bg-white/5 dark:text-white"
                  >
                    <span className="flex h-7 w-7 items-center justify-center rounded-full bg-gradient-to-br from-brand-500 to-brand-700 text-[11px] font-bold text-white">
                      {customerInitials(customer.user)}
                    </span>
                    <span className="hidden max-w-24 truncate xl:inline">{customerDisplayName(customer.user)}</span>
                    <ChevronDown className={cn('h-4 w-4 transition-transform duration-300', userMenuOpen && 'rotate-180')} aria-hidden />
                  </button>
                  <AnimatePresence>
                    {userMenuOpen && (
                      <>
                        <motion.div
                          role="menu"
                          initial={{ opacity: 0, y: 6, scale: 0.97 }}
                          animate={{ opacity: 1, y: 0, scale: 1 }}
                          exit={{ opacity: 0, y: 4, scale: 0.98 }}
                          transition={{ type: 'spring', stiffness: 380, damping: 30 }}
                          className="absolute right-0 top-[calc(100%+10px)] z-50 w-56 origin-top-right rounded-2xl border border-[#E6E2DA] bg-white p-2 shadow-[0_24px_50px_rgba(18,40,32,0.2)] dark:border-white/10 dark:bg-[#16211D]"
                        >
                          <div className="border-b border-[#F0EBE2] px-3 pb-2.5 pt-1.5 dark:border-white/10">
                            <p className="truncate text-sm font-semibold text-ink-950">{customerDisplayName(customer.user)}</p>
                            <p className="truncate text-xs text-[#7A8783]">{customer.user.email || customer.user.phone}</p>
                          </div>
                          <Link
                            href="/account"
                            role="menuitem"
                            onClick={() => setUserMenuOpen(false)}
                            className="mt-1 flex items-center gap-2 rounded-xl px-3 py-2 text-sm font-medium text-[#3E4F4A] transition hover:bg-brand-50 hover:text-brand-700 dark:text-[#D7E4DD] dark:hover:bg-white/[0.07]"
                          >
                            <User className="h-4 w-4 text-brand-600" aria-hidden /> My account
                          </Link>
                          <Link
                            href="/my-bookings"
                            role="menuitem"
                            onClick={() => setUserMenuOpen(false)}
                            className="mt-1 flex items-center gap-2 rounded-xl px-3 py-2 text-sm font-medium text-[#3E4F4A] transition hover:bg-brand-50 hover:text-brand-700 dark:text-[#D7E4DD] dark:hover:bg-white/[0.07]"
                          >
                            <MapPin className="h-4 w-4 text-brand-600" aria-hidden /> My bookings
                          </Link>
                          <button
                            type="button"
                            role="menuitem"
                            onClick={logoutCustomer}
                            className="flex w-full items-center gap-2 rounded-xl px-3 py-2 text-sm font-medium text-red-600 transition hover:bg-red-50 dark:hover:bg-red-500/10"
                          >
                            <LogOut className="h-4 w-4" aria-hidden /> Logout
                          </button>
                        </motion.div>
                      </>
                    )}
                  </AnimatePresence>
                </div>
              ) : (
                <button
                  type="button"
                  onClick={() => setAuthOpen(true)}
                  className="inline-flex flex-none items-center gap-2 whitespace-nowrap rounded-full border border-[#D8D3C9] bg-white px-4 py-2.5 text-sm font-semibold text-ink-900 shadow-sm transition-all hover:border-brand-400 hover:text-brand-700 active:scale-[0.97] dark:border-white/15 dark:bg-white/5 dark:text-white"
                >
                  <User className="h-4 w-4" aria-hidden />
                  Login
                </button>
              )}
              <Link
                href="/search"
                className="btn-accent flex-none whitespace-nowrap rounded-full px-6 py-2.5 shadow-[0_10px_24px_rgba(242,169,59,0.5)]"
              >
                <MapPin className="h-4 w-4" aria-hidden />
                {t('book')}
              </Link>
            </div>

            {/* Mobile actions: book + theme + animated hamburger */}
            <div className="flex flex-none items-center gap-2 lg:hidden">
              <Link
                href="/search"
                className="btn-accent rounded-full px-4 py-2 text-xs shadow-[0_6px_16px_rgba(242,169,59,0.45)]"
              >
                <MapPin className="h-3.5 w-3.5" aria-hidden />
                {t('book')}
              </Link>
              {customer && (
                <Link
                  href="/my-bookings"
                  aria-label="My bookings"
                  className="flex h-10 w-10 items-center justify-center rounded-full bg-gradient-to-br from-brand-500 to-brand-700 text-xs font-bold text-white shadow-soft transition-transform active:scale-95"
                >
                  {customerInitials(customer.user)}
                </Link>
              )}
              <motion.button
                type="button"
                onClick={toggleDark}
                whileTap={{ scale: 0.9 }}
                aria-label={dark ? 'Switch to light mode' : 'Switch to dark mode'}
                className="flex h-10 w-10 items-center justify-center rounded-full border border-[#E8E3DA] bg-white text-[#4D5F59] transition-colors hover:border-brand-300 hover:text-brand-700 dark:border-white/15 dark:bg-white/5 dark:text-[#C9D8D0] dark:hover:text-brand-200"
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
              <motion.button
                type="button"
                whileTap={{ scale: 0.92 }}
                className={cn(
                  'inline-flex h-10 w-10 items-center justify-center rounded-full border shadow-sm transition-all duration-300',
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
          </div>
        </motion.header>

        {/* Mobile menu: detached floating card under the pill */}
        <AnimatePresence>
          {open && (
            <motion.div
              id="mobile-menu"
              initial={{ opacity: 0, y: reduce ? 0 : -10, scale: 0.98 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: reduce ? 0 : -10, scale: 0.98 }}
              transition={{ type: 'spring', stiffness: 320, damping: 30 }}
              className="absolute inset-x-3 top-[calc(100%+6px)] z-40 origin-top overflow-hidden rounded-[26px] border border-[#E6E2DA] bg-white/95 shadow-[0_30px_60px_rgba(18,40,32,0.22)] backdrop-blur-2xl sm:inset-x-5 lg:hidden dark:border-white/10 dark:bg-[#101E18]/97"
            >
              <motion.nav
                className="flex max-h-[calc(100dvh-150px)] flex-col gap-1 overflow-y-auto p-3"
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
                          'group flex items-center gap-3 rounded-2xl px-3 py-2.5 text-sm font-medium transition-all duration-200 active:scale-[0.98]',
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

                <motion.div variants={panelItem} className="mt-2 border-t border-[#E6E2DA] pt-3 dark:border-white/10">
                  <div className="flex items-center gap-2 px-1 pb-3">
                    <Globe className="h-4 w-4 text-[#6B7C76] dark:text-[#8FA79B]" aria-hidden />
                    <label className="sr-only" htmlFor="lang-select-mobile">Language</label>
                    <Select id="lang-select-mobile" ariaLabel="Language" size="sm" value={lang} onChange={(v) => setLang(v as Lang)} options={[{ value: 'en', label: 'EN' }, { value: 'hi', label: 'हिंदी' }, { value: 'pa', label: 'ਪੰਜਾਬੀ' }]} className="w-auto flex-none" />
                  </div>
                  {customer ? (
                    <div className="mb-3 flex items-center gap-3 rounded-2xl bg-brand-50 px-3 py-2.5 dark:bg-brand-500/10">
                      <span className="flex h-9 w-9 flex-none items-center justify-center rounded-full bg-gradient-to-br from-brand-500 to-brand-700 text-xs font-bold text-white">
                        {customerInitials(customer.user)}
                      </span>
                      <span className="min-w-0 flex-1">
                        <span className="block truncate text-sm font-semibold text-ink-950">{customerDisplayName(customer.user)}</span>
                        <span className="block truncate text-xs text-[#7A8783]">{customer.user.email || customer.user.phone}</span>
                      </span>
                      <button
                        type="button"
                        onClick={logoutCustomer}
                        aria-label="Logout"
                        className="rounded-full p-2 text-red-600 transition hover:bg-red-50 dark:hover:bg-red-500/10"
                      >
                        <LogOut className="h-4 w-4" aria-hidden />
                      </button>
                    </div>
                  ) : (
                    <button
                      type="button"
                      onClick={() => { setOpen(false); setAuthOpen(true); }}
                      className="btn-primary mb-3 w-full justify-center"
                    >
                      <User className="h-4 w-4" aria-hidden />
                      Login / Register
                    </button>
                  )}
                  <a
                    href={`tel:${supportPhone.replace(/[^+\d]/g, '')}`}
                    className="flex items-center gap-2 rounded-lg px-3 py-2 text-sm font-medium text-[#3E4F4A] transition-colors hover:text-brand-700 dark:text-[#D7E4DD]"
                  >
                    <Phone className="h-4 w-4 text-brand-600" aria-hidden />
                    {supportPhone}
                    <span className="ml-1 text-xs text-[#7A8783] dark:text-[#8FA79B]">(24x7 support)</span>
                  </a>
                  <Link
                    href="/search"
                    onClick={() => setOpen(false)}
                    className="btn-accent mt-2 w-full justify-center rounded-full py-3 shadow-[0_10px_24px_rgba(242,169,59,0.45)]"
                  >
                    <MapPin className="h-4 w-4" aria-hidden />
                    Book a cab
                  </Link>
                </motion.div>
              </motion.nav>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
      <AuthModal open={authOpen} onClose={() => setAuthOpen(false)} />
    </div>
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
