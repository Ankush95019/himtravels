import { Injectable, BadRequestException, NotFoundException } from '@nestjs/common';
import { computeFareQuote, type FareRuleInput, type RoutePricingInput, type AddOnInput, type CouponInput, type QuoteResult } from './pricing.engine';
import type { BookingType } from '@giricab/types';

/**
 * PricingService
 * Phase 1 skeleton: uses in-memory route/fare data mirroring the corridor seed.
 * Phase 1 production: load from Prisma (Route, FareRule, StateTaxRule, Coupon).
 * The pricing ENGINE is pure and tested — this service is the adapter.
 */

type Category = 'HATCHBACK' | 'SEDAN' | 'SUV_ERtIGA' | 'SUV_INNOVA_CRYSTA' | 'TEMPO_TRAVELLER_12';

const FARE_RULES: Array<FareRuleInput & { bookingType: BookingType | 'ANY' }> = [
  // ONE_WAY
  { id: 'fr-hatch-ow', vehicleCategorySlug: 'HATCHBACK', bookingType: 'ONE_WAY', baseFarePaise: 0, perKmPaise: 1200, minKm: 130, minKmPerDay: 250, driverAllowancePerNightPaise: 25000, driverAllowancePerDayPaise: 25000, nightChargePaise: 20000, nightStartHour: 22, nightEndHour: 5, gstRateBps: 500, hillMultiplierBps: 11000, airportFeePaise: 12000, platformFeePaise: 0, currency: 'INR', version: 'seed-v1' },
  { id: 'fr-sedan-ow', vehicleCategorySlug: 'SEDAN', bookingType: 'ONE_WAY', baseFarePaise: 0, perKmPaise: 1400, minKm: 130, minKmPerDay: 250, driverAllowancePerNightPaise: 30000, driverAllowancePerDayPaise: 30000, nightChargePaise: 25000, nightStartHour: 22, nightEndHour: 5, gstRateBps: 500, hillMultiplierBps: 11000, airportFeePaise: 15000, platformFeePaise: 0, currency: 'INR', version: 'seed-v1' },
  { id: 'fr-ertiga-ow', vehicleCategorySlug: 'SUV_ERtIGA', bookingType: 'ONE_WAY', baseFarePaise: 0, perKmPaise: 1700, minKm: 130, minKmPerDay: 250, driverAllowancePerNightPaise: 35000, driverAllowancePerDayPaise: 35000, nightChargePaise: 25000, nightStartHour: 22, nightEndHour: 5, gstRateBps: 500, hillMultiplierBps: 11000, airportFeePaise: 15000, platformFeePaise: 0, currency: 'INR', version: 'seed-v1' },
  { id: 'fr-crysta-ow', vehicleCategorySlug: 'SUV_INNOVA_CRYSTA', bookingType: 'ONE_WAY', baseFarePaise: 0, perKmPaise: 2000, minKm: 130, minKmPerDay: 250, driverAllowancePerNightPaise: 40000, driverAllowancePerDayPaise: 40000, nightChargePaise: 30000, nightStartHour: 22, nightEndHour: 5, gstRateBps: 500, hillMultiplierBps: 11000, airportFeePaise: 20000, platformFeePaise: 0, currency: 'INR', version: 'seed-v1' },
  { id: 'fr-tempo-ow', vehicleCategorySlug: 'TEMPO_TRAVELLER_12', bookingType: 'ONE_WAY', baseFarePaise: 0, perKmPaise: 2800, minKm: 150, minKmPerDay: 300, driverAllowancePerNightPaise: 50000, driverAllowancePerDayPaise: 50000, nightChargePaise: 35000, nightStartHour: 22, nightEndHour: 5, gstRateBps: 500, hillMultiplierBps: 11000, airportFeePaise: 25000, platformFeePaise: 0, currency: 'INR', version: 'seed-v1' },
  // ROUND_TRIP
  { id: 'fr-hatch-rt', vehicleCategorySlug: 'HATCHBACK', bookingType: 'ROUND_TRIP', baseFarePaise: 0, perKmPaise: 1150, minKm: 130, minKmPerDay: 250, driverAllowancePerNightPaise: 25000, driverAllowancePerDayPaise: 25000, nightChargePaise: 20000, nightStartHour: 22, nightEndHour: 5, gstRateBps: 500, hillMultiplierBps: 11000, airportFeePaise: 12000, platformFeePaise: 0, currency: 'INR', version: 'seed-v1' },
  { id: 'fr-sedan-rt', vehicleCategorySlug: 'SEDAN', bookingType: 'ROUND_TRIP', baseFarePaise: 0, perKmPaise: 1350, minKm: 130, minKmPerDay: 250, driverAllowancePerNightPaise: 30000, driverAllowancePerDayPaise: 30000, nightChargePaise: 25000, nightStartHour: 22, nightEndHour: 5, gstRateBps: 500, hillMultiplierBps: 11000, airportFeePaise: 15000, platformFeePaise: 0, currency: 'INR', version: 'seed-v1' },
  { id: 'fr-ertiga-rt', vehicleCategorySlug: 'SUV_ERtIGA', bookingType: 'ROUND_TRIP', baseFarePaise: 0, perKmPaise: 1600, minKm: 130, minKmPerDay: 250, driverAllowancePerNightPaise: 35000, driverAllowancePerDayPaise: 35000, nightChargePaise: 25000, nightStartHour: 22, nightEndHour: 5, gstRateBps: 500, hillMultiplierBps: 11000, airportFeePaise: 15000, platformFeePaise: 0, currency: 'INR', version: 'seed-v1' },
  { id: 'fr-crysta-rt', vehicleCategorySlug: 'SUV_INNOVA_CRYSTA', bookingType: 'ROUND_TRIP', baseFarePaise: 0, perKmPaise: 1900, minKm: 130, minKmPerDay: 250, driverAllowancePerNightPaise: 40000, driverAllowancePerDayPaise: 40000, nightChargePaise: 30000, nightStartHour: 22, nightEndHour: 5, gstRateBps: 500, hillMultiplierBps: 11000, airportFeePaise: 20000, platformFeePaise: 0, currency: 'INR', version: 'seed-v1' },
  { id: 'fr-tempo-rt', vehicleCategorySlug: 'TEMPO_TRAVELLER_12', bookingType: 'ROUND_TRIP', baseFarePaise: 0, perKmPaise: 2600, minKm: 150, minKmPerDay: 300, driverAllowancePerNightPaise: 50000, driverAllowancePerDayPaise: 50000, nightChargePaise: 35000, nightStartHour: 22, nightEndHour: 5, gstRateBps: 500, hillMultiplierBps: 11000, airportFeePaise: 25000, platformFeePaise: 0, currency: 'INR', version: 'seed-v1' },
  // AIRPORT_TRANSFER
  { id: 'fr-hatch-at', vehicleCategorySlug: 'HATCHBACK', bookingType: 'AIRPORT_TRANSFER', baseFarePaise: 0, perKmPaise: 1200, minKm: 40, minKmPerDay: 250, driverAllowancePerNightPaise: 25000, driverAllowancePerDayPaise: 25000, nightChargePaise: 20000, nightStartHour: 22, nightEndHour: 5, gstRateBps: 500, hillMultiplierBps: 11000, airportFeePaise: 12000, platformFeePaise: 0, currency: 'INR', version: 'seed-v1' },
  { id: 'fr-sedan-at', vehicleCategorySlug: 'SEDAN', bookingType: 'AIRPORT_TRANSFER', baseFarePaise: 0, perKmPaise: 1400, minKm: 40, minKmPerDay: 250, driverAllowancePerNightPaise: 30000, driverAllowancePerDayPaise: 30000, nightChargePaise: 25000, nightStartHour: 22, nightEndHour: 5, gstRateBps: 500, hillMultiplierBps: 11000, airportFeePaise: 15000, platformFeePaise: 0, currency: 'INR', version: 'seed-v1' },
  { id: 'fr-ertiga-at', vehicleCategorySlug: 'SUV_ERtIGA', bookingType: 'AIRPORT_TRANSFER', baseFarePaise: 0, perKmPaise: 1700, minKm: 40, minKmPerDay: 250, driverAllowancePerNightPaise: 35000, driverAllowancePerDayPaise: 35000, nightChargePaise: 25000, nightStartHour: 22, nightEndHour: 5, gstRateBps: 500, hillMultiplierBps: 11000, airportFeePaise: 15000, platformFeePaise: 0, currency: 'INR', version: 'seed-v1' },
  { id: 'fr-crysta-at', vehicleCategorySlug: 'SUV_INNOVA_CRYSTA', bookingType: 'AIRPORT_TRANSFER', baseFarePaise: 0, perKmPaise: 2000, minKm: 40, minKmPerDay: 250, driverAllowancePerNightPaise: 40000, driverAllowancePerDayPaise: 40000, nightChargePaise: 30000, nightStartHour: 22, nightEndHour: 5, gstRateBps: 500, hillMultiplierBps: 11000, airportFeePaise: 20000, platformFeePaise: 0, currency: 'INR', version: 'seed-v1' },
  { id: 'fr-tempo-at', vehicleCategorySlug: 'TEMPO_TRAVELLER_12', bookingType: 'AIRPORT_TRANSFER', baseFarePaise: 0, perKmPaise: 2800, minKm: 40, minKmPerDay: 300, driverAllowancePerNightPaise: 50000, driverAllowancePerDayPaise: 50000, nightChargePaise: 35000, nightStartHour: 22, nightEndHour: 5, gstRateBps: 500, hillMultiplierBps: 11000, airportFeePaise: 25000, platformFeePaise: 0, currency: 'INR', version: 'seed-v1' },
];

