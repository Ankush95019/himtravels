/**
 * @giricab/types
 * Shared domain types used by web, admin, api, and future mobile apps.
 * All monetary values are INTEGER PAISE (₹1 = 100 paise).
 * All timestamps are ISO 8601 strings in API payloads.
 * Distances are meters. Durations are seconds.
 */

// ============ Enums / unions ============

export const BOOKING_TYPES = [
  'ONE_WAY',
  'ROUND_TRIP',
  'MULTI_CITY',
  'LOCAL_HOURLY',
  'AIRPORT_TRANSFER',
  'RAILWAY_TRANSFER',
  'SIGHTSEEING',
] as const;
export type BookingType = (typeof BOOKING_TYPES)[number];

export const BOOKING_STATUSES = [
  'DRAFT',
  'PENDING_PAYMENT',
  'CONFIRMED',
  'DRIVER_ASSIGNED',
  'DRIVER_EN_ROUTE',
  'DRIVER_ARRIVED',
  'IN_TRIP',
  'COMPLETED',
  'CANCELLED_BY_CUSTOMER',
  'CANCELLED_BY_DRIVER',
  'CANCELLED_BY_ADMIN',
  'NO_SHOW',
  'RESCHEDULED',
  'REFUNDED',
] as const;
export type BookingStatus = (typeof BOOKING_STATUSES)[number];

export const PAYMENT_STATUSES = [
  'NOT_REQUIRED',
  'PENDING',
  'AUTHORIZED',
  'CAPTURED',
  'PARTIALLY_REFUNDED',
  'REFUNDED',
  'FAILED',
] as const;
export type PaymentStatus = (typeof PAYMENT_STATUSES)[number];

export const PAYMENT_MODES = [
  'RAZORPAY',
  'CASH_TO_DRIVER',
  'WALLET',
  'BANK_TRANSFER',
] as const;
export type PaymentMode = (typeof PAYMENT_MODES)[number];

export const PAYMENT_COLLECTION_TYPES = ['FULL', 'PARTIAL_ADVANCE', 'PAY_DRIVER'] as const;
export type PaymentCollectionType = (typeof PAYMENT_COLLECTION_TYPES)[number];

export const VEHICLE_CATEGORIES = [
  'HATCHBACK',
  'SEDAN',
  'SUV_ERtIGA',
  'SUV_INNOVA_CRYSTA',
  'TEMPO_TRAVELLER_12',
  'TEMPO_TRAVELLER_17',
  'LUXURY',
  'EV',
] as const;
export type VehicleCategorySlug = (typeof VEHICLE_CATEGORIES)[number];

export const FUEL_TYPES = ['PETROL', 'DIESEL', 'CNG', 'EV', 'HYBRID'] as const;
export type FuelType = (typeof FUEL_TYPES)[number];

export const TRIP_TYPES = BOOKING_TYPES;
export type TripType = BookingType;

export const USER_ROLES = [
  'CUSTOMER',
  'DRIVER',
  'VENDOR',
  'SUPER_ADMIN',
  'ADMIN',
  'CITY_MANAGER',
  'OPS_MANAGER',
  'DISPATCHER',
  'SUPPORT_L1',
  'SUPPORT_L2',
  'VERIFICATION_OFFICER',
  'FINANCE',
  'PRICING_MANAGER',
  'CONTENT_MARKETING',
  'B2B_MANAGER',
  'DATA_ANALYST',
  'TECH_ADMIN',
  'CORPORATE_ADMIN',
  'B2B_PARTNER',
] as const;
export type UserRole = (typeof USER_ROLES)[number];

export const DOCUMENT_STATUSES = ['PENDING', 'APPROVED', 'REJECTED', 'EXPIRED'] as const;
export type DocumentStatus = (typeof DOCUMENT_STATUSES)[number];

export const REGION_STATUSES = ['LIVE', 'BETA', 'COMING_SOON', 'PAUSED'] as const;
export type RegionStatus = (typeof REGION_STATUSES)[number];

export const ADD_ON_CODES = [
  'EXTRA_LUGGAGE_CARRIER',
  'PET_FRIENDLY',
  'CHILD_SEAT',
  'SNOW_CHAINS',
  'COMFORT_KIT',
  'WHEELCHAIR_FRIENDLY',
  'FRONT_SEAT_RESERVATION',
  'WAIT_AT_HOSPITAL',
] as const;
export type AddOnCode = (typeof ADD_ON_CODES)[number];

// ============ Core domain types ============

