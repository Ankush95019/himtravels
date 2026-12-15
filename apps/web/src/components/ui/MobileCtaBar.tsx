'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import { MapPin, Phone } from 'lucide-react';
import { api } from '@/lib/api';

/**
 * Mobile sticky bottom action bar (Call + Book) that slides up after
 * the user scrolls past the hero. Hidden on admin/driver/search flows
 * and on desktop (lg+). Respects prefers-reduced-motion.
 */
export function MobileCtaBar() {
  const [show, setShow] = useState(false);
  const [maintenance, setMaintenance] = useState(false);

  useEffect(() => {
    let alive = true;
    api
      .getPublicSettings()
      .then((r: any) => { if (alive && r?.data) setMaintenance(!!r.data.maintenanceMode); })
      .catch(() => { /* fail-open */ });
    return () => { alive = false; };
  }, []);
  const reduce = useReducedMotion();
  const pathname = usePathname() || '';

  useEffect(() => {
    const onScroll = () => setShow(window.scrollY > 520);
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  const hidden =
    maintenance || pathname.startsWith('/admin') || pathname.startsWith('/driver') || pathname === '/search';

  return (
    <AnimatePresence>
      {show && !hidden ? (
        <motion.div
          initial={{ y: reduce ? 0 : 72, opacity: 0 }}
          animate={{ y: 0, opacity: 1 }}
          exit={{ y: reduce ? 0 : 72, opacity: 0 }}
          transition={{ type: 'spring', stiffness: 320, damping: 30 }}
          className="pointer-events-none fixed inset-x-0 bottom-0 z-40 px-4 pb-[max(0.9rem,env(safe-area-inset-bottom))] lg:hidden"
        >
          <div className="pointer-events-auto flex gap-2 rounded-2xl border border-white/60 bg-white/85 p-2 shadow-[0_18px_50px_rgba(16,40,30,0.22)] backdrop-blur-xl">
            <a
              href="tel:+919800000000"
              className="inline-flex flex-1 items-center justify-center gap-2 rounded-xl border border-[#D8D3C9] bg-white px-4 py-3 text-sm font-semibold text-ink-900 transition-all active:scale-[0.98]"
            >
              <Phone className="h-4 w-4 text-brand-600" aria-hidden />
              Call us
            </a>
            <Link
              href="/search"
              className="btn-primary flex-[1.3] active:scale-[0.98]"
            >
              <MapPin className="h-4 w-4" aria-hidden />
              Book a cab
            </Link>
          </div>
        </motion.div>
      ) : null}
    </AnimatePresence>
  );
}
