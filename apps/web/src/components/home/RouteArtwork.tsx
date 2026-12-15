'use client';

/**
 * RouteArtwork — layered scenic SVG used on popular-route cards.
 * Deterministic per-route variation (ridges, sun position) seeded from
 * the from/to names, so every card gets its own little landscape.
 * Motion (cloud drift, road dashes, cab bob) lives in globals.css
 * under .art-* and respects prefers-reduced-motion.
 */

import { useEffect, useRef } from 'react';

function hashSeed(s: string): number {
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return Math.abs(h);
}

function rand(seed: number) {
  let t = seed + 0x6d2b79f5;
  return () => {
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function ridge(seed: number, baseY: number, amp: number, width = 400) {
  const r = rand(seed);
  const pts: [number, number][] = [];
  const peaks: [number, number][] = [];
  const steps = 9;
  for (let i = 0; i <= steps; i++) {
    const x = (width / steps) * i;
    const y = baseY - r() * amp;
    pts.push([x, y]);
    if (i > 0 && i < steps && y < pts[i - 1][1] && y < baseY - amp * 0.55) peaks.push([x, y]);
  }
  const d = pts.map(([x, y], i) => `${i === 0 ? 'M' : 'L'}${x.toFixed(0)} ${y.toFixed(0)}`).join(' ') + ` V200 H0 Z`;
  return { d, peaks };
}

function Pine({ x, y, s = 1, tone = '#2F5D47' }: { x: number; y: number; s?: number; tone?: string }) {
  return (
    <g transform={`translate(${x} ${y}) scale(${s})`}>
      <rect x="-1.2" y="-3" width="2.4" height="4" rx="1" fill="#7A5A42" />
      <path d="M0 -16 L5.5 -6 H-5.5 Z" fill={tone} />
      <path d="M0 -11 L6.5 -1 H-6.5 Z" fill={tone} opacity="0.92" />
      <path d="M0 -6 L7 4 H-7 Z" fill={tone} opacity="0.85" />
    </g>
  );
}

export function RouteArtwork({ from, to }: { from: string; to: string }) {
  const svgRef = useRef<SVGSVGElement>(null);
  useEffect(() => {
    if (typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      svgRef.current?.pauseAnimations();
    }
  }, []);
  const seed = hashSeed(`${from}->${to}`);
  const r = rand(seed + 7);
  const far = ridge(seed, 118, 55);
  const mid = ridge(seed + 101, 148, 42);

  const sunX = 60 + r() * 280;
  const sunY = 34 + r() * 22;
  const gid = `ra-${(seed % 99999).toString(36)}`;
  const cabBegin = `-${((seed % 110) / 10).toFixed(1)}s`;

  const pines: { x: number; y: number; s: number; tone: string }[] = [
    { x: 26 + r() * 60, y: 168, s: 1.5, tone: '#2F5D47' },
    { x: 300 + r() * 70, y: 166, s: 1.25, tone: '#3E7A5C' },
    { x: 180 + r() * 60, y: 176, s: 0.95, tone: '#2F5D47' },
    { x: 96 + r() * 40, y: 160, s: 0.8, tone: '#3E7A5C' },
    { x: 356, y: 158, s: 0.75, tone: '#2F5D47' },
  ];

  return (
    <div className="absolute inset-0 overflow-hidden transition-transform duration-700 ease-out group-hover:scale-[1.05]">
      <svg ref={svgRef} className="absolute inset-0 h-full w-full" viewBox="0 0 400 200" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
        <defs>
          <linearGradient id={`${gid}-sky`} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#FFE9C4" />
            <stop offset="45%" stopColor="#FFF3DE" />
            <stop offset="100%" stopColor="#E4F1E6" />
          </linearGradient>
          <radialGradient id={`${gid}-sun`} cx="0.5" cy="0.5" r="0.5">
            <stop offset="0%" stopColor="#FFD98A" />
            <stop offset="55%" stopColor="#F7BE5F" />
            <stop offset="100%" stopColor="#F2A93B" stopOpacity="0" />
          </radialGradient>
          <linearGradient id={`${gid}-near`} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#55856A" />
            <stop offset="100%" stopColor="#2C5540" />
          </linearGradient>
        </defs>

        <rect width="400" height="200" fill={`url(#${gid}-sky)`} />

        {/* Sun + halo */}
        <circle cx={sunX} cy={sunY} r="34" fill={`url(#${gid}-sun)`} opacity="0.85" />
        <circle cx={sunX} cy={sunY} r="12" fill="#FFCE73" />

        {/* Clouds */}
        <g className="art-cloud" opacity="0.85">
          <ellipse cx="70" cy="42" rx="26" ry="9" fill="#fff" />
          <ellipse cx="92" cy="36" rx="18" ry="8" fill="#fff" />
        </g>
        <g className="art-cloud-slow" opacity="0.65">
          <ellipse cx="318" cy="58" rx="32" ry="10" fill="#fff" />
          <ellipse cx="344" cy="51" rx="20" ry="8" fill="#fff" />
        </g>

        {/* Birds flying across the sky — SMIL translate + wing-flap path morph */}
        {[
          { y1: 40, y2: 30, dur: '26s', begin: '-6s', scale: 1, opacity: 0.6 },
          { y1: 60, y2: 68, dur: '33s', begin: '-19s', scale: 0.78, opacity: 0.5 },
          { y1: 24, y2: 18, dur: '39s', begin: '-27s', scale: 0.58, opacity: 0.42 },
        ].map((b, i) => (
          <g key={i} opacity={b.opacity}>
            <animateTransform attributeName="transform" type="translate" from={`-34 ${b.y1}`} to={`434 ${b.y2}`} dur={b.dur} begin={b.begin} repeatCount="indefinite" />
            <g transform={`scale(${b.scale})`}>
              <g>
                <animateTransform attributeName="transform" type="translate" values="0 0;0 -3;0 0" dur="1.7s" begin={`${i * -0.4}s`} repeatCount="indefinite" />
                <path d="M0 0 Q4 -5 8 0 Q12 -5 16 0" stroke="#33544A" strokeWidth="1.7" fill="none" strokeLinecap="round">
                  <animate attributeName="d" dur="0.55s" begin={`${i * -0.18}s`} repeatCount="indefinite" values="M0 0 Q4 -5 8 0 Q12 -5 16 0;M0 0 Q4 3.5 8 0 Q12 3.5 16 0;M0 0 Q4 -5 8 0 Q12 -5 16 0" />
                </path>
              </g>
            </g>
          </g>
        ))}

        {/* Far ridge + snow caps */}
        <g className="art-layer-far">
        <path d={far.d} fill="#9DB8A6" opacity="0.6" />
        {far.peaks.slice(0, 4).map(([x, y], i) => (
          <path key={i} d={`M${x - 7} ${y + 9} L${x} ${y} L${x + 7} ${y + 9} L${x + 2} ${y + 6} L${x - 2} ${y + 8} Z`} fill="#FDFEFB" opacity="0.95" />
        ))}

        </g>
        {/* Mid ridge */}
        <path className="art-layer-mid" d={mid.d} fill="#6E8F7C" opacity="0.85" />

        <g className="art-layer-near">
        {/* Near meadow */}
        <path d="M0 158 C70 146 130 162 200 152 C270 142 330 158 400 148 V200 H0 Z" fill={`url(#${gid}-near)`} />

        {/* Winding road */}
        <path d="M-6 196 C90 176 150 186 214 168 C278 150 336 158 406 140" fill="none" stroke="rgba(10,30,20,0.18)" strokeWidth="15" strokeLinecap="round" transform="translate(0 2)" />
        <path d="M-6 196 C90 176 150 186 214 168 C278 150 336 158 406 140" fill="none" stroke="#EDF1EA" strokeWidth="12" strokeLinecap="round" />
        <path className="art-road-dashes" d="M-6 196 C90 176 150 186 214 168 C278 150 336 158 406 140" fill="none" stroke="#F2A93B" strokeWidth="2.4" strokeDasharray="9 8" strokeLinecap="round" />

        {/* Cab driving the winding road (SMIL motion path, loops with a seeded offset) */}
        <g>
          <animateMotion dur="12s" begin={cabBegin} repeatCount="indefinite" rotate="auto" path="M-6 196 C90 176 150 186 214 168 C278 150 336 158 406 140" />
          <g transform="translate(-15 -13)">
            <g className="art-cab">
              <ellipse cx="15" cy="14.5" rx="18" ry="3" fill="rgba(10,30,20,0.25)" />
              <rect x="0" y="1" width="30" height="9" rx="3.5" fill="#144535" />
              <rect x="7" y="-5" width="15" height="7.5" rx="3" fill="#1E6A50" />
              <rect x="9" y="-3.6" width="11" height="4.2" rx="1.5" fill="#BFE3F2" opacity="0.9" />
              <rect x="12" y="-8" width="6" height="3.2" rx="1" fill="#F2A93B" />
              <g transform="translate(6.5 10.5)"><g className="art-wheel"><circle r="3.4" fill="#22302A" /><path d="M-2.4 0H2.4M0 -2.4V2.4" stroke="#C8D4CE" strokeWidth="1.3" /><circle r="1.1" fill="#C8D4CE" /></g></g>
              <g transform="translate(23.5 10.5)"><g className="art-wheel"><circle r="3.4" fill="#22302A" /><path d="M-2.4 0H2.4M0 -2.4V2.4" stroke="#C8D4CE" strokeWidth="1.3" /><circle r="1.1" fill="#C8D4CE" /></g></g>
            </g>
          </g>
        </g>

        {/* Pines */}
        {pines.map((p, i) => (
          <Pine key={i} x={p.x} y={p.y} s={p.s} tone={p.tone} />
        ))}

        {/* Start / end pins */}
        <g transform="translate(20 188)">
          <circle r="7" fill="#1E6A50" />
          <circle r="3" fill="#fff" />
        </g>
        <g transform="translate(380 146)">
          <circle r="7" fill="#F2A93B" />
          <circle r="3" fill="#fff" />
        </g>
        </g>
      </svg>

      {/* Bottom fade into card body */}
      <div className="absolute inset-x-0 bottom-0 h-10 bg-gradient-to-t from-black/[0.10] to-transparent" aria-hidden />

      <div className="absolute bottom-3 left-4 right-4 flex items-end justify-between">
        <span className="max-w-[42%] truncate rounded-full bg-white/85 px-2.5 py-1 text-[10px] font-semibold text-brand-800 shadow-sm ring-1 ring-black/5 backdrop-blur">{from}</span>
        <span className="max-w-[42%] truncate rounded-full bg-white/85 px-2.5 py-1 text-[10px] font-semibold text-[#8A5A1E] shadow-sm ring-1 ring-black/5 backdrop-blur">{to}</span>
      </div>
    </div>
  );
}
