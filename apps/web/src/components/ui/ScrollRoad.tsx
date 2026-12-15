'use client';

import { useRef } from 'react';
import { motion, useScroll, useSpring, useTransform } from 'framer-motion';

const ROAD_D = 'M20 150 C240 60 420 190 640 110 C860 30 1020 130 1180 84';

function MiniCar() {
  return (
    <svg width="64" height="38" viewBox="0 0 64 38" fill="none" aria-hidden="true" className="drop-shadow-[0_6px_10px_rgba(20,69,53,0.35)]">
      <ellipse cx="32" cy="33" rx="24" ry="3.5" fill="rgba(10,30,20,0.18)" />
      <rect x="4" y="16" width="56" height="13" rx="5" fill="#144535" />
      <rect x="17" y="7" width="29" height="12" rx="4.5" fill="#1E6A50" />
      <rect x="20.5" y="9.5" width="22" height="6.5" rx="2" fill="#BFE3F2" opacity="0.95" />
      <rect x="29" y="3.5" width="7" height="4" rx="1.2" fill="#F2A93B" />
      <circle cx="17" cy="29" r="5" fill="#22302A" />
      <circle cx="47" cy="29" r="5" fill="#22302A" />
      <circle cx="17" cy="29" r="2" fill="#C8D4CE" />
      <circle cx="47" cy="29" r="2" fill="#C8D4CE" />
      <rect x="57" y="19" width="4" height="4" rx="1.5" fill="#FFD98A" />
    </svg>
  );
}

/**
 * Scroll-driven "journey road": as the visitor scrolls, a little cab climbs
 * the winding hill road and the road draws itself in. Purely decorative —
 * disabled entirely for reduced-motion users.
 */
export function ScrollRoad() {
  const ref = useRef<HTMLDivElement>(null);
  const { scrollYProgress } = useScroll({ target: ref, offset: ['start end', 'end start'] });
  const smooth = useSpring(scrollYProgress, { stiffness: 90, damping: 24, mass: 0.4 });
  const draw = useTransform(smooth, [0.05, 0.9], [0, 1]);
  const left = useTransform(smooth, [0, 1], ['2%', '96%']);
  const top = useTransform(
    smooth,
    [0, 0.2, 0.35, 0.53, 0.72, 0.85, 1],
    ['64%', '29%', '82%', '52%', '18%', '55%', '42%'],
  );

  return (
    <div ref={ref} className="relative overflow-hidden py-12 sm:py-16">
      <div className="container-page relative">
        <p className="text-center font-display text-xl font-semibold text-ink-950 sm:text-2xl">
          Your journey, <span className="text-brand-600">start to summit</span>
        </p>
        <div className="relative mt-9 h-48 sm:h-56" aria-hidden="true">
          <svg className="absolute inset-0 h-full w-full" viewBox="0 0 1200 220" preserveAspectRatio="none" fill="none">
            <path d={ROAD_D} stroke="#DCE5DF" strokeWidth="15" strokeLinecap="round" />
            <motion.path d={ROAD_D} stroke="#1E6A50" strokeWidth="15" strokeLinecap="round" style={{ pathLength: draw, opacity: 0.22 }} />
            <path d={ROAD_D} stroke="#F2A93B" strokeWidth="2.5" strokeDasharray="10 13" strokeLinecap="round" opacity="0.85" />
          </svg>
          <span className="absolute left-[2%] top-[64%] h-3.5 w-3.5 -translate-x-1/2 -translate-y-1/2 rounded-full bg-brand-600 ring-4 ring-brand-100" />
          <span className="absolute left-[97%] top-[42%] h-3.5 w-3.5 -translate-x-1/2 -translate-y-1/2 rounded-full bg-saffron-500 ring-4 ring-saffron-200/70" />
          <motion.div className="absolute z-10 -translate-x-1/2 -translate-y-1/2" style={{ left, top }}>
            <MiniCar />
          </motion.div>
        </div>
        <p className="mt-1 text-center text-xs text-[#7A8783]">Keep scrolling — the cab climbs with you</p>
      </div>
    </div>
  );
}