const ROUTES: RoutePricingInput[] = [
  { id: 'r-chd-shimla', distanceMeters: 115000, estimatedDurationSeconds: 14400, isHillRoute: true, tollPaise: 15000, stateTaxPaise: 0, parkingPaise: 0 },
  { id: 'r-shimla-chd', distanceMeters: 115000, estimatedDurationSeconds: 14400, isHillRoute: true, tollPaise: 15000, stateTaxPaise: 5000, parkingPaise: 0 },
  { id: 'r-chd-manali', distanceMeters: 310000, estimatedDurationSeconds: 32400, isHillRoute: true, tollPaise: 45000, stateTaxPaise: 0, parkingPaise: 0 },
  { id: 'r-manali-chd', distanceMeters: 310000, estimatedDurationSeconds: 32400, isHillRoute: true, tollPaise: 45000, stateTaxPaise: 5000, parkingPaise: 0 },
  { id: 'r-chd-dharamshala', distanceMeters: 240000, estimatedDurationSeconds: 21600, isHillRoute: true, tollPaise: 30000, stateTaxPaise: 0, parkingPaise: 0 },
  { id: 'r-dharamshala-chd', distanceMeters: 240000, estimatedDurationSeconds: 21600, isHillRoute: true, tollPaise: 30000, stateTaxPaise: 5000, parkingPaise: 0 },
  { id: 'r-chd-kasauli', distanceMeters: 60000, estimatedDurationSeconds: 5400, isHillRoute: true, tollPaise: 5000, stateTaxPaise: 0, parkingPaise: 0 },
  { id: 'r-chd-dalhousie', distanceMeters: 320000, estimatedDurationSeconds: 25200, isHillRoute: true, tollPaise: 40000, stateTaxPaise: 0, parkingPaise: 0 },
  { id: 'r-chd-mandi', distanceMeters: 200000, estimatedDurationSeconds: 18000, isHillRoute: true, tollPaise: 30000, stateTaxPaise: 0, parkingPaise: 0 },
  { id: 'r-chd-palampur', distanceMeters: 250000, estimatedDurationSeconds: 21600, isHillRoute: true, tollPaise: 35000, stateTaxPaise: 0, parkingPaise: 0 },
  { id: 'r-chd-mcleodganj', distanceMeters: 250000, estimatedDurationSeconds: 23400, isHillRoute: true, tollPaise: 30000, stateTaxPaise: 0, parkingPaise: 0 },
  { id: 'r-chd-kullu', distanceMeters: 270000, estimatedDurationSeconds: 28800, isHillRoute: true, tollPaise: 40000, stateTaxPaise: 0, parkingPaise: 0 },
  { id: 'r-chd-bir', distanceMeters: 280000, estimatedDurationSeconds: 25200, isHillRoute: true, tollPaise: 35000, stateTaxPaise: 0, parkingPaise: 0 },
  { id: 'r-chd-solan', distanceMeters: 68000, estimatedDurationSeconds: 7200, isHillRoute: true, tollPaise: 8000, stateTaxPaise: 0, parkingPaise: 0 },
  { id: 'r-airport-shimla', distanceMeters: 120000, estimatedDurationSeconds: 15000, isHillRoute: true, tollPaise: 15000, stateTaxPaise: 0, parkingPaise: 15000 },
  { id: 'r-airport-manali', distanceMeters: 315000, estimatedDurationSeconds: 33000, isHillRoute: true, tollPaise: 45000, stateTaxPaise: 0, parkingPaise: 15000 },
  { id: 'r-chd-airport-drop', distanceMeters: 15000, estimatedDurationSeconds: 1800, isHillRoute: false, tollPaise: 0, stateTaxPaise: 0, parkingPaise: 0 },
  { id: 'r-chd-narkanda', distanceMeters: 168000, estimatedDurationSeconds: 19800, isHillRoute: true, tollPaise: 18000, stateTaxPaise: 0, parkingPaise: 0 },
  { id: 'r-chd-jibhi', distanceMeters: 245000, estimatedDurationSeconds: 27000, isHillRoute: true, tollPaise: 30000, stateTaxPaise: 0, parkingPaise: 0 },
  { id: 'r-chd-kaza', distanceMeters: 420000, estimatedDurationSeconds: 39600, isHillRoute: true, tollPaise: 45000, stateTaxPaise: 5000, parkingPaise: 0 },
  { id: 'r-chd-kasol', distanceMeters: 290000, estimatedDurationSeconds: 28800, isHillRoute: true, tollPaise: 40000, stateTaxPaise: 0, parkingPaise: 0 },
  { id: 'r-shimla-manali', distanceMeters: 245000, estimatedDurationSeconds: 27000, isHillRoute: true, tollPaise: 35000, stateTaxPaise: 0, parkingPaise: 0 },
  { id: 'r-manali-dharamshala', distanceMeters: 215000, estimatedDurationSeconds: 21600, isHillRoute: true, tollPaise: 30000, stateTaxPaise: 0, parkingPaise: 0 },
];

