import { describe, it, expect } from 'vitest';
import { computeFareQuote, type FareRuleInput, type RoutePricingInput, type AddOnInput, type CouponInput } from './pricing.engine';

const sedanRule: FareRuleInput = {
  id: 'rule-sedan',
  vehicleCategorySlug: 'SEDAN',
  bookingType: 'ANY',
  baseFarePaise: 0,
  perKmPaise: 1400, // ₹14/km
  minKm: 130,
  minKmPerDay: 250,
  driverAllowancePerNightPaise: 30000, // ₹300
  driverAllowancePerDayPaise: 30000,
  nightChargePaise: 25000, // ₹250
  nightStartHour: 22,
  nightEndHour: 5,
  gstRateBps: 500, // 5%
  hillMultiplierBps: 11000, // 1.10x
  airportFeePaise: 15000, // ₹150
  platformFeePaise: 0,
  currency: 'INR',
  version: 'test-v1',
};

const chandigarhToShimla: RoutePricingInput = {
  id: 'route-chd-shimla',
  distanceMeters: 115_000, // 115 km
  estimatedDurationSeconds: 4 * 3600,
  isHillRoute: true,
  tollPaise: 15000, // ₹150
  stateTaxPaise: 0,
  parkingPaise: 0,
};

const chandigarhToManali: RoutePricingInput = {
  id: 'route-chd-manali',
  distanceMeters: 310_000, // 310 km
  estimatedDurationSeconds: 9 * 3600,
  isHillRoute: true,
  tollPaise: 45000,
  stateTaxPaise: 50000, // HP entry/tax placeholder
  parkingPaise: 0,
};

const flatRoute: RoutePricingInput = {
  id: 'route-chd-zirakpur',
  distanceMeters: 15_000,
  estimatedDurationSeconds: 40 * 60,
  isHillRoute: false,
  tollPaise: 0,
  stateTaxPaise: 0,
  parkingPaise: 0,
};

