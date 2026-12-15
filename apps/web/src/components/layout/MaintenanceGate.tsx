'use client';

import { useEffect, useState, type ReactNode } from 'react';
import { usePathname } from 'next/navigation';
import { Mail, Mountain, Phone, Wrench } from 'lucide-react';
import { api } from '@/lib/api';

/**
 * Site-wide maintenance gate controlled from Admin → Site settings.
 * When maintenanceMode is ON (public settings), public pages show a
 * friendly pit-stop screen instead of content. Admin and driver
 * flows stay reachable. Fail-open: defaults to the normal site.
 */
export function MaintenanceGate({ children }: { children: ReactNode }) {
  const pathname = usePathname() || '';
  const [on, setOn] = useState(false);
  const [phone, setPhone] = useState('+91 98000 00000');
  const [email, setEmail] = useState('hello@giricab.in');

  useEffect(() => {
    let alive = true;
    api
      .getPublicSettings()
      .then((r: any) => {
        if (!alive || !r?.data) return;
        setOn(!!r.data.maintenanceMode);
        if (typeof r.data.supportPhone === 'string' && r.data.supportPhone.trim()) setPhone(r.data.supportPhone);
        if (typeof r.data.supportEmail === 'string' && r.data.supportEmail.trim()) setEmail(r.data.supportEmail);
      })
      .catch(() => { /* fail-open */ });
    return () => { alive = false; };
  }, []);

  const exempt = pathname.startsWith('/admin') || pathname.startsWith('/driver');

  if (on && !exempt) {
    return (
      <div className="relative overflow-hidden">
        <div className="pointer-events-none absolute -top-24 right-[-6rem] h-80 w-80 rounded-full bg-saffron-200/40 blur-3xl" aria-hidden />
        <div className="pointer-events-none absolute -bottom-24 left-[-6rem] h-80 w-80 rounded-full bg-brand-200/40 blur-3xl" aria-hidden />
        <div className="container-page relative flex min-h-[60vh] items-center justify-center py-16">
          <div className="card w-full max-w-lg p-8 text-center shadow-lift sm:p-10">
            <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-3xl bg-gradient-to-br from-brand-500 to-brand-700 text-white shadow-glow-brand">
              <Mountain className="h-8 w-8" aria-hidden />
            </div>
            <p className="mt-5 inline-flex items-center gap-1.5 rounded-full bg-amber-50 px-3 py-1 text-xs font-semibold text-amber-800 ring-1 ring-amber-100 dark:bg-amber-500/10 dark:text-amber-200">
              <Wrench className="h-3.5 w-3.5" aria-hidden /> Scheduled maintenance
            </p>
            <h1 className="mt-4 font-display text-3xl font-semibold tracking-tight text-ink-950">
              We’re doing a quick pit-stop
            </h1>
            <p className="mt-3 text-sm leading-6 text-[#5A6A66]">
              GiriCab bookings are briefly paused while we tune things up. We’ll be back on the road in a few minutes — thanks for your patience.
            </p>
            <div className="mt-6 flex flex-col justify-center gap-2 sm:flex-row">
              <a href={`tel:${phone.replace(/[^+\d]/g, '')}`} className="btn-primary justify-center">
                <Phone className="h-4 w-4" aria-hidden /> {phone}
              </a>
              <a href={`mailto:${email}`} className="btn-secondary justify-center">
                <Mail className="h-4 w-4 text-brand-600" aria-hidden /> {email}
              </a>
            </div>
            <p className="mt-5 text-xs text-[#7A8783]">
              Already booked? Your driver details and trip updates stay available on SMS/WhatsApp.
            </p>
          </div>
        </div>
      </div>
    );
  }

  return <>{children}</>;
}
