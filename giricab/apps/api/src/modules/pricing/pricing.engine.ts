/**
 * GiriCab Pricing Engine
 * ----------------------
 * Pure, deterministic fare calculation. NO database access, NO side effects.
 * All money is INTEGER PAISE (₹1 = 100 paise). Never use floats for money.
 *
 * ASSUMPTIONS (confirm with business — see docs/ASSUMPTIONS.md):
 * - ONE_WAY / AIRPORT / RAILWAY: billable_km = max(actual_one_way_km, min_km).
 *   Distance charge = billable_km * per_km_paise.
 * - ROUND_TRIP: trip_days = max(1, ceil(total_hours / 24)).
 *   round_trip_km = actual_one_way_km * 2 (customer returns to origin).
 *   billable_km = max(round_trip_km, min_km_per_day * trip_days).
 * - LOCAL_HOURLY: billed as a package (base fare covers package hours/km).
 *   Extra km beyond package charged at per_km_paise. Extra hours not modeled in v1.
 * - Hill charge = distance_charge_paise * (hill_multiplier_bps - 10000) / 10000.
 *   Applied only when route.isHillRoute is true. Multiplier comes from fare rule.
 * - Night charge: flat amount when pickup is within night window (default 22:00-05:00 IST).
 *   For round trips, also applied if return travel likely crosses night (simplified v1: pickup only).
 * - Driver allowance: per night for round trips (nights = max(0, trip_days - 1)).
 *   For one-way overnight (>300km or explicitly flagged) a single allowance can apply.
 * - GST applied on (subtotal before GST) at gst_rate_bps (500 = 5%).
 * - Discount capped at subtotal (cannot make total negative).
 * - Advance is a percentage of total (default 20%, min ₹500) for PARTIAL_ADVANCE.
 */

import type { AddOnCode, BookingType, FareSnapshot, MoneyBreakdownLine } from '@giricab/types';

export interface FareRuleInput {
  id: string;
  vehicleCategorySlug: string;
  bookingType: BookingType | 'ANY';
  baseFarePaise: number;
  perKmPaise: number;
  minKm: number; // for one-way
  minKmPerDay: number; // for round trip
  driverAllowancePerNightPaise: number;
  driverAllowancePerDayPaise: number; // for one-way long trips / local
  nightChargePaise: number;
  nightStartHour: number; // 0-23 IST
  nightEndHour: number; // 0-23 IST
  gstRateBps: number; // 500 = 5%
  hillMultiplierBps: number; // 10000 = 1.0x, 11000 = 1.1x
  airportFeePaise: number;
  platformFeePaise: number;
  currency: 'INR';
  version: string;
}

export interface RoutePricingInput {
  id: string;
  distanceMeters: number;
  estimatedDurationSeconds: number;
  isHillRoute: boolean;
  tollPaise: number;
  stateTaxPaise: number; // HP entry / permit / green tax
  parkingPaise: number;
  nightSurchargePaise?: number; // route-specific override, optional
}

export interface AddOnInput {
  code: AddOnCode;
  label: string;
  pricePaise: number; // flat per trip
  perDay?: boolean;
}

export interface CouponInput {
  code: string;
  type: 'FLAT' | 'PERCENT';
  value: number; // paise for FLAT, bps for PERCENT (1000 = 10%)
  maxDiscountPaise?: number;
  minBookingTotalPaise?: number;
  validFrom: string;
  validUntil: string;
  active: boolean;
}

export interface QuoteInput {
  bookingType: BookingType;
  vehicleCategorySlug: string;
  pickupAt: string; // ISO
  returnAt?: string | null;
  route: RoutePricingInput;
  fareRule: FareRuleInput;
  addOns?: AddOnInput[];
  coupon?: CouponInput | null;
  localPackageHours?: number;
  localPackageKm?: number;
  // payment
  paymentCollectionType?: 'FULL' | 'PARTIAL_ADVANCE' | 'PAY_DRIVER';
  advancePercentBps?: number; // default 2000 = 20%
}

