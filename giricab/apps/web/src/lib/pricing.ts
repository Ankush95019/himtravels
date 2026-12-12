/**
 * Client-side pricing for the web demo.
 * CANONICAL tested version: apps/api/src/modules/pricing/pricing.engine.ts
 * Keep in sync. All money in INTEGER PAISE.
 */
import type { FareRule, Route, AddOn, BookingType } from './data';

export interface FareLine {
  code: string;
  label: string;
  amountPaise: number;
}

export interface FareQuote {
  bookingType: BookingType;
  vehicleCategorySlug: string;
  routeId: string;
  actualDistanceMeters: number;
  billableDistanceMeters: number;
  tripDays: number;
  lines: FareLine[];
  subtotalPaise: number;
  gstPaise: number;
  totalPaise: number;
  advancePaise: number;
  balancePaise: number;
  inclusions: string[];
  exclusions: string[];
}

const IST_OFFSET_MINUTES = 330;
function getIstHour(iso: string): number {
  const d = new Date(iso);
  const ist = new Date(d.getTime() + IST_OFFSET_MINUTES * 60 * 1000);
  return ist.getUTCHours();
}
function isNightHour(hour: number, start: number, end: number): boolean {
  if (start === end) return false;
  if (start < end) return hour >= start && hour < end;
  return hour >= start || hour < end;
}
function roundPaise(n: number): number { return Math.round(n); }

