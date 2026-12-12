'use client';

import dynamic from 'next/dynamic';
import { useEffect, useState } from 'react';

const HeroScene3D = dynamic(() => import('./HeroScene3D'), {
  ssr: false,
  loading: () => null,
});

function shouldEnable3D(): boolean {
  if (typeof window === 'undefined') return false;

  // Respect reduced motion
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return false;

  // Save-data / slow connection
  const nav = navigator as Navigator & {
    connection?: { saveData?: boolean; effectiveType?: string; addEventListener?: (t: string, cb: () => void) => void; removeEventListener?: (t: string, cb: () => void) => void };
    deviceMemory?: number;
    hardwareConcurrency?: number;
  };
  const conn = nav.connection;
  if (conn?.saveData) return false;
  if (conn?.effectiveType && ['slow-2g', '2g'].includes(conn.effectiveType)) return false;

  // Low-end device heuristics (conservative)
  const cores = nav.hardwareConcurrency ?? 4;
  const mem = nav.deviceMemory ?? 4;
  if (cores <= 2 || mem <= 2) return false;

  return true;
}

export function HeroScene() {
  const [enabled, setEnabled] = useState(false);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    const evaluate = () => setEnabled(shouldEnable3D());
    evaluate();

    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    const onChange = () => evaluate();
    mq.addEventListener?.('change', onChange);

    const nav = navigator as Navigator & { connection?: { addEventListener?: (t: string, cb: () => void) => void; removeEventListener?: (t: string, cb: () => void) => void } };
    nav.connection?.addEventListener?.('change', onChange);

    return () => {
      mq.removeEventListener?.('change', onChange);
      nav.connection?.removeEventListener?.('change', onChange);
    };
  }, []);

  useEffect(() => {
    if (!enabled) {
      setReady(false);
      return;
    }
    // Defer mounting until after first paint / idle so LCP isn't affected.
    let cancelled = false;
    const mount = () => { if (!cancelled) setReady(true); };

    const w = window as Window & {
      requestIdleCallback?: (cb: () => void, opts?: { timeout: number }) => number;
      cancelIdleCallback?: (id: number) => void;
    };

    if (typeof w.requestIdleCallback === 'function') {
      const id = w.requestIdleCallback(mount, { timeout: 1200 });
      return () => {
        cancelled = true;
        if (typeof w.cancelIdleCallback === 'function') w.cancelIdleCallback(id);
      };
    }
    const t = window.setTimeout(mount, 600);
    return () => { cancelled = true; window.clearTimeout(t); };
  }, [enabled]);

  return (
    <div className="pointer-events-none absolute inset-0" aria-hidden="true">
      {/* Static poster / fallback is the SVG landscape already in Hero.
          This layer adds the 3D scene when capable. */}
      <div
        className={`absolute inset-0 transition-opacity duration-1000 ${ready ? 'opacity-100' : 'opacity-0'}`}
      >
        {ready && <HeroScene3D />}
      </div>
      {/* Soft gradient scrim so text stays readable over 3D */}
      <div className="pointer-events-none absolute inset-0 bg-gradient-to-r from-[#FCFAF7] via-[#FCFAF7]/78 to-[#FCFAF7]/10 xl:via-[#FCFAF7]/55 xl:to-transparent" />
      <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#FCFAF7] via-transparent to-[#FFF7ED]/20" />
    </div>
  );
}
