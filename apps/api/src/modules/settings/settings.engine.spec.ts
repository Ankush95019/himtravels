import { describe, expect, it } from 'vitest';
import {
  DEFAULT_SETTINGS,
  clampCommissionPct,
  sanitizeSettingsPatch,
  toPublicSettings,
} from './settings.engine';

describe('sanitizeSettingsPatch', () => {
  it('keeps whitelisted booleans and drops unknown keys', () => {
    const out = sanitizeSettingsPatch({
      maintenanceMode: true,
      bookingsOpen: false,
      evil: 'x',
      announcementEnabled: 'yes',
    } as any);
    expect(out).toEqual({ maintenanceMode: true, bookingsOpen: false });
  });

  it('trims and caps strings', () => {
    const out = sanitizeSettingsPatch({ announcementText: `  ${'a'.repeat(300)}  ` });
    expect(out.announcementText).toHaveLength(180);
  });

  it('clamps commission percent to 0..40 with one decimal', () => {
    expect(clampCommissionPct(12)).toBe(12);
    expect(clampCommissionPct(55)).toBe(40);
    expect(clampCommissionPct(-3)).toBe(0);
    expect(clampCommissionPct(12.26)).toBe(12.3);
    expect(clampCommissionPct('abc')).toBeNull();
  });
});

describe('toPublicSettings', () => {
  const base = { ...DEFAULT_SETTINGS, updatedAt: '2026-12-15T00:00:00.000Z' };

  it('hides announcement text while the bar is disabled', () => {
    const pub = toPublicSettings({ ...base, announcementEnabled: false });
    expect(pub.announcementText).toBe('');
    expect(pub.bookingsOpen).toBe(true);
  });

  it('exposes announcement text when enabled', () => {
    const pub = toPublicSettings({ ...base, announcementEnabled: true, announcementText: 'Hello hills' });
    expect(pub.announcementText).toBe('Hello hills');
  });
});