const ADD_ONS: Record<string, AddOnInput> = {
  EXTRA_LUGGAGE_CARRIER: { code: 'EXTRA_LUGGAGE_CARRIER', label: 'Roof carrier', pricePaise: 30000 },
  PET_FRIENDLY: { code: 'PET_FRIENDLY', label: 'Pet friendly', pricePaise: 30000 },
  CHILD_SEAT: { code: 'CHILD_SEAT', label: 'Child seat', pricePaise: 15000, perDay: true },
  SNOW_CHAINS: { code: 'SNOW_CHAINS', label: 'Snow chains', pricePaise: 50000 },
  COMFORT_KIT: { code: 'COMFORT_KIT', label: 'Comfort kit', pricePaise: 9900 },
  WHEELCHAIR_FRIENDLY: { code: 'WHEELCHAIR_FRIENDLY', label: 'Wheelchair-friendly vehicle + attendant seat', pricePaise: 25000 },
  WAIT_AT_HOSPITAL: { code: 'WAIT_AT_HOSPITAL', label: 'Wait-at-hospital package (up to 4 hrs)', pricePaise: 49900 },
};

const COUPONS: Record<string, CouponInput> = {
  GIRIFIRST: { code: 'GIRIFIRST', type: 'PERCENT', value: 1000, maxDiscountPaise: 20000, minBookingTotalPaise: 100000, validFrom: '2026-01-01T00:00:00.000Z', validUntil: '2027-12-31T23:59:59.000Z', active: true },
};

