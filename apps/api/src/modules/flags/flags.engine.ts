/**
 * Feature flags (Phase 5 scale) — pure evaluation.
 *
 * A flag has three gates, checked in order:
 *  1. master switch (`enabled`) — the kill switch;
 *  2. audience — ALL | ADMINS | DRIVERS | CUSTOMERS;
 *  3. rollout percentage — stable bucketing of a subject (phone key)
 *     via FNV-1a, so the same user always lands in the same bucket.
 * Unknown flags evaluate to OFF (fail-closed on the API side).
 */

export type FlagAudience = 'ALL' | 'ADMINS' | 'DRIVERS' | 'CUSTOMERS';

export interface FeatureFlag {
  key: string;
  description: string;
  enabled: boolean;
  rolloutPct: number;
  audience: FlagAudience;
  updatedAt: string;
}

export interface FlagContext {
  /** Stable subject id, typically the normalized phone key. */
  subject?: string;
  role?: string;
}

export const FLAG_AUDIENCES: FlagAudience[] = ['ALL', 'ADMINS', 'DRIVERS', 'CUSTOMERS'];

/** FNV-1a 32-bit hash → unsigned int. Same family as the trip-OTP hash. */
export function fnv1a(input: string): number {
  let hash = 0x811c9dc5;
  for (let i = 0; i < input.length; i++) {
    hash ^= input.charCodeAt(i);
    hash = Math.imul(hash, 0x01000193) >>> 0;
  }
  return hash >>> 0;
}

/** Deterministic 0–99 bucket for a (flag, subject) pair. */
export function flagBucket(key: string, subject: string): number {
  return fnv1a(`${key}:${subject}`) % 100;
}

function audienceOk(audience: FlagAudience, ctx: FlagContext): boolean {
  switch (audience) {
    case 'ALL':
      return true;
    case 'ADMINS':
      return ctx.role === 'ADMIN' || ctx.role === 'OPS';
    case 'DRIVERS':
      return ctx.role === 'DRIVER';
    case 'CUSTOMERS':
      return ctx.role === 'CUSTOMER' || !!ctx.subject;
    default:
      return false;
  }
}

export function evaluateFlag(
  flag: FeatureFlag | undefined,
  ctx: FlagContext = {},
): { enabled: boolean; reason: string } {
  if (!flag) return { enabled: false, reason: 'unknown flag' };
  if (!flag.enabled) return { enabled: false, reason: 'flag disabled' };
  if (!audienceOk(flag.audience, ctx)) return { enabled: false, reason: 'audience mismatch' };
  const pct = Math.min(100, Math.max(0, Math.floor(flag.rolloutPct || 0)));
  if (pct >= 100) return { enabled: true, reason: 'full rollout' };
  if (pct <= 0) return { enabled: false, reason: 'zero rollout' };
  const subject = (ctx.subject || '').trim();
  if (!subject) return { enabled: false, reason: 'subject required for partial rollout' };
  const bucket = flagBucket(flag.key, subject);
  return bucket < pct
    ? { enabled: true, reason: `in rollout bucket ${bucket}` }
    : { enabled: false, reason: `outside rollout bucket ${bucket}` };
}

export function clampRollout(pct: any): number {
  const n = Number(pct);
  if (!Number.isFinite(n)) return 0;
  return Math.min(100, Math.max(0, Math.floor(n)));
}

export function normalizeFlagKey(key: string): string {
  return String(key || '')
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9_]+/g, '_')
    .replace(/^_+|_+$/g, '');
}