export interface QuoteResult {
  snapshot: FareSnapshot;
  inclusions: string[];
  exclusions: string[];
}

const IST_OFFSET_MINUTES = 330; // +05:30

function toIstDate(iso: string): Date {
  const d = new Date(iso);
  // Shift to IST by adding offset, then read UTC fields as IST fields.
  return new Date(d.getTime() + IST_OFFSET_MINUTES * 60 * 1000);
}

function getIstHour(iso: string): number {
  return toIstDate(iso).getUTCHours();
}

function isNightHour(hour: number, start: number, end: number): boolean {
  // Handles windows like 22:00-05:00 (crosses midnight)
  if (start === end) return false;
  if (start < end) return hour >= start && hour < end;
  return hour >= start || hour < end;
}

function ceilDiv(a: number, b: number): number {
  if (b <= 0) throw new Error('Division by zero in pricing engine');
  return Math.floor((a + b - 1) / b);
}

function roundPaise(n: number): number {
  // n should already be integer arithmetic, but guard against float drift.
  return Math.round(n);
}

function clampNonNegative(n: number): number {
  return n < 0 ? 0 : n;
}

function diffHours(aIso: string, bIso: string): number {
  const a = new Date(aIso).getTime();
  const b = new Date(bIso).getTime();
  return (b - a) / (1000 * 60 * 60);
}

function calcTripDays(bookingType: BookingType, pickupAt: string, returnAt?: string | null): number {
  if (bookingType === 'ONE_WAY' || bookingType === 'AIRPORT_TRANSFER' || bookingType === 'RAILWAY_TRANSFER') {
    return 1;
  }
  if (bookingType === 'LOCAL_HOURLY') {
    return 1;
  }
  if (!returnAt) {
    // Round trip without returnAt is invalid, but be defensive.
    return 1;
  }
  const hours = diffHours(pickupAt, returnAt);
  if (hours <= 0) return 1;
  return Math.max(1, Math.ceil(hours / 24));
}

function calcBillableMeters(input: QuoteInput, tripDays: number): { actualMeters: number; billableMeters: number; minMeters: number } {
  const actualMeters = input.route.distanceMeters;
  const rule = input.fareRule;

  if (input.bookingType === 'LOCAL_HOURLY') {
    const packageKm = input.localPackageKm ?? 40;
    const minMeters = packageKm * 1000;
    // For local packages, actual is the package minimum; extra km handled separately in real system.
    // v1: bill the package minimum.
    return { actualMeters: minMeters, billableMeters: Math.max(actualMeters, minMeters), minMeters };
  }

  if (input.bookingType === 'ROUND_TRIP' || input.bookingType === 'MULTI_CITY' || input.bookingType === 'SIGHTSEEING') {
    const roundTripMeters = actualMeters * 2;
    const minMeters = rule.minKmPerDay * 1000 * tripDays;
    return { actualMeters: roundTripMeters, billableMeters: Math.max(roundTripMeters, minMeters), minMeters };
  }

  // ONE_WAY / AIRPORT_TRANSFER / RAILWAY_TRANSFER
  const minMeters = rule.minKm * 1000;
  return { actualMeters, billableMeters: Math.max(actualMeters, minMeters), minMeters };
}

function calcDiscountPaise(subtotalPaise: number, coupon: CouponInput | null | undefined, pickupAt: string): { discountPaise: number; line: MoneyBreakdownLine | null } {
  if (!coupon) return { discountPaise: 0, line: null };
  if (!coupon.active) return { discountPaise: 0, line: null };

  const pickupMs = new Date(pickupAt).getTime();
  const fromMs = new Date(coupon.validFrom).getTime();
  const untilMs = new Date(coupon.validUntil).getTime();
  if (Number.isFinite(fromMs) && pickupMs < fromMs) return { discountPaise: 0, line: null };
  if (Number.isFinite(untilMs) && pickupMs > untilMs) return { discountPaise: 0, line: null };

  if (coupon.minBookingTotalPaise && subtotalPaise < coupon.minBookingTotalPaise) {
    return { discountPaise: 0, line: null };
  }

  let discount = 0;
  if (coupon.type === 'FLAT') {
    discount = coupon.value;
  } else {
    // PERCENT: value is bps (1000 = 10%)
    discount = roundPaise((subtotalPaise * coupon.value) / 10000);
  }

  if (coupon.maxDiscountPaise !== undefined) {
    discount = Math.min(discount, coupon.maxDiscountPaise);
  }
  discount = clampNonNegative(Math.min(discount, subtotalPaise));

  return {
    discountPaise: discount,
    line: {
      code: 'DISCOUNT',
      label: `Discount (${coupon.code})`,
      amountPaise: -discount,
      meta: { couponCode: coupon.code, type: coupon.type },
    },
  };
}

