'use client';

import { useEffect, useRef } from 'react';
import 'leaflet/dist/leaflet.css';

export interface MapPlace {
  name: string;
  lat: number;
  lng: number;
}

/** Gentle arc between two points so the line feels like a road, not a ruler. */
function curvePoints(a: [number, number], b: [number, number], n = 48): [number, number][] {
  const mx = (a[0] + b[0]) / 2;
  const my = (a[1] + b[1]) / 2;
  const dx = b[0] - a[0];
  const dy = b[1] - a[1];
  const len = Math.hypot(dx, dy) || 1;
  const off = len * 0.08;
  const cx = mx - (dy / len) * off;
  const cy = my + (dx / len) * off;
  const pts: [number, number][] = [];
  for (let i = 0; i <= n; i++) {
    const t = i / n;
    const u = 1 - t;
    pts.push([u * u * a[0] + 2 * u * t * cx + t * t * b[0], u * u * a[1] + 2 * u * t * cy + t * t * b[1]]);
  }
  return pts;
}

/**
 * Lightweight OpenStreetMap route preview (no API key, no tracking beyond
 * standard map tiles). Renders nothing but a sized box until mounted, so it
 * is SSR-safe. Scroll-wheel zoom is disabled so the page keeps scrolling.
 */
export function RouteMap({ from, to, className = '' }: { from: MapPlace; to: MapPlace; className?: string }) {
  const ref = useRef<HTMLDivElement>(null);
  const mapRef = useRef<any>(null);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      if (!ref.current || mapRef.current) return;
      const L = (await import('leaflet')).default;
      if (cancelled || !ref.current || mapRef.current) return;
      const a: [number, number] = [from.lat, from.lng];
      const b: [number, number] = [to.lat, to.lng];
      const map = L.map(ref.current, {
        scrollWheelZoom: false,
        zoomControl: false,
        attributionControl: true,
      });
      mapRef.current = map;
      L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', {
        maxZoom: 18,
        attribution: '&copy; <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener noreferrer">OpenStreetMap</a>',
      }).addTo(map);

      const dark = document.documentElement.classList.contains('dark');
      const line = L.polyline(curvePoints(a, b), {
        color: dark ? '#F2A93B' : '#1E6A50',
        weight: 3.5,
        opacity: 0.9,
        lineJoin: 'round',
      }).addTo(map);

      const pin = (pos: [number, number], label: string, bg: string) => {
        L.circleMarker(pos, { radius: 6, color: '#fff', weight: 2.5, fillColor: bg, fillOpacity: 1 }).addTo(map);
        L.marker(pos, {
          interactive: false,
          icon: L.divIcon({
            className: 'giricab-pin',
            iconSize: [0, 0],
            html: `<span style="display:inline-flex;align-items:center;gap:5px;background:${bg};color:#fff;font:600 10px/1 system-ui,sans-serif;padding:4px 8px;border-radius:999px;box-shadow:0 2px 8px rgba(0,0,0,.35);white-space:nowrap;transform:translate(-50%,-190%)"><span style="width:6px;height:6px;border-radius:50%;background:#fff;display:block"></span>${label}</span>`,
          }),
        }).addTo(map);
      };
      pin(a, from.name, '#1E6A50');
      pin(b, to.name, '#C2710C');

      map.fitBounds(line.getBounds(), { padding: [40, 40] });
      setTimeout(() => { try { map.invalidateSize(); } catch { /* noop */ } }, 350);
    })();
    return () => {
      cancelled = true;
      try { mapRef.current?.remove(); } catch { /* noop */ }
      mapRef.current = null;
    };
  }, [from.lat, from.lng, to.lat, to.lng, from.name, to.name]);

  return (
    <div
      ref={ref}
      className={className}
      style={{ minHeight: 180 }}
      role="img"
      aria-label={`Map preview of route from ${from.name} to ${to.name}`}
    />
  );
}
