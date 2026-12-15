import { describe, it, expect } from 'vitest';
import { computeCancellationRefund, scoreDriversForDispatch, emptyLegPricing, seatSharingPerSeatPaise, tripOtpForBooking, canReviewBooking, compareRideOptions, matchReturnTrips, kycSummary, isKycDocType, KYC_REQUIRED_DOCS, normalizePhoneKey, referralCodeForPhone, evaluateReferralSettlement, REFERRAL_REWARD_PAISE } from './platform.engine';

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

describe('matchReturnTrips', () => {
  const legs = [
    { id: 'el1', fromCity: 'Manali', toCity: 'Chandigarh', vehicleCategory: 'SUV_INNOVA_CRYSTA', date: 'Tomorrow', departTime: '09:00' },
    { id: 'el2', fromCity: 'Shimla', toCity: 'Chandigarh', vehicleCategory: 'SEDAN', date: 'Tomorrow', departTime: '14:00' },
    { id: 'el4', fromCity: 'Chandigarh', toCity: 'Shimla', vehicleCategory: 'HATCHBACK', date: 'Tomorrow', departTime: '06:00' },
    { id: 'el6', fromCity: 'Dharamshala', toCity: 'Shimla', vehicleCategory: 'SEDAN', date: 'Day after', departTime: '10:00' },
    { id: 'el3', fromCity: 'Dharamshala', toCity: 'Chandigarh', vehicleCategory: 'SUV_ERtIGA', date: 'Day after', departTime: '07:00' },
  ];
  it('exact home leg from current city ranks first as HOME', () => {
    const m = matchReturnTrips(legs, { currentCity: 'Manali', homeCity: 'Chandigarh' });
    expect(m[0].leg.id).toBe('el1'); expect(m[0].matchType).toBe('HOME'); expect(m[0].score).toBe(100);
  });
  it('excludes legs departing far from current city', () => {
    const m = matchReturnTrips(legs, { currentCity: 'Chandigarh', homeCity: 'Shimla' });
    expect(m.map((x) => x.leg.id)).toEqual(['el4']); expect(m[0].matchType).toBe('HOME');
  });
  it('sideways paid run scores lower (ON_THE_WAY); exact-city pickup beats nearby', () => {
    const dh = matchReturnTrips(legs, { currentCity: 'Dharamshala', homeCity: 'Chandigarh' });
    const el6 = dh.find((x) => x.leg.id === 'el6');
    expect(el6?.matchType).toBe('ON_THE_WAY'); expect(el6?.score).toBe(35);
    expect(dh[0].leg.id).toBe('el3'); // Dharamshala→Chandigarh HOME first
    const sh = matchReturnTrips(legs, { currentCity: 'Shimla', homeCity: 'Chandigarh' });
    expect(sh[0].leg.id).toBe('el2'); // exact-city HOME beats nearby Manali HOME (penalty)
    expect(sh.find((x) => x.leg.id === 'el1')?.score).toBe(75);
  });
  it('vehicleCategory filter applies', () => {
    const m = matchReturnTrips(legs, { currentCity: 'Manali', vehicleCategory: 'SEDAN' });
    expect(m.some((x) => x.leg.id === 'el1')).toBe(false);
  });
  it('claimed legs are excluded', () => {
    const m = matchReturnTrips(legs, { currentCity: 'Manali', claimedIds: ['el1'] });
    expect(m.some((x) => x.leg.id === 'el1')).toBe(false);
  });
});

describe('driver KYC summary', () => {
  const now = '2026-12-15T00:00:00.000Z';
  const verifiedAll = (expiry = '2027-06-01') => KYC_REQUIRED_DOCS.map((docType) => ({ docType, status: 'VERIFIED' as const, expiryDate: expiry }));

  it('empty docs → all missing, cannot go live', () => {
    const s = kycSummary(undefined, now);
    expect(s.missingCount).toBe(6);
    expect(s.completionPct).toBe(0);
    expect(s.canGoLive).toBe(false);
    expect(s.checklist.every((c) => c.displayStatus === 'NOT_SUBMITTED')).toBe(true);
  });
  it('all verified with future expiry → can go live at 100%', () => {
    const s = kycSummary(verifiedAll(), now);
    expect(s.verifiedCount).toBe(6);
    expect(s.completionPct).toBe(100);
    expect(s.canGoLive).toBe(true);
    expect(s.expiringSoon).toEqual([]);
  });
  it('an expired verified doc blocks go-live and is listed', () => {
    const docs = verifiedAll().map((d, i) => (i === 0 ? { ...d, expiryDate: '2026-01-01' } : d));
    const s = kycSummary(docs, now);
    expect(s.canGoLive).toBe(false);
    expect(s.expiredDocs).toEqual(['DRIVING_LICENCE']);
  });
  it('verified doc expiring within 30 days is flagged, still go-live', () => {
    const docs = verifiedAll().map((d, i) => (i === 3 ? { ...d, expiryDate: '2026-12-25' } : d));
    const s = kycSummary(docs, now);
    expect(s.canGoLive).toBe(true);
    expect(s.expiringSoon).toEqual(['INSURANCE']);
  });
  it('counts pending and rejected docs, keeps reviewer note', () => {
    const s = kycSummary([
      { docType: 'DRIVING_LICENCE', status: 'VERIFIED', expiryDate: '2027-01-01' },
      { docType: 'RC_BOOK', status: 'PENDING' },
      { docType: 'PUC', status: 'REJECTED', note: 'Photo unclear' },
    ], now);
    expect(s.pendingCount).toBe(1);
    expect(s.rejectedCount).toBe(1);
    expect(s.missingCount).toBe(3);
    expect(s.checklist.find((c) => c.docType === 'PUC')?.note).toBe('Photo unclear');
  });
  it('isKycDocType guards unknown values', () => {
    expect(isKycDocType('RC_BOOK')).toBe(true);
    expect(isKycDocType('PASSPORT')).toBe(false);
    expect(isKycDocType(undefined)).toBe(false);
  });
});

describe('referral rewards', () => {
  it('normalizes phones to +91 last-10 key', () => {
    expect(normalizePhoneKey('+91 98160 11101')).toBe('+919816011101');
    expect(normalizePhoneKey('9816011101')).toBe('+919816011101');
    expect(normalizePhoneKey('')).toBe('');
    expect(normalizePhoneKey(undefined)).toBe('');
  });
  it('derives a stable code across formats', () => {
    const a = referralCodeForPhone('+919816011101');
    expect(a).toBe(referralCodeForPhone('98160 11101'));
    expect(a.startsWith('GC')).toBe(true);
    expect(a.length).toBe(8);
    expect(REFERRAL_REWARD_PAISE).toBe(25000);
  });
  it('settles only on first completion, exactly once', () => {
    const attr = { code: 'GCXXXXXX', inviterPhone: '+919816011101', invitedPhone: '+919816011102', createdAt: '2026-12-15T00:00:00.000Z' };
    expect(evaluateReferralSettlement({ bookingStatus: 'IN_TRIP', attribution: attr }).eligible).toBe(false);
    expect(evaluateReferralSettlement({ bookingStatus: 'COMPLETED', attribution: attr }).eligible).toBe(true);
    expect(evaluateReferralSettlement({ bookingStatus: 'COMPLETED', attribution: { ...attr, settledBookingId: 'b1' } }).eligible).toBe(false);
    expect(evaluateReferralSettlement({ bookingStatus: 'COMPLETED', attribution: null }).eligible).toBe(false);
  });
});
