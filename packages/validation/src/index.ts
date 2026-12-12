import { z } from 'zod';

export const phoneSchema = z
  .string()
  .trim()
  .regex(/^(\+91)?[6-9]\d{9}$/, 'Enter a valid Indian mobile number');

export const otpSchema = z.string().regex(/^\d{6}$/, 'OTP must be 6 digits');

export const bookingTypeSchema = z.enum([
  'ONE_WAY',
  'ROUND_TRIP',
  'MULTI_CITY',
  'LOCAL_HOURLY',
  'AIRPORT_TRANSFER',
  'RAILWAY_TRANSFER',
  'SIGHTSEEING',
]);

export const vehicleCategorySlugSchema = z.enum([
  'HATCHBACK',
  'SEDAN',
  'SUV_ERtIGA',
  'SUV_INNOVA_CRYSTA',
  'TEMPO_TRAVELLER_12',
  'TEMPO_TRAVELLER_17',
  'LUXURY',
  'EV',
]);

export const addOnCodeSchema = z.enum([
  'EXTRA_LUGGAGE_CARRIER',
  'PET_FRIENDLY',
  'CHILD_SEAT',
  'SNOW_CHAINS',
  'COMFORT_KIT',
  'WHEELCHAIR_FRIENDLY',
  'FRONT_SEAT_RESERVATION',
  'WAIT_AT_HOSPITAL',
]);

export const locationPointSchema = z.object({
  id: z.string().optional(),
  name: z.string().min(1, 'Location name is required'),
  address: z.string().optional(),
  city: z.string().optional(),
  state: z.string().optional(),
  lat: z.number().min(-90).max(90),
  lng: z.number().min(-180).max(180),
  placeId: z.string().optional(),
  type: z.enum(['CITY', 'AIRPORT', 'RAILWAY', 'BUS_STAND', 'LANDMARK', 'CUSTOM']).optional(),
});

export const searchFormSchema = z.object({
  bookingType: bookingTypeSchema.default('ONE_WAY'),
  pickup: locationPointSchema,
  drop: locationPointSchema,
  pickupAt: z.string().datetime({ offset: true }).or(z.string().min(1)),
  returnAt: z.string().datetime({ offset: true }).or(z.string().min(1)).optional().nullable(),
  passengers: z.number().int().min(1).max(26).default(2),
  luggageBags: z.number().int().min(0).max(20).default(2),
}).superRefine((val, ctx) => {
  if (val.bookingType === 'ROUND_TRIP' && !val.returnAt) {
    ctx.addIssue({
      code: z.ZodIssueCode.custom,
      path: ['returnAt'],
      message: 'Return date is required for round trips',
    });
  }
});

export const fareQuoteRequestSchema = z.object({
  bookingType: bookingTypeSchema,
  vehicleCategorySlug: vehicleCategorySlugSchema,
  pickupLocationId: z.string().optional(),
  dropLocationId: z.string().optional(),
  pickupLat: z.number().optional(),
  pickupLng: z.number().optional(),
  dropLat: z.number().optional(),
  dropLng: z.number().optional(),
  routeId: z.string().optional(),
  pickupAt: z.string().min(1),
  returnAt: z.string().optional().nullable(),
  passengers: z.number().int().min(1).max(26),
  luggageBags: z.number().int().min(0).max(20),
  addOns: z.array(addOnCodeSchema).default([]),
  couponCode: z.string().trim().max(40).optional(),
  localPackageHours: z.number().int().positive().optional(),
  localPackageKm: z.number().int().positive().optional(),
  stops: z.array(z.object({
    lat: z.number(),
    lng: z.number(),
    name: z.string().min(1),
    waitMinutes: z.number().int().min(0).max(480).optional(),
  })).max(8).optional(),
});

export const createBookingSchema = z.object({
  quoteId: z.string().min(1),
  pickup: locationPointSchema,
  drop: locationPointSchema,
  stops: z.array(locationPointSchema).max(8).default([]),
  pickupAt: z.string().min(1),
  returnAt: z.string().optional().nullable(),
  bookingType: bookingTypeSchema,
  vehicleCategorySlug: vehicleCategorySlugSchema,
  passengers: z.number().int().min(1).max(26),
  luggageBags: z.number().int().min(0).max(20),
  addOns: z.array(addOnCodeSchema).default([]),
  specialRequests: z.string().max(1000).optional(),
  customer: z.object({
    name: z.string().min(2, 'Name is required').max(100),
    phone: phoneSchema,
    email: z.string().email().optional().or(z.literal('')),
  }),
  paymentCollectionType: z.enum(['FULL', 'PARTIAL_ADVANCE', 'PAY_DRIVER']).default('PARTIAL_ADVANCE'),
  couponCode: z.string().trim().max(40).optional(),
  flightNumber: z.string().trim().max(20).optional(),
  trainNumber: z.string().trim().max(20).optional(),
  consentAccepted: z.literal(true, {
    errorMap: () => ({ message: 'You must accept the terms and cancellation policy' }),
  }),
});

export const otpRequestSchema = z.object({
  phone: phoneSchema,
  purpose: z.enum(['LOGIN', 'BOOKING_VERIFY', 'TRIP_START', 'TRIP_END']).default('LOGIN'),
});

export const otpVerifySchema = z.object({
  phone: phoneSchema,
  otp: otpSchema,
  purpose: z.enum(['LOGIN', 'BOOKING_VERIFY', 'TRIP_START', 'TRIP_END']).default('LOGIN'),
});

export const adminFareRuleSchema = z.object({
  regionId: z.string().uuid(),
  vehicleCategoryId: z.string().uuid(),
  bookingType: bookingTypeSchema,
  baseFarePaise: z.number().int().min(0),
  perKmPaise: z.number().int().min(0),
  minKm: z.number().int().min(0),
  minKmPerDay: z.number().int().min(0),
  driverAllowancePaise: z.number().int().min(0),
  nightChargePaise: z.number().int().min(0),
  nightStartHour: z.number().int().min(0).max(23).default(22),
  nightEndHour: z.number().int().min(0).max(23).default(5),
  gstRateBps: z.number().int().min(0).max(10000).default(500),
  hillMultiplierBps: z.number().int().min(10000).max(20000).default(11000), // 11000 = 1.10x
  isActive: z.boolean().default(true),
});

export type SearchFormValues = z.infer<typeof searchFormSchema>;
export type FareQuoteRequestInput = z.infer<typeof fareQuoteRequestSchema>;
export type CreateBookingInput = z.infer<typeof createBookingSchema>;
export type OtpRequestInput = z.infer<typeof otpRequestSchema>;
export type OtpVerifyInput = z.infer<typeof otpVerifySchema>;
