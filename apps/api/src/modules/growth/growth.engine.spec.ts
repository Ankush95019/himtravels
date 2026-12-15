import { describe, it, expect } from 'vitest';
import { parseWhatsAppMessage, routeKm, planTrip, computeFlightStatus, flightDelayFor } from './growth.engine';

describe('WhatsApp bot parser', () => {
  it('parses English route + time hint', () => {
    const r = parseWhatsAppMessage('Chandigarh to Shimla tomorrow, sedan please');
    expect(r.intent).toBe('QUOTE_OR_BOOK'); expect(r.fromId).toBe('chd-city'); expect(r.toId).toBe('shimla');
    expect(r.distanceKm).toBe(115); expect(r.dateHint).toBe('tomorrow'); expect(r.deeplink).toContain('/search');
  });
  it('parses Hindi route', () => {
    const r = parseWhatsAppMessage('मुझे शिमला से मनाली जाना है');
    expect(r.lang).toBe('hi'); expect(r.intent).toBe('QUOTE_OR_BOOK'); expect(r.fromLabel).toBe('Shimla');
  });
  it('parses vehicle hint', () => { expect(parseWhatsAppMessage('Chandigarh to Manali Innova').vehicleHint).toBe('SUV_INNOVA_CRYSTA'); });
  it('help intent', () => { expect(parseWhatsAppMessage('I need help cancelling').intent).toBe('CANCEL_OR_HELP'); });
  it('greeting', () => { expect(parseWhatsAppMessage('hi').intent).toBe('GREETING'); });
  it('routeKm symmetric + via chandigarh fallback', () => { expect(routeKm('shimla', 'chd-city')).toBe(115); expect(routeKm('shimla', 'manali')).toBe(245); });
});

describe('trip planner', () => {
  it('builds day plan within bounds', () => {
    const p = planTrip({ to: 'manali', days: 3, travellers: 4 });
    expect(p.dayPlan).toHaveLength(3); expect(p.destination).toMatch(/Manali/);
    expect(p.estimate.cabPaise).toBeGreaterThan(0); expect(p.enRouteStops.length).toBeGreaterThan(0);
  });
  it('clamps days and defaults destination', () => { expect(planTrip({ days: 99 }).days).toBe(10); expect(planTrip({}).destination).toBe('Shimla'); });
  it('spiti gets 5+ day advice includes', () => { const p = planTrip({ to: 'spiti', days: 6 }); expect(p.destination).toMatch(/Spiti/); expect(p.driveTime).toMatch(/2 days|Kinnaur/); });
});

describe('flight tracking', () => {
  it('deterministic per flight+date', () => { expect(flightDelayFor('AI-462', '2026-12-20T00:00:00Z')).toEqual(flightDelayFor('AI-462', '2026-12-20T00:00:00Z')); });
  it('free wait = estimated arrival + 60 min', () => {
    const f = computeFlightStatus('6E-2134', '2026-12-20T00:00:00Z', '2026-12-20T10:30:00.000Z');
    const waitMs = Date.parse(f.freeWaitUntil) - Date.parse(f.estimatedArrival);
    expect(waitMs).toBe(60 * 60000); expect(f.delayMinutes).toBeGreaterThanOrEqual(0);
  });
});

describe('single-city Hindi defaults to Chandigarh origin', () => {
  it('मुझे मनाली जाना है quotes Chandigarh→Manali', () => {
    const r = parseWhatsAppMessage('मुझे मनाली जाना है');
    expect(r.intent).toBe('QUOTE_OR_BOOK'); expect(r.fromId).toBe('chd-city'); expect(r.toId).toBe('manali');
  });
});
