'use client';

import Link from 'next/link';
import { useState } from 'react';
import { Menu, X, Phone, MapPin, ChevronRight, Moon, Sun, Globe } from 'lucide-react';
import { useLang, type Lang } from '@/lib/i18n';
import { useEffect } from 'react';
import { cn } from '@/lib/utils';
import { motion, useScroll, useSpring } from 'framer-motion';
import { api } from '@/lib/api';

const navLinks: { href: string; key: string; flag?: string }[] = [
  { href: '/routes', key: 'routes' },
  { href: '/empty-leg-deals', key: 'deals', flag: 'empty_leg_deals' },
  { href: '/road-status', key: 'road' },
  { href: '/seat-sharing', key: 'seats', flag: 'seat_sharing' },
  { href: '/care-ride', key: 'care', flag: 'care_ride' },
  { href: '/my-bookings', key: 'bookings' },
  { href: '/support', key: 'support' },
];

export function Header() {
  const [open, setOpen] = useState(false);
  const [flags, setFlags] = useState<Record<string, boolean> | null>(null);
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
  const visibleLinks = navLinks.filter((l) => !l.flag || flags === null || flags[l.flag] !== false);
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

  return (
    <header className={`sticky top-0 z-50 border-b border-[#E8E3DA]/80 bg-[#FCFAF7]/90 backdrop-blur-xl transition-shadow duration-300 ${scrolled ? 'shadow-[0_10px_36px_rgba(18,40,32,0.10)]' : ''}`}>
      <div className="absolute inset-x-0 top-0 h-[2px] bg-gradient-to-r from-brand-600 via-saffron-400 to-coral-400" />
      <motion.div
        aria-hidden="true"
        className="absolute inset-x-0 bottom-0 h-[2px] origin-left bg-gradient-to-r from-brand-500 via-saffron-400 to-coral-400"
        style={{ scaleX: progress }}
      />
      <div className="container-page flex h-[72px] items-center justify-between gap-4">
        <Link href="/" className="group flex items-center gap-2.5" aria-label="GiriCab home">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-brand-600 text-white shadow-sm transition-transform group-hover:scale-[1.02]">
            <MountainLogo />
          </div>
          <div className="flex flex-col leading-none">
            <span className="font-display text-[22px] font-semibold tracking-tight text-brand-800">
              Giri<span className="text-saffron-500">Cab</span>
            </span>
            <span className="mt-0.5 text-[10px] font-semibold uppercase tracking-[0.22em] text-[#6B7C76]">
              Hill rides, done right
            </span>
          </div>
        </Link>

        <nav className="hidden items-center gap-1 lg:flex" aria-label="Primary">
          {visibleLinks.map((link) => (
            <Link
              key={link.href}
              href={link.href}
              className="rounded-lg px-3.5 py-2 text-sm font-medium text-[#4D5F59] transition-colors hover:bg-brand-50 hover:text-brand-700"
            >
              {t(link.key)}
            </Link>
          ))}
        </nav>

        <div className="hidden items-center gap-3 lg:flex">
          <label className="sr-only" htmlFor="lang-select">Language</label>
          <Globe className="h-4 w-4 text-[#6B7C76]" aria-hidden />
          <select id="lang-select" aria-label="Language" value={lang} onChange={(e) => setLang(e.target.value as Lang)} className="rounded-lg border border-[#E8E3DA] bg-white px-2 py-1.5 text-sm">
            <option value="en">EN</option><option value="hi">हिंदी</option><option value="pa">ਪੰਜਾਬੀ</option>
          </select>
          <button type="button" onClick={toggleDark} aria-label={dark ? 'Switch to light mode' : 'Switch to dark mode'} className="flex h-9 w-9 items-center justify-center rounded-lg border border-[#E8E3DA] bg-white text-[#4D5F59] hover:text-brand-700">{dark ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}</button>
          <a
            href="tel:+919800000000"
            className="flex items-center gap-2 rounded-lg px-2 py-2 text-sm font-medium text-[#4D5F59] transition-colors hover:text-brand-700"
          >
            <Phone className="h-4 w-4 text-brand-600" />
            <span className="hidden xl:inline">+91 98000 00000</span>
          </a>
          <Link href="/search" className="btn-primary">
            <MapPin className="h-4 w-4" />
            {t('book')}
          </Link>
        </div>

        <button
          type="button"
          className="inline-flex h-10 w-10 items-center justify-center rounded-lg border border-[#D8D3C9] bg-white text-ink-900 lg:hidden"
          aria-label={open ? 'Close menu' : 'Open menu'}
          aria-expanded={open}
          onClick={() => setOpen((v) => !v)}
        >
          {open ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
        </button>
      </div>

      {/* Mobile menu */}
      <div
        className={cn(
          'border-t border-[#E6E2DA] bg-[#FBFAF7] lg:hidden',
          open ? 'block' : 'hidden'
        )}
      >
        <nav className="container-page flex flex-col gap-1 py-4" aria-label="Mobile">
          {visibleLinks.map((link) => (
            <Link
              key={link.href}
              href={link.href}
              onClick={() => setOpen(false)}
              className="flex items-center justify-between rounded-lg px-3 py-3 text-sm font-medium text-[#3E4F4A] hover:bg-brand-50 hover:text-brand-700"
            >
              {t(link.key)}
              <ChevronRight className="h-4 w-4 text-[#A0ACA8]" />
            </Link>
          ))}
          <div className="mt-3 flex flex-col gap-2 border-t border-[#E6E2DA] pt-4">
            <a
              href="tel:+919800000000"
              className="flex items-center gap-2 rounded-lg px-3 py-2 text-sm font-medium text-[#3E4F4A]"
            >
              <Phone className="h-4 w-4 text-brand-600" />
              +91 98000 00000
              <span className="ml-1 text-xs text-[#7A8783]">(24x7 support)</span>
            </a>
            <Link href="/search" onClick={() => setOpen(false)} className="btn-primary w-full justify-center">
              <MapPin className="h-4 w-4" />
              Book a cab
            </Link>
          </div>
        </nav>
      </div>
    </header>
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