export interface MoneyBreakdownLine {
  code: string;
  label: string;
  amountPaise: number; // can be negative for discounts
  meta?: Record<string, string | number | boolean | null>;
}

export interface FareSnapshot {
  currency: 'INR';
  bookingType: BookingType;
  vehicleCategorySlug: string;
  routeId: string | null;
  // distance
  actualDistanceMeters: number;
  billableDistanceMeters: number;
  minDistanceMeters: number;
  // timing
  tripDays: number;
  pickupAt: string; // ISO
  returnAt: string | null;
  // line items (all paise)
  lines: MoneyBreakdownLine[];
  // totals
  baseFarePaise: number;
  distanceChargePaise: number;
  tollChargePaise: number;
  stateTaxPaise: number;
  driverAllowancePaise: number;
  nightChargePaise: number;
  airportFeePaise: number;
  parkingChargePaise: number;
  hillChargePaise: number;
  addOnsTotalPaise: number;
  discountPaise: number;
  subtotalPaise: number;
  gstPaise: number;
  gstRateBps: number; // 500 = 5%
  totalPaise: number;
  // payment split
  advancePaise: number;
  balancePaise: number;
  // audit
  fareRuleId: string | null;
  computedAt: string;
  ruleVersion: string;
}

export interface FareQuoteRequest {
  bookingType: BookingType;
  vehicleCategorySlug: string;
  pickupLocationId?: string;
  dropLocationId?: string;
  pickupLat?: number;
  pickupLng?: number;
  dropLat?: number;
  dropLng?: number;
  routeId?: string;
  pickupAt: string; // ISO
  returnAt?: string; // required for round trip / multi-city
  passengers: number;
  luggageBags: number;
  addOns?: AddOnCode[];
  couponCode?: string;
  stops?: Array<{ lat: number; lng: number; name: string; waitMinutes?: number }>;
  localPackageHours?: number; // for LOCAL_HOURLY
  localPackageKm?: number;
}

export interface FareQuote {
  quoteId: string;
  expiresAt: string;
  snapshot: FareSnapshot;
  inclusions: string[];
  exclusions: string[];
  isAllInclusive: boolean;
}

export interface VehicleCategory {
  slug: VehicleCategorySlug;
  name: string;
  description: string;
  seats: number;
  bags: number;
  ac: boolean;
  idealFor: string[];
  imageUrl: string | null;
  sortOrder: number;
}

export interface LocationPoint {
  id?: string;
  name: string;
  address?: string;
  city?: string;
  state?: string;
  lat: number;
  lng: number;
  placeId?: string; // Google/Mappls place id
  type?: 'CITY' | 'AIRPORT' | 'RAILWAY' | 'BUS_STAND' | 'LANDMARK' | 'CUSTOM';
}

export interface RouteSummary {
  id: string;
  slug: string;
  from: LocationPoint;
  to: LocationPoint;
  distanceMeters: number;
  typicalDurationSeconds: number;
  isHillRoute: boolean;
  isActive: boolean;
  regionSlug: string;
}

export interface Booking {
  id: string;
  bookingNumber: string;
  status: BookingStatus;
  bookingType: BookingType;
  customerId: string | null;
  guestName: string | null;
  guestPhone: string | null;
  guestEmail: string | null;
  pickup: LocationPoint;
  drop: LocationPoint;
  stops: LocationPoint[];
  pickupAt: string;
  returnAt: string | null;
  vehicleCategorySlug: string;
  assignedDriverId: string | null;
  assignedVehicleId: string | null;
  fareSnapshot: FareSnapshot;
  paymentStatus: PaymentStatus;
  paymentCollectionType: PaymentCollectionType;
  specialRequests: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface DriverPublicProfile {
  id: string;
  firstName: string;
  ratingAvg: number;
  ratingCount: number;
  tripsCompleted: number;
  isHillCertified: boolean;
  languages: string[];
  profilePhotoUrl: string | null;
}

export interface VehiclePublicProfile {
  id: string;
  categorySlug: VehicleCategorySlug;
  make: string;
  model: string;
  year: number;
  color: string;
  fuelType: FuelType;
  hasCarrier: boolean;
  hasSnowChains: boolean;
  is4x4: boolean;
  photoUrls: string[];
  seats: number;
  bootBags: number;
}

export interface Paginated<T> {
  data: T[];
  nextCursor: string | null;
  hasMore: boolean;
}

export interface ApiError {
  error: {
    code: string;
    message: string;
    details?: unknown;
    requestId?: string;
  };
}