export function computeFare(params: {
  bookingType: BookingType;
  route: Route;
  rule: FareRule;
  pickupAt: string;
  returnAt?: string | null;
  selectedAddOns?: AddOn[];
  couponCode?: string;
  paymentCollectionType?: 'FULL' | 'PARTIAL_ADVANCE' | 'PAY_DRIVER';
}): FareQuote {
  const { bookingType, route, rule, pickupAt, returnAt, selectedAddOns = [] } = params;

  let tripDays = 1;
  if ((bookingType === 'ROUND_TRIP') && returnAt) {
    const hours = (new Date(returnAt).getTime() - new Date(pickupAt).getTime()) / (1000 * 60 * 60);
    tripDays = Math.max(1, Math.ceil(hours / 24));
  }

  const actualMeters = (bookingType === 'ROUND_TRIP') ? route.distanceMeters * 2 : route.distanceMeters;
  const minMeters = (bookingType === 'ROUND_TRIP')
    ? rule.minKmPerDay * 1000 * tripDays
    : rule.minKm * 1000;
  const billableMeters = Math.max(actualMeters, minMeters);

  const distanceChargePaise = roundPaise((billableMeters * rule.perKmPaise) / 1000);
  const baseFarePaise = rule.baseFarePaise;

  let hillChargePaise = 0;
  if (route.isHillRoute && rule.hillMultiplierBps > 10000) {
    hillChargePaise = roundPaise((distanceChargePaise * (rule.hillMultiplierBps - 10000)) / 10000);
  }

  const tollChargePaise = route.tollPaise;
  const stateTaxPaise = route.stateTaxPaise;
  const parkingChargePaise = route.parkingPaise;

  const pickupHour = getIstHour(pickupAt);
  const nightChargePaise = isNightHour(pickupHour, rule.nightStartHour, rule.nightEndHour) ? rule.nightChargePaise : 0;

  let driverAllowancePaise = 0;
  if (bookingType === 'ROUND_TRIP') {
    const nights = Math.max(0, tripDays - 1);
    driverAllowancePaise = nights * rule.driverAllowancePerNightPaise;
  } else if ((bookingType === 'ONE_WAY' || bookingType === 'AIRPORT_TRANSFER') && actualMeters >= 300000) {
    driverAllowancePaise = rule.driverAllowancePerDayPaise;
  }

  const airportFeePaise = bookingType === 'AIRPORT_TRANSFER' ? rule.airportFeePaise : 0;

  let addOnsTotalPaise = 0;
  const addOnLines: FareLine[] = [];
  for (const a of selectedAddOns) {
    const mult = a.perDay ? tripDays : 1;
    const amt = a.pricePaise * mult;
    addOnsTotalPaise += amt;
    addOnLines.push({ code: `ADDON_${a.code}`, label: a.label + (mult > 1 ? ` × ${mult} days` : ''), amountPaise: amt });
  }

  // Simple demo coupons
  let discountPaise = 0;
  const coupon = (params.couponCode || '').trim().toUpperCase();
  const preDiscount = baseFarePaise + distanceChargePaise + hillChargePaise + tollChargePaise + stateTaxPaise + parkingChargePaise + nightChargePaise + driverAllowancePaise + airportFeePaise + addOnsTotalPaise;
  if (coupon === 'GIRIFIRST') {
    discountPaise = Math.min(20000, roundPaise(preDiscount * 0.1)); // 10% up to ₹200
  } else if (coupon === 'SHIMLA100') {
    discountPaise = 10000;
  }

  const subtotalPaise = Math.max(0, preDiscount - discountPaise);
  const gstPaise = roundPaise((subtotalPaise * rule.gstRateBps) / 10000);
  const totalPaise = subtotalPaise + gstPaise;

  const collectionType = params.paymentCollectionType ?? 'PARTIAL_ADVANCE';
  let advancePaise = 0;
  let balancePaise = totalPaise;
  if (collectionType === 'FULL') { advancePaise = totalPaise; balancePaise = 0; }
  else if (collectionType === 'PAY_DRIVER') { advancePaise = 0; balancePaise = totalPaise; }
  else {
    advancePaise = Math.min(totalPaise, Math.max(roundPaise(totalPaise * 0.2), Math.min(50000, totalPaise)));
    balancePaise = totalPaise - advancePaise;
  }

  const lines: FareLine[] = [];
  if (baseFarePaise > 0) lines.push({ code: 'BASE_FARE', label: 'Base fare', amountPaise: baseFarePaise });
  lines.push({ code: 'DISTANCE_CHARGE', label: `Distance (${(billableMeters / 1000).toFixed(0)} km × ₹${(rule.perKmPaise / 100).toFixed(0)}/km)`, amountPaise: distanceChargePaise });
  if (hillChargePaise > 0) lines.push({ code: 'HILL_CHARGE', label: `Hill terrain charge (10%)`, amountPaise: hillChargePaise });
  if (tollChargePaise > 0) lines.push({ code: 'TOLL', label: 'Tolls (estimated)', amountPaise: tollChargePaise });
  if (stateTaxPaise > 0) lines.push({ code: 'STATE_TAX', label: 'State tax / permit', amountPaise: stateTaxPaise });
  if (parkingChargePaise > 0) lines.push({ code: 'PARKING', label: 'Parking', amountPaise: parkingChargePaise });
  if (driverAllowancePaise > 0) {
    const nights = Math.max(0, tripDays - 1);
    lines.push({ code: 'DRIVER_ALLOWANCE', label: nights > 0 ? `Driver allowance (${nights} night${nights > 1 ? 's' : ''})` : 'Driver allowance', amountPaise: driverAllowancePaise });
  }
  if (nightChargePaise > 0) lines.push({ code: 'NIGHT_CHARGE', label: 'Night charge (10 PM – 5 AM)', amountPaise: nightChargePaise });
  if (airportFeePaise > 0) lines.push({ code: 'AIRPORT_FEE', label: 'Airport pickup / parking', amountPaise: airportFeePaise });
  lines.push(...addOnLines);
  if (discountPaise > 0) lines.push({ code: 'DISCOUNT', label: `Discount (${coupon})`, amountPaise: -discountPaise });
  lines.push({ code: 'GST', label: `GST (${(rule.gstRateBps / 100).toFixed(0)}%)`, amountPaise: gstPaise });

  const inclusions = ['Fuel charges', 'Driver allowance (as applicable)', 'GST included', 'All-inclusive price lock — no hidden charges'];
  if (tollChargePaise > 0) inclusions.push('Tolls (estimated)');
  if (stateTaxPaise > 0) inclusions.push('State tax / permit');

  const exclusions = ['Extra km beyond billable km', 'Extra waiting beyond free limit', 'Parking at unlisted stops', 'Personal expenses / entry tickets'];

  return {
    bookingType, vehicleCategorySlug: rule.vehicleCategorySlug, routeId: route.id,
    actualDistanceMeters: actualMeters, billableDistanceMeters: billableMeters, tripDays,
    lines, subtotalPaise, gstPaise, totalPaise, advancePaise, balancePaise,
    inclusions, exclusions,
  };
}
