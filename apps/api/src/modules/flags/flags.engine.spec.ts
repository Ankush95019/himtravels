import { describe, it, expect } from 'vitest';
import { clampRollout, evaluateFlag, flagBucket, normalizeFlagKey, type FeatureFlag } from './flags.engine';

const flag = (over: Partial<FeatureFlag> = {}): FeatureFlag => ({
  key: 'test_flag',
  description: 'test',
  enabled: true,
  rolloutPct: 100,
  audience: 'ALL',
  updatedAt: '2026-12-15',
  ...over,
});

describe('evaluateFlag gates', () => {
  it('unknown flag is off', () => {
    expect(evaluateFlag(undefined, { subject: '+9198' }).enabled).toBe(false);
  });
  it('master switch off wins over 100% rollout', () => {
    expect(evaluateFlag(flag({ enabled: false }), { subject: '+9198' }).enabled).toBe(false);
  });
  it('audience ADMINS only passes ADMIN/OPS roles', () => {
    const f = flag({ audience: 'ADMINS' });
    expect(evaluateFlag(f, { role: 'ADMIN' }).enabled).toBe(true);
    expect(evaluateFlag(f, { role: 'OPS' }).enabled).toBe(true);
    expect(evaluateFlag(f, { role: 'CUSTOMER', subject: '+9198' }).enabled).toBe(false);
    expect(evaluateFlag(f, {}).enabled).toBe(false);
  });
  it('audience DRIVERS passes only DRIVER role', () => {
    const f = flag({ audience: 'DRIVERS' });
    expect(evaluateFlag(f, { role: 'DRIVER' }).enabled).toBe(true);
    expect(evaluateFlag(f, { role: 'ADMIN' }).enabled).toBe(false);
  });
  it('audience CUSTOMERS passes a subject or CUSTOMER role', () => {
    const f = flag({ audience: 'CUSTOMERS' });
    expect(evaluateFlag(f, { subject: '+9198' }).enabled).toBe(true);
    expect(evaluateFlag(f, { role: 'CUSTOMER' }).enabled).toBe(true);
    expect(evaluateFlag(f, {}).enabled).toBe(false);
  });
  it('zero rollout is off even for matching audience', () => {
    expect(evaluateFlag(flag({ rolloutPct: 0 }), { subject: '+9198' }).enabled).toBe(false);
  });
  it('partial rollout requires a subject', () => {
    expect(evaluateFlag(flag({ rolloutPct: 50 }), {}).enabled).toBe(false);
  });
});

describe('deterministic bucketing', () => {
  it('same subject always lands in the same bucket', () => {
    const a = flagBucket('referrals', '+919800000777');
    const b = flagBucket('referrals', '+919800000777');
    expect(a).toBe(b);
    expect(a).toBeGreaterThanOrEqual(0);
    expect(a).toBeLessThan(100);
  });
  it('different subjects spread across buckets', () => {
    const buckets = new Set(Array.from({ length: 50 }, (_, i) => flagBucket('referrals', `+919800000${String(i).padStart(3, '0')}`)));
    expect(buckets.size).toBeGreaterThan(35);
  });
  it('evaluation matches the bucket boundary exactly', () => {
    const bucket = flagBucket('test_flag', '+919800000777');
    const at = evaluateFlag(flag({ rolloutPct: bucket + 1 }), { subject: '+919800000777' });
    const below = evaluateFlag(flag({ rolloutPct: bucket }), { subject: '+919800000777' });
    expect(at.enabled).toBe(true);
    expect(below.enabled).toBe(false);
  });
});

describe('normalizers', () => {
  it('clamps rollout to 0..100', () => {
    expect(clampRollout(250)).toBe(100);
    expect(clampRollout(-5)).toBe(0);
    expect(clampRollout('nope')).toBe(0);
    expect(clampRollout(42.9)).toBe(42);
  });
  it('normalizes flag keys', () => {
    expect(normalizeFlagKey(' Empty Leg Deals ')).toBe('empty_leg_deals');
    expect(normalizeFlagKey('trip-planner--ai')).toBe('trip_planner_ai');
  });
});
