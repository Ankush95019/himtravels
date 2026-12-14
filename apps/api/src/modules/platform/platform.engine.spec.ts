import { describe, it, expect } from 'vitest';
import { computeCancellationRefund, scoreDriversForDispatch, emptyLegPricing, seatSharingPerSeatPaise, tripOtpForBooking, canReviewBooking, compareRideOptions } from './platform.engine';

const now = '2026-12-20T00:00:00.000Z';
const at = (h: number) => new Date(Date.parse(now) + h * 3600_000).toISOString();

describe('computeCancellationRefund', () => {
  it('free >24h', () => { const r = computeCancellationRefund({ paidPaise: 100000, pickupAt: at(30), now }); expect(r.refundPct).toBe(100); expect(r.refundPaise).toBe(100000); });
  it('75% at 18h', () => { const r = computeCancellationRefund({ paidPaise: 100000, pickupAt: at(18), now }); expect(r.refundPaise).toBe(75000); expect(r.tier).toBe('REFUND_75'); });
  it('50% at 6h', () => { const r = computeCancellationRefund({ paidPaise: 100000, pickupAt: at(6), now }); expect(r.refundPaise).toBe(50000); });
  it('no refund <4h', () => { const r = computeCancellationRefund({ paidPaise: 100000, pickupAt: at(2), now }); expect(r.refundPaise).toBe(0); expect(r.feePaise).toBe(100000); });
  it('driver cancel full + wallet', () => { const r = computeCancellationRefund({ paidPaise: 100000, pickupAt: at(2), now, cancelledBy: 'DRIVER' }); expect(r.refundPaise).toBe(100000); expect(r.walletCreditPaise).toBe(20000); });
  it('weather free reschedule', () => { const r = computeCancellationRefund({ paidPaise: 50000, pickupAt: at(1), now, cancelledBy: 'WEATHER' }); expect(r.freeReschedule).toBe(true); expect(r.refundPaise).toBe(50000); });
});

describe('scoreDriversForDispatch', () => {
  it('hill-certified top-rated return-leg driver wins', () => {
    const s = scoreDriversForDispatch([
      { id: 'a', name: 'A', rating: 4.2, hillCertified: false, vehicleCategorySlug: 'SEDAN', status: 'AVAILABLE' },
      { id: 'b', name: 'B', rating: 4.9, hillCertified: true, vehicleCategorySlug: 'SEDAN', status: 'AVAILABLE', returningTo: 'CHANDIGARH', distanceKm: 3 },
    ], { vehicleCategorySlug: 'SEDAN', destinationCity: 'Chandigarh', hillRoute: true });
    expect(s[0].driverId).toBe('b'); expect(s[0].score).toBeGreaterThan(s[1].score); expect(s[0].score).toBeLessThanOrEqual(100);
  });
  it('never exceeds 100', () => {
    const s = scoreDriversForDispatch([{ id: 'x', name: 'X', rating: 5, hillCertified: true, vehicleCategorySlug: 'SEDAN', status: 'AVAILABLE', returningTo: 'CHANDIGARH', distanceKm: 1 }], { vehicleCategorySlug: 'SEDAN', destinationCity: 'CHANDIGARH', hillRoute: true });
    expect(s[0].score).toBe(100);
  });
});

describe('empty legs & seat sharing', () => {
  it('30% off by default', () => { const r = emptyLegPricing(100000); expect(r.dealPaise).toBe(70000); expect(r.discountPaise).toBe(30000); });
  it('caps discount at 60%', () => { expect(emptyLegPricing(100000, 90).discountPct).toBe(60); });
  it('per-seat is 1/3 with ₹299 floor', () => { expect(seatSharingPerSeatPaise(90000)).toBe(30000); expect(seatSharingPerSeatPaise(10000)).toBe(29900); });
});

describe('trip OTPs & reviews', () => {
  it('deterministic per booking+kind', () => { expect(tripOtpForBooking('GC1', 'START')).toBe(tripOtpForBooking('GC1', 'START')); expect(tripOtpForBooking('GC1', 'START')).not.toBe(tripOtpForBooking('GC1', 'END')); expect(tripOtpForBooking('GC1', 'START')).toMatch(/^\d{6}$/); });
  it('only completed trips can be reviewed', () => { expect(canReviewBooking('COMPLETED')).toBe(true); expect(canReviewBooking('CONFIRMED')).toBe(false); });
});

describe('compareRideOptions', () => {
  it('cab door-to-door, bus cheapest for 1 pax, slower', () => {
    const o = compareRideOptions({ distanceMeters: 115000, durationSeconds: 14400, cabPaise: 350000, passengers: 1 });
    const bus = o.find((x) => x.mode === 'VOLVO_BUS')!; const cab = o.find((x) => x.mode === 'CAB')!;
    expect(bus.costForPassengersPaise).toBeLessThan(cab.costPaise); expect(bus.durationSeconds).toBeGreaterThan(cab.durationSeconds);
  });
});