function calcAddOns(addOns: AddOnInput[] | undefined, tripDays: number): { totalPaise: number; lines: MoneyBreakdownLine[] } {
  if (!addOns || addOns.length === 0) return { totalPaise: 0, lines: [] };
  const lines: MoneyBreakdownLine[] = [];
  let total = 0;
  for (const addOn of addOns) {
    const multiplier = addOn.perDay ? tripDays : 1;
    const amount = addOn.pricePaise * multiplier;
    total += amount;
    lines.push({
      code: `ADDON_${addOn.code}`,
      label: addOn.label + (addOn.perDay && tripDays > 1 ? ` × ${tripDays} days` : ''),
      amountPaise: amount,
      meta: { code: addOn.code, perDay: !!addOn.perDay, days: multiplier },
    });
  }
  return { totalPaise: total, lines };
}

export function computeFareQuote(input: QuoteInput): QuoteResult {
  const { bookingType, fareRule, route, pickupAt, returnAt } = input;

  if (!fareRule) throw new Error('Fare rule is required');
  if (!route) throw new Error('Route is required');
  if (!pickupAt) throw new Error('pickupAt is required');
  if ((bookingType === 'ROUND_TRIP' || bookingType === 'MULTI_CITY' || bookingType === 'SIGHTSEEING') && !returnAt) {
    throw new Error('returnAt is required for round trip / multi-city / sightseeing');
  }
  if (returnAt && new Date(returnAt).getTime() < new Date(pickupAt).getTime()) {
    throw new Error('returnAt must be after pickupAt');
  }
  if (fareRule.perKmPaise < 0 || fareRule.baseFarePaise < 0) {
    throw new Error('Fare rule amounts must not be negative');
  }

  const tripDays = calcTripDays(bookingType, pickupAt, returnAt);
  const { actualMeters, billableMeters, minMeters } = calcBillableMeters(input, tripDays);

  const billableKm = billableMeters / 1000;
  // Distance charge uses integer paise math: perKmPaise is paise per km.
  // billableKm may be fractional in meters, so compute from meters to avoid float drift.
  const distanceChargePaise = roundPaise((billableMeters * fareRule.perKmPaise) / 1000);
  const baseFarePaise = fareRule.baseFarePaise;

  // Hill charge: extra over normal distance charge when hill route applies.
  let hillChargePaise = 0;
  if (route.isHillRoute && fareRule.hillMultiplierBps > 10000) {
    hillChargePaise = roundPaise((distanceChargePaise * (fareRule.hillMultiplierBps - 10000)) / 10000);
  }

  // Tolls / state tax / parking are pass-through route values (can be 0).
  const tollChargePaise = clampNonNegative(route.tollPaise);
  const stateTaxPaise = clampNonNegative(route.stateTaxPaise);
  const parkingChargePaise = clampNonNegative(route.parkingPaise);

  // Night charge
  const pickupHourIst = getIstHour(pickupAt);
  let nightChargePaise = 0;
  const isNight = isNightHour(pickupHourIst, fareRule.nightStartHour, fareRule.nightEndHour);
  if (isNight) {
    nightChargePaise = route.nightSurchargePaise ?? fareRule.nightChargePaise;
  }

  // Driver allowance
  let driverAllowancePaise = 0;
  if (bookingType === 'ROUND_TRIP' || bookingType === 'MULTI_CITY' || bookingType === 'SIGHTSEEING') {
    const nights = Math.max(0, tripDays - 1);
    driverAllowancePaise = nights * fareRule.driverAllowancePerNightPaise;
    // Also add a day allowance for same-day round trips? No — same-day has no night.
    // If it's a multi-day but same calendar logic gives 1 day, nights=0.
  } else if (bookingType === 'LOCAL_HOURLY') {
    driverAllowancePaise = 0; // included in local package base
  } else {
    // ONE_WAY / transfers: apply per-day allowance only if very long trip (>= 300km) — heuristic.
    // This is an assumption; real rule should be configurable.
    if (actualMeters >= 300_000) {
      driverAllowancePaise = fareRule.driverAllowancePerDayPaise;
    }
  }

  // Airport fee
  let airportFeePaise = 0;
  if (bookingType === 'AIRPORT_TRANSFER') {
    airportFeePaise = fareRule.airportFeePaise;
  }

  // Add-ons
  const addOnsResult = calcAddOns(input.addOns, tripDays);
  const addOnsTotalPaise = addOnsResult.totalPaise;

  // Subtotal before discount/GST
  const preDiscountSubtotal =
    baseFarePaise +
    distanceChargePaise +
    hillChargePaise +
    tollChargePaise +
    stateTaxPaise +
    parkingChargePaise +
    nightChargePaise +
    driverAllowancePaise +
    airportFeePaise +
    addOnsTotalPaise +
    (fareRule.platformFeePaise || 0);

  // Discount
  const discountResult = calcDiscountPaise(preDiscountSubtotal, input.coupon, pickupAt);
  const discountPaise = discountResult.discountPaise;

  const taxableSubtotal = clampNonNegative(preDiscountSubtotal - discountPaise);
  // GST: apply on taxable subtotal. In Indian cab context GST treatment can vary (RCM etc).
  // ASSUMPTION: 5% GST charged to customer on the fare subtotal. Confirm with CA.
  const gstPaise = roundPaise((taxableSubtotal * fareRule.gstRateBps) / 10000);
  const totalPaise = taxableSubtotal + gstPaise;

  // Payment split
  const collectionType = input.paymentCollectionType ?? 'PARTIAL_ADVANCE';
  let advancePaise = 0;
  let balancePaise = totalPaise;
  if (collectionType === 'FULL') {
    advancePaise = totalPaise;
    balancePaise = 0;
  } else if (collectionType === 'PAY_DRIVER') {
    advancePaise = 0;
    balancePaise = totalPaise;
  } else {
    const bps = input.advancePercentBps ?? 2000; // 20%
    advancePaise = roundPaise((totalPaise * bps) / 10000);
    // Minimum advance ₹500 unless total is smaller.
    const minAdvance = 50000;
    if (totalPaise > 0) {
      advancePaise = Math.min(totalPaise, Math.max(advancePaise, Math.min(minAdvance, totalPaise)));
    }
    balancePaise = totalPaise - advancePaise;
  }

  const lines: MoneyBreakdownLine[] = [];
  if (baseFarePaise > 0) {
    lines.push({ code: 'BASE_FARE', label: 'Base fare', amountPaise: baseFarePaise });
  }
  lines.push({
    code: 'DISTANCE_CHARGE',
    label: `Distance charge (${(billableMeters / 1000).toFixed(0)} km × ₹${(fareRule.perKmPaise / 100).toFixed(2)}/km)`,
    amountPaise: distanceChargePaise,
    meta: {
      actualKm: +(actualMeters / 1000).toFixed(2),
      billableKm: +(billableMeters / 1000).toFixed(2),
      minKm: +(minMeters / 1000).toFixed(2),
      perKmPaise: fareRule.perKmPaise,
      tripDays,
    },
  });
  if (hillChargePaise > 0) {
    lines.push({
      code: 'HILL_CHARGE',
      label: `Hill terrain charge (${((fareRule.hillMultiplierBps - 10000) / 100).toFixed(0)}%)`,
      amountPaise: hillChargePaise,
      meta: { hillMultiplierBps: fareRule.hillMultiplierBps },
    });
  }
  if (tollChargePaise > 0) {
    lines.push({ code: 'TOLL', label: 'Tolls (estimated)', amountPaise: tollChargePaise });
  }
  if (stateTaxPaise > 0) {
    lines.push({ code: 'STATE_TAX', label: 'State tax / permit fee', amountPaise: stateTaxPaise });
  }
  if (parkingChargePaise > 0) {
    lines.push({ code: 'PARKING', label: 'Parking', amountPaise: parkingChargePaise });
  }
  if (driverAllowancePaise > 0) {
    const nights = Math.max(0, tripDays - 1);
    lines.push({
      code: 'DRIVER_ALLOWANCE',
      label: nights > 0 ? `Driver allowance (${nights} night${nights > 1 ? 's' : ''})` : 'Driver allowance',
      amountPaise: driverAllowancePaise,
      meta: { nights },
    });
  }
  if (nightChargePaise > 0) {
    lines.push({ code: 'NIGHT_CHARGE', label: 'Night driving charge (10 PM – 5 AM)', amountPaise: nightChargePaise });
  }
  if (airportFeePaise > 0) {
    lines.push({ code: 'AIRPORT_FEE', label: 'Airport pickup/parking fee', amountPaise: airportFeePaise });
  }
  for (const l of addOnsResult.lines) lines.push(l);
  if (fareRule.platformFeePaise > 0) {
    lines.push({ code: 'PLATFORM_FEE', label: 'Platform fee', amountPaise: fareRule.platformFeePaise });
  }
  if (discountResult.line) {
    lines.push(discountResult.line);
  }
  lines.push({
    code: 'GST',
    label: `GST (${(fareRule.gstRateBps / 100).toFixed(1)}%)`,
    amountPaise: gstPaise,
    meta: { gstRateBps: fareRule.gstRateBps, taxableSubtotalPaise: taxableSubtotal },
  });

  const snapshot: FareSnapshot = {
    currency: 'INR',
    bookingType,
    vehicleCategorySlug: fareRule.vehicleCategorySlug,
    routeId: route.id,
    actualDistanceMeters: actualMeters,
    billableDistanceMeters: billableMeters,
    minDistanceMeters: minMeters,
    tripDays,
    pickupAt,
    returnAt: returnAt ?? null,
    lines,
    baseFarePaise,
    distanceChargePaise,
    tollChargePaise,
    stateTaxPaise,
    driverAllowancePaise,
    nightChargePaise,
    airportFeePaise,
    parkingChargePaise,
    hillChargePaise,
    addOnsTotalPaise,
    discountPaise,
    subtotalPaise: taxableSubtotal,
    gstPaise,
    gstRateBps: fareRule.gstRateBps,
    totalPaise,
    advancePaise,
    balancePaise,
    fareRuleId: fareRule.id,
    computedAt: new Date().toISOString(),
    ruleVersion: fareRule.version,
  };

  const inclusions = [
    'Fuel charges',
    `Driver allowance ${driverAllowancePaise > 0 ? '(included)' : '(not applicable)'}`,
    'Vehicle & commercial insurance',
    'GST included in total',
  ];
  if (tollChargePaise > 0) inclusions.push('Tolls (estimated, as listed)');
  if (stateTaxPaise > 0) inclusions.push('State tax / permit fee');
  if (airportFeePaise > 0) inclusions.push('Airport parking/entry');
  inclusions.push('All-inclusive price lock — no hidden charges');

  const exclusions = [
    'Extra km beyond billable km (charged at per-km rate)',
    'Extra waiting beyond free limit',
    'Parking at stops not listed in the quote',
    'Entry tickets / personal expenses',
  ];
  if (tollChargePaise === 0) exclusions.push('Tolls (if any)');
  if (stateTaxPaise === 0) exclusions.push('State entry taxes/permits (if applicable)');

  return { snapshot, inclusions, exclusions };
}
