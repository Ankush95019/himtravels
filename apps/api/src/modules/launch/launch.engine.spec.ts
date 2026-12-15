import { describe, it, expect } from 'vitest';
import {
  slugifyCity,
  cityDemandCount,
  routesTouchingCity,
  guidePublishedForCity,
  computeReadiness,
  launchGate,
  DEMAND_PROVEN_THRESHOLD,
} from './launch.engine';

describe('city signal matching', () => {
  it('slugifies city names', () => {
    expect(slugifyCity(' McLeodganj ')).toBe('mcleodganj');
    expect(slugifyCity('Bir Billing')).toBe('bir-billing');
    expect(slugifyCity('')).toBe('');
  });
  it('counts demand mentioning the city in from/to', () => {
    const demand = [
      { from: 'Chandigarh', to: 'Leh' },
      { from: 'Delhi', to: 'leh' },
      { from: 'Leh', to: 'Chandigarh' },
      { from: 'Chandigarh', to: 'Manali' },
    ];
    expect(cityDemandCount(demand, 'Leh')).toBe(3);
    expect(cityDemandCount(demand, 'Manali')).toBe(1);
    expect(cityDemandCount(demand, 'Shimla')).toBe(0);
  });
  it('matches routes by cityId exactly, or by city name loosely', () => {
    const routes = [
      { fromId: 'chd-city', toId: 'shimla' },
      { fromId: 'shimla', toId: 'chd-city' },
      { fromId: 'chd-city', toId: 'manali' },
    ];
    expect(routesTouchingCity(routes, 'Shimla')).toBe(2);
    expect(routesTouchingCity(routes, 'Anything', 'chd-city')).toBe(3);
    expect(routesTouchingCity(routes, 'Leh')).toBe(0);
  });
  it('detects published guides by slug or title', () => {
    const guides = [{ slug: 'manali', title: 'Manali' }, { slug: 'spiti', title: 'Spiti Valley' }];
    expect(guidePublishedForCity(guides, 'Manali')).toBe(true);
    expect(guidePublishedForCity(guides, 'Spiti')).toBe(true);
    expect(guidePublishedForCity(guides, 'Leh')).toBe(false);
  });
});

describe('computeReadiness + launch gate', () => {
  const manual = { fareRulesConfirmed: false, driversOnboarded: false, supportStaffed: false };

  it('zero signals → 0%, cannot launch', () => {
    const r = computeReadiness({ demandCount: 0, routesTouching: 0, guidePublished: false, manual });
    expect(r.readinessPct).toBe(0);
    expect(r.canLaunch).toBe(false);
    expect(r.checklist).toHaveLength(6);
  });
  it('demand threshold is exact', () => {
    const below = computeReadiness({ demandCount: DEMAND_PROVEN_THRESHOLD - 1, routesTouching: 1, guidePublished: true, manual });
    const at = computeReadiness({ demandCount: DEMAND_PROVEN_THRESHOLD, routesTouching: 1, guidePublished: true, manual });
    expect(below.checklist.find((c) => c.key === 'demand')?.done).toBe(false);
    expect(at.checklist.find((c) => c.key === 'demand')?.done).toBe(true);
    expect(at.readinessPct).toBe(50);
  });
  it('all green → 100% and launchable', () => {
    const r = computeReadiness({
      demandCount: 25, routesTouching: 2, guidePublished: true,
      manual: { fareRulesConfirmed: true, driversOnboarded: true, supportStaffed: true },
    });
    expect(r.readinessPct).toBe(100);
    expect(r.canLaunch).toBe(true);
  });
  it('gate blocks LIVE until ready, allows other statuses', () => {
    expect(launchGate({ canLaunch: false, targetStatus: 'LIVE' }).ok).toBe(false);
    expect(launchGate({ canLaunch: false, targetStatus: 'PREPARING' }).ok).toBe(true);
    expect(launchGate({ canLaunch: true, targetStatus: 'LIVE' }).ok).toBe(true);
  });
});