describe('pricing.engine computeFareQuote', () => {
  it('computes a one-way hill route with min-km billing, toll, hill charge, GST', () => {
    const { snapshot, inclusions, exclusions } = computeFareQuote({
      bookingType: 'ONE_WAY',
      vehicleCategorySlug: 'SEDAN',
      pickupAt: '2026-12-15T04:30:00.000Z', // 10:00 IST (not night)
      route: chandigarhToShimla,
      fareRule: sedanRule,
      paymentCollectionType: 'FULL',
    });

    // billable = max(115km, 130km) = 130km
    expect(snapshot.actualDistanceMeters).toBe(115000);
    expect(snapshot.billableDistanceMeters).toBe(130000);
    expect(snapshot.minDistanceMeters).toBe(130000);
    expect(snapshot.tripDays).toBe(1);

    // distance = 130 * 1400 = 182000
    expect(snapshot.distanceChargePaise).toBe(182000);
    // hill = 182000 * 10% = 18200
    expect(snapshot.hillChargePaise).toBe(18200);
    expect(snapshot.tollChargePaise).toBe(15000);
    expect(snapshot.nightChargePaise).toBe(0);
    expect(snapshot.driverAllowancePaise).toBe(0);
    expect(snapshot.airportFeePaise).toBe(0);

    // subtotal = 182000 + 18200 + 15000 = 215200
    expect(snapshot.subtotalPaise).toBe(215200);
    // gst = 5% of 215200 = 10760
    expect(snapshot.gstPaise).toBe(10760);
    expect(snapshot.totalPaise).toBe(225960);
    expect(snapshot.advancePaise).toBe(225960); // FULL
    expect(snapshot.balancePaise).toBe(0);

    expect(snapshot.currency).toBe('INR');
    expect(snapshot.routeId).toBe('route-chd-shimla');
    expect(snapshot.fareRuleId).toBe('rule-sedan');
    expect(snapshot.lines.some((l) => l.code === 'DISTANCE_CHARGE')).toBe(true);
    expect(snapshot.lines.some((l) => l.code === 'HILL_CHARGE')).toBe(true);
    expect(snapshot.lines.some((l) => l.code === 'TOLL')).toBe(true);
    expect(snapshot.lines.some((l) => l.code === 'GST')).toBe(true);

    expect(inclusions.some((s) => s.toLowerCase().includes('all-inclusive'))).toBe(true);
    expect(exclusions.length).toBeGreaterThan(0);
  });

  it('computes a round trip with min-km-per-day, driver allowance nights, and return date', () => {
    const { snapshot } = computeFareQuote({
      bookingType: 'ROUND_TRIP',
      vehicleCategorySlug: 'SEDAN',
      pickupAt: '2026-12-15T04:30:00.000Z', // 10:00 IST
      returnAt: '2026-12-16T10:30:00.000Z',  // next day 16:00 IST => 30 hours => 2 days
      route: chandigarhToShimla,
      fareRule: sedanRule,
      paymentCollectionType: 'PARTIAL_ADVANCE',
    });

    expect(snapshot.tripDays).toBe(2);
    // actual round trip = 115km * 2 = 230km
    expect(snapshot.actualDistanceMeters).toBe(230000);
    // min = 250km/day * 2 days = 500km
    expect(snapshot.minDistanceMeters).toBe(500000);
    expect(snapshot.billableDistanceMeters).toBe(500000);

    // distance = 500 * 1400 = 700000
    expect(snapshot.distanceChargePaise).toBe(700000);
    // hill = 10% of 700000 = 70000
    expect(snapshot.hillChargePaise).toBe(70000);
    // driver allowance = (2-1) nights * 30000 = 30000
    expect(snapshot.driverAllowancePaise).toBe(30000);
    expect(snapshot.nightChargePaise).toBe(0); // 10:00 IST pickup is not night

    // subtotal = 700000 + 70000 + 15000 (toll) + 30000 (driver) = 815000
    expect(snapshot.subtotalPaise).toBe(815000);
    // gst = 40750
    expect(snapshot.gstPaise).toBe(40750);
    expect(snapshot.totalPaise).toBe(855750);

    // partial advance default 20% = 171150, min 50000 => 171150
    expect(snapshot.advancePaise).toBe(171150);
    expect(snapshot.balancePaise).toBe(684600);
    expect(snapshot.advancePaise + snapshot.balancePaise).toBe(snapshot.totalPaise);
  });

  it('applies night charge when pickup is in night window (IST)', () => {
    // 23:30 IST = 18:00 UTC
    const { snapshot } = computeFareQuote({
      bookingType: 'ONE_WAY',
      vehicleCategorySlug: 'SEDAN',
      pickupAt: '2026-12-15T18:00:00.000Z',
      route: flatRoute,
      fareRule: { ...sedanRule, hillMultiplierBps: 10000 },
      paymentCollectionType: 'PAY_DRIVER',
    });

    expect(snapshot.nightChargePaise).toBe(25000);
    expect(snapshot.hillChargePaise).toBe(0); // flat route
    // billable = max(15km, 130km) = 130km
    expect(snapshot.billableDistanceMeters).toBe(130000);
    expect(snapshot.advancePaise).toBe(0);
    expect(snapshot.balancePaise).toBe(snapshot.totalPaise);
  });

  it('does NOT apply night charge at 05:00 IST (end boundary is exclusive)', () => {
    // 05:00 IST = 23:30 UTC previous day
    const { snapshot } = computeFareQuote({
      bookingType: 'ONE_WAY',
      vehicleCategorySlug: 'SEDAN',
      pickupAt: '2026-12-14T23:30:00.000Z', // 05:00 IST
      route: flatRoute,
      fareRule: { ...sedanRule, hillMultiplierBps: 10000 },
    });
    expect(snapshot.nightChargePaise).toBe(0);
  });

  it('applies night charge at 04:59 IST', () => {
    // 04:59 IST = 23:29 UTC previous day
    const { snapshot } = computeFareQuote({
      bookingType: 'ONE_WAY',
      vehicleCategorySlug: 'SEDAN',
      pickupAt: '2026-12-14T23:29:00.000Z', // 04:59 IST
      route: flatRoute,
      fareRule: { ...sedanRule, hillMultiplierBps: 10000 },
    });
    expect(snapshot.nightChargePaise).toBe(25000);
  });

  it('adds airport fee for airport transfers', () => {
    const { snapshot } = computeFareQuote({
      bookingType: 'AIRPORT_TRANSFER',
      vehicleCategorySlug: 'SEDAN',
      pickupAt: '2026-12-15T06:30:00.000Z', // 12:00 IST
      route: flatRoute,
      fareRule: { ...sedanRule, hillMultiplierBps: 10000 },
    });
    expect(snapshot.airportFeePaise).toBe(15000);
    expect(snapshot.lines.some((l) => l.code === 'AIRPORT_FEE')).toBe(true);
  });

  it('includes add-ons (flat and per-day) in total', () => {
    const addOns: AddOnInput[] = [
      { code: 'PET_FRIENDLY', label: 'Pet-friendly car', pricePaise: 30000 },
      { code: 'CHILD_SEAT', label: 'Child seat', pricePaise: 15000, perDay: true },
    ];
    const { snapshot } = computeFareQuote({
      bookingType: 'ROUND_TRIP',
      vehicleCategorySlug: 'SEDAN',
      pickupAt: '2026-12-15T04:30:00.000Z',
      returnAt: '2026-12-17T04:30:00.000Z', // 48 hours => 2 days
      route: chandigarhToShimla,
      fareRule: sedanRule,
      addOns,
    });

    expect(snapshot.tripDays).toBe(2);
    // pet 30000 (flat) + child seat 15000*2 days = 60000
    expect(snapshot.addOnsTotalPaise).toBe(60000);
    expect(snapshot.lines.find((l) => l.code === 'ADDON_PET_FRIENDLY')?.amountPaise).toBe(30000);
    expect(snapshot.lines.find((l) => l.code === 'ADDON_CHILD_SEAT')?.amountPaise).toBe(30000);
  });

  it('applies a flat coupon discount and caps at subtotal', () => {
    const coupon: CouponInput = {
      code: 'FLAT500',
      type: 'FLAT',
      value: 50000, // ₹500
      validFrom: '2026-01-01T00:00:00.000Z',
      validUntil: '2026-12-31T23:59:59.000Z',
      active: true,
    };
    const { snapshot } = computeFareQuote({
      bookingType: 'ONE_WAY',
      vehicleCategorySlug: 'SEDAN',
      pickupAt: '2026-12-15T04:30:00.000Z',
      route: chandigarhToShimla,
      fareRule: sedanRule,
      coupon,
    });

    expect(snapshot.discountPaise).toBe(50000);
    // subtotal before discount was 215200, after discount 165200
    expect(snapshot.subtotalPaise).toBe(165200);
    // gst on 165200 = 8260
    expect(snapshot.gstPaise).toBe(8260);
    expect(snapshot.totalPaise).toBe(173460);
    const discountLine = snapshot.lines.find((l) => l.code === 'DISCOUNT');
    expect(discountLine).toBeTruthy();
    expect(discountLine?.amountPaise).toBe(-50000);
  });

  it('applies a percent coupon with maxDiscount cap', () => {
    const coupon: CouponInput = {
      code: 'HILL10',
      type: 'PERCENT',
      value: 1000, // 10%
      maxDiscountPaise: 20000, // cap ₹200
      validFrom: '2026-01-01T00:00:00.000Z',
      validUntil: '2026-12-31T23:59:59.000Z',
      active: true,
    };
    const { snapshot } = computeFareQuote({
      bookingType: 'ONE_WAY',
      vehicleCategorySlug: 'SEDAN',
      pickupAt: '2026-12-15T04:30:00.000Z',
      route: chandigarhToShimla,
      fareRule: sedanRule,
      coupon,
    });
    // 10% of 215200 = 21520, but capped at 20000
    expect(snapshot.discountPaise).toBe(20000);
  });

  it('ignores inactive or expired coupon', () => {
    const expired: CouponInput = {
      code: 'OLD',
      type: 'FLAT',
      value: 50000,
      validFrom: '2025-01-01T00:00:00.000Z',
      validUntil: '2025-12-31T23:59:59.000Z',
      active: true,
    };
    const { snapshot } = computeFareQuote({
      bookingType: 'ONE_WAY',
      vehicleCategorySlug: 'SEDAN',
      pickupAt: '2026-12-15T04:30:00.000Z',
      route: chandigarhToShimla,
      fareRule: sedanRule,
      coupon: expired,
    });
    expect(snapshot.discountPaise).toBe(0);
  });

  it('ignores coupon when min booking total is not met', () => {
    const coupon: CouponInput = {
      code: 'BIG',
      type: 'FLAT',
      value: 50000,
      minBookingTotalPaise: 99999999,
      validFrom: '2026-01-01T00:00:00.000Z',
      validUntil: '2026-12-31T23:59:59.000Z',
      active: true,
    };
    const { snapshot } = computeFareQuote({
      bookingType: 'ONE_WAY',
      vehicleCategorySlug: 'SEDAN',
      pickupAt: '2026-12-15T04:30:00.000Z',
      route: chandigarhToShimla,
      fareRule: sedanRule,
      coupon,
    });
    expect(snapshot.discountPaise).toBe(0);
  });

  it('handles long one-way trips with driver allowance (>=300km)', () => {
    const { snapshot } = computeFareQuote({
      bookingType: 'ONE_WAY',
      vehicleCategorySlug: 'SEDAN',
      pickupAt: '2026-12-15T04:30:00.000Z',
      route: chandigarhToManali,
      fareRule: sedanRule,
    });
    // 310km > 300km => driver allowance applies
    expect(snapshot.driverAllowancePaise).toBe(30000);
    expect(snapshot.stateTaxPaise).toBe(50000);
    expect(snapshot.tollChargePaise).toBe(45000);
  });

  it('uses min km per day for round trip even on short distance', () => {
    const { snapshot } = computeFareQuote({
      bookingType: 'ROUND_TRIP',
      vehicleCategorySlug: 'SEDAN',
      pickupAt: '2026-12-15T04:30:00.000Z',
      returnAt: '2026-12-15T12:30:00.000Z', // same day, 8 hours => 1 day
      route: chandigarhToShimla, // 115km * 2 = 230km actual
      fareRule: sedanRule,
    });
    expect(snapshot.tripDays).toBe(1);
    expect(snapshot.actualDistanceMeters).toBe(230000);
    expect(snapshot.billableDistanceMeters).toBe(250000); // min 250km/day * 1
    expect(snapshot.driverAllowancePaise).toBe(0); // no night
  });

  it('throws when round trip is missing returnAt', () => {
    expect(() =>
      computeFareQuote({
        bookingType: 'ROUND_TRIP',
        vehicleCategorySlug: 'SEDAN',
        pickupAt: '2026-12-15T04:30:00.000Z',
        route: chandigarhToShimla,
        fareRule: sedanRule,
      }),
    ).toThrow(/returnAt is required/);
  });

  it('throws when returnAt is before pickupAt', () => {
    expect(() =>
      computeFareQuote({
        bookingType: 'ROUND_TRIP',
        vehicleCategorySlug: 'SEDAN',
        pickupAt: '2026-12-15T04:30:00.000Z',
        returnAt: '2026-12-14T04:30:00.000Z',
        route: chandigarhToShimla,
        fareRule: sedanRule,
      }),
    ).toThrow(/returnAt must be after pickupAt/);
  });

  it('never produces negative totals even with a large discount', () => {
    const coupon: CouponInput = {
      code: 'FREE',
      type: 'FLAT',
      value: 999999999,
      validFrom: '2026-01-01T00:00:00.000Z',
      validUntil: '2026-12-31T23:59:59.000Z',
      active: true,
    };
    const { snapshot } = computeFareQuote({
      bookingType: 'ONE_WAY',
      vehicleCategorySlug: 'SEDAN',
      pickupAt: '2026-12-15T04:30:00.000Z',
      route: chandigarhToShimla,
      fareRule: sedanRule,
      coupon,
    });
    expect(snapshot.totalPaise).toBeGreaterThanOrEqual(0);
    expect(snapshot.subtotalPaise).toBeGreaterThanOrEqual(0);
    expect(snapshot.discountPaise).toBeLessThanOrEqual(215200); // capped at pre-discount subtotal
  });

  it('computes partial advance with minimum ₹500 rule', () => {
    // Very small fare: use a cheap local route
    const cheapRule: FareRuleInput = { ...sedanRule, perKmPaise: 100, minKm: 10, hillMultiplierBps: 10000, nightChargePaise: 0 };
    const { snapshot } = computeFareQuote({
      bookingType: 'ONE_WAY',
      vehicleCategorySlug: 'SEDAN',
      pickupAt: '2026-12-15T04:30:00.000Z',
      route: flatRoute, // 15km, billable 15km
      fareRule: cheapRule,
      paymentCollectionType: 'PARTIAL_ADVANCE',
    });
    // distance = 15 * 100 = 1500 paise = ₹15, gst 5% = 75, total = 1575
    expect(snapshot.totalPaise).toBe(1575);
    // 20% of 1575 = 315, but min advance is ₹500 (50000 paise) — but total is only 1575 so cap at total
    expect(snapshot.advancePaise).toBe(1575);
    expect(snapshot.balancePaise).toBe(0);
  });

  it('produces a stable, itemised fare snapshot', () => {
    const { snapshot } = computeFareQuote({
      bookingType: 'ONE_WAY',
      vehicleCategorySlug: 'SEDAN',
      pickupAt: '2026-12-15T04:30:00.000Z',
      route: chandigarhToShimla,
      fareRule: sedanRule,
    });
    // Snapshot has all required fields
    expect(snapshot.currency).toBe('INR');
    expect(snapshot.computedAt).toBeTruthy();
    expect(snapshot.ruleVersion).toBe('test-v1');
    expect(snapshot.lines.length).toBeGreaterThanOrEqual(3);
    // Totals reconcile
    const lineSum = snapshot.lines.reduce((sum, l) => sum + l.amountPaise, 0);
    expect(lineSum).toBe(snapshot.totalPaise);
  });
});
