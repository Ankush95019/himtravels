/**
 * Site-wide control settings (pure helpers — unit-tested without Nest).
 * These are the master switches the admin uses to run the whole site:
 * maintenance mode, pausing bookings, the announcement bar, support
 * contacts, and the platform commission percentage used by analytics.
 */

export interface SiteSettings {
  maintenanceMode: boolean;
  bookingsOpen: boolean;
  announcementEnabled: boolean;
  announcementText: string;
  supportPhone: string;
  supportEmail: string;
  commissionPercent: number;
  platformName: string;
  updatedAt: string;
}

export type SiteSettingsPatch = Partial<Omit<SiteSettings, 'updatedAt'>>;

export const DEFAULT_SETTINGS: Omit<SiteSettings, 'updatedAt'> = {
  maintenanceMode: false,
  bookingsOpen: true,
  announcementEnabled: false,
  announcementText: 'Price-locked fares on Chandigarh ↔ Himachal routes — no hidden charges, ever.',
  supportPhone: '+91 98000 00000',
  supportEmail: 'hello@giricab.in',
  commissionPercent: 12,
  platformName: 'GiriCab',
};

const BOOL_KEYS: (keyof SiteSettingsPatch)[] = ['maintenanceMode', 'bookingsOpen', 'announcementEnabled'];

const STRING_LIMITS: Record<string, number> = {
  announcementText: 180,
  supportPhone: 24,
  supportEmail: 80,
  platformName: 40,
};

export function clampCommissionPct(v: any): number | null {
  const n = Number(v);
  if (!Number.isFinite(n)) return null;
  return Math.round(Math.min(40, Math.max(0, n)) * 10) / 10;
}

/** Whitelist + clamp an admin PATCH body; unknown keys are dropped. */
export function sanitizeSettingsPatch(body: any): SiteSettingsPatch {
  const out: SiteSettingsPatch = {};
  if (!body || typeof body !== 'object') return out;
  for (const key of BOOL_KEYS) {
    if (typeof body[key] === 'boolean') (out as any)[key] = body[key];
  }
  for (const [key, limit] of Object.entries(STRING_LIMITS)) {
    if (typeof body[key] === 'string') {
      (out as any)[key] = body[key].trim().slice(0, limit);
    }
  }
  if (body.commissionPercent !== undefined) {
    const pct = clampCommissionPct(body.commissionPercent);
    if (pct !== null) out.commissionPercent = pct;
  }
  return out;
}

/** Public-safe subset (no commission internals beyond what the site shows). */
export function toPublicSettings(s: SiteSettings) {
  return {
    maintenanceMode: s.maintenanceMode,
    bookingsOpen: s.bookingsOpen,
    announcementEnabled: s.announcementEnabled,
    announcementText: s.announcementEnabled ? s.announcementText : '',
    supportPhone: s.supportPhone,
    supportEmail: s.supportEmail,
    platformName: s.platformName,
    updatedAt: s.updatedAt,
  };
}