export interface QuoteRequestDto {
  bookingType: BookingType;
  vehicleCategorySlug: Category;
  routeId: string;
  pickupAt: string;
  returnAt?: string | null;
  addOns?: string[];
  couponCode?: string;
  paymentCollectionType?: 'FULL' | 'PARTIAL_ADVANCE' | 'PAY_DRIVER';
}

@Injectable()
export class PricingService {
  listRoutes() {
    return ROUTES;
  }

  quote(dto: QuoteRequestDto): QuoteResult & { quoteId: string; expiresAt: string } {
    const route = ROUTES.find((r) => r.id === dto.routeId);
    if (!route) throw new NotFoundException(`Route ${dto.routeId} not found`);

    const rule = FARE_RULES.find(
      (r) => r.vehicleCategorySlug === dto.vehicleCategorySlug && (r.bookingType === dto.bookingType || r.bookingType === 'ANY'),
    );
    if (!rule) throw new NotFoundException(`No fare rule for ${dto.vehicleCategorySlug} / ${dto.bookingType}`);

    const addOns = (dto.addOns || [])
      .map((code) => ADD_ONS[code])
      .filter((a): a is AddOnInput => Boolean(a));

    const coupon = dto.couponCode ? COUPONS[dto.couponCode.trim().toUpperCase()] ?? null : null;

    try {
      const result = computeFareQuote({
        bookingType: dto.bookingType,
        vehicleCategorySlug: dto.vehicleCategorySlug,
        pickupAt: dto.pickupAt,
        returnAt: dto.returnAt,
        route,
        fareRule: rule,
        addOns,
        coupon,
        paymentCollectionType: dto.paymentCollectionType,
      });

      return {
        quoteId: `qt_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`,
        expiresAt: new Date(Date.now() + 15 * 60 * 1000).toISOString(),
        ...result,
      };
    } catch (e: any) {
      throw new BadRequestException(e.message || 'Failed to compute fare');
    }
  }

  quoteAllCategories(dto: Omit<QuoteRequestDto, 'vehicleCategorySlug'>) {
    const categories: Category[] = ['HATCHBACK', 'SEDAN', 'SUV_ERtIGA', 'SUV_INNOVA_CRYSTA', 'TEMPO_TRAVELLER_12'];
    return categories.map((cat) => {
      const q = this.quote({ ...dto, vehicleCategorySlug: cat });
      return { vehicleCategorySlug: cat, ...q };
    });
  }
}
