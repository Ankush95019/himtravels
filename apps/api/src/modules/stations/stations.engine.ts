/**
 * Stations (pickup/drop locations) — pure helpers, unit-tested.
 * Admins manage these from Admin → Stations; active stations feed
 * the public search dropdowns via GET /v1/locations.
 */

export type StationType = 'CITY' | 'AIRPORT' | 'RAILWAY' | 'BUS_STAND' | 'LANDMARK';

export interface Station {
  id: string;
  name: string;
  city: string;
  state: string;
  type: StationType;
  lat: number;
  lng: number;
  popular: boolean;
  active: boolean;
}

export const STATION_TYPES: StationType[] = ['CITY', 'AIRPORT', 'RAILWAY', 'BUS_STAND', 'LANDMARK'];

export function slugifyStationId(input: string): string {
  const slug = String(input || '')
    .toLowerCase()
    .normalize('NFKD')
    .replace(/[̀-ͯ]/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 48)
    .replace(/-+$/g, '');
  return slug || 'station';
}

export function isValidStationId(id: string): boolean {
  return /^[a-z0-9][a-z0-9-]*$/.test(id) && id.length <= 48;
}

function cleanString(v: any, limit: number): string | undefined {
  if (typeof v !== 'string') return undefined;
  const t = v.trim().slice(0, limit);
  return t.length ? t : undefined;
}

function cleanCoord(v: any): number | undefined {
  const n = Number(v);
  return Number.isFinite(n) ? Math.round(n * 10000) / 10000 : undefined;
}

/**
 * Whitelist-sanitize a create/update payload.
 * partial=true (updates): only provided fields are returned.
 * partial=false (creates): sensible defaults are filled in.
 */
export function sanitizeStationInput(
  body: any,
  partial = false,
): Partial<Station> & { id?: string } {
  const b = body && typeof body === 'object' ? body : {};
  const out: Partial<Station> & { id?: string } = {};

  const name = cleanString(b.name, 80);
  const city = cleanString(b.city, 60);
  const state = cleanString(b.state, 60);

  if (!partial) {
    out.name = name || '';
    out.city = city || name || '';
    out.state = state || 'Himachal Pradesh';
    out.type = STATION_TYPES.includes(b.type) ? b.type : 'CITY';
    out.lat = cleanCoord(b.lat) ?? 0;
    out.lng = cleanCoord(b.lng) ?? 0;
    out.popular = b.popular === true;
    out.active = b.active !== false;
  } else {
    if (name !== undefined) out.name = name;
    if (city !== undefined) out.city = city;
    if (state !== undefined) out.state = state;
    if (STATION_TYPES.includes(b.type)) out.type = b.type;
    const lat = cleanCoord(b.lat);
    if (lat !== undefined) out.lat = lat;
    const lng = cleanCoord(b.lng);
    if (lng !== undefined) out.lng = lng;
    if (typeof b.popular === 'boolean') out.popular = b.popular;
    if (typeof b.active === 'boolean') out.active = b.active;
  }

  if (typeof b.id === 'string' && b.id.trim()) out.id = b.id.trim();
  return out;
}
