import { describe, expect, it } from 'vitest';
import {
  isValidStationId,
  sanitizeStationInput,
  slugifyStationId,
} from './stations.engine';

describe('slugifyStationId', () => {
  it('slugifies names with spaces and punctuation', () => {
    expect(slugifyStationId('Bir Billing')).toBe('bir-billing');
    expect(slugifyStationId('Chandigarh Airport (IXC)')).toBe('chandigarh-airport-ixc');
    expect(slugifyStationId('  Kaza, Spiti Valley ')).toBe('kaza-spiti-valley');
  });

  it('falls back to "station" for empty input', () => {
    expect(slugifyStationId('')).toBe('station');
    expect(slugifyStationId('!!!')).toBe('station');
  });
});

describe('isValidStationId', () => {
  it('accepts kebab-case ids', () => {
    expect(isValidStationId('chd-city')).toBe(true);
    expect(isValidStationId('shimla')).toBe(true);
    expect(isValidStationId('-bad')).toBe(false);
    expect(isValidStationId('Has Spaces')).toBe(false);
  });
});

describe('sanitizeStationInput', () => {
  it('fills defaults on create', () => {
    const out = sanitizeStationInput({ name: '  Rampur Bushahr ' });
    expect(out).toMatchObject({
      name: 'Rampur Bushahr',
      city: 'Rampur Bushahr',
      state: 'Himachal Pradesh',
      type: 'CITY',
      lat: 0,
      lng: 0,
      popular: false,
      active: true,
    });
  });

  it('only returns provided fields on partial update', () => {
    const out = sanitizeStationInput({ active: false, type: 'NOPE', lat: '31.5' }, true);
    expect(out).toEqual({ active: false, lat: 31.5 });
  });

  it('drops unknown keys and invalid coordinates', () => {
    const out = sanitizeStationInput({ name: 'X', hacker: true, lat: 'abc' });
    expect((out as any).hacker).toBeUndefined();
    expect(out.lat).toBe(0);
  });
});
