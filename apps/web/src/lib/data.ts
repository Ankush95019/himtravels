/**
 * Corridor seed data for the web demo.
 * In production this comes from the API/database.
 * All money in paise (₹1 = 100).
 */

export type BookingType =
  | 'ONE_WAY'
  | 'ROUND_TRIP'
  | 'LOCAL_HOURLY'
  | 'AIRPORT_TRANSFER';

export interface Location {
  id: string;
  name: string;
  city: string;
  state: string;
  type: 'CITY' | 'AIRPORT' | 'RAILWAY' | 'BUS_STAND' | 'LANDMARK';
  lat: number;
  lng: number;
  popular?: boolean;
}

export interface VehicleCategory {
  slug: 'HATCHBACK' | 'SEDAN' | 'SUV_ERtIGA' | 'SUV_INNOVA_CRYSTA' | 'TEMPO_TRAVELLER_12';
  name: string;
  shortName: string;
  description: string;
  seats: number;
  bags: number;
  ac: boolean;
  idealFor: string[];
  image: string; // emoji/illustration placeholder in demo
  tags: string[];
  startingPerKmPaise: number;
}

export interface Route {
  id: string;
  slug: string;
  fromId: string;
  toId: string;
  distanceMeters: number;
  durationSeconds: number;
  isHillRoute: boolean;
  tollPaise: number;
  stateTaxPaise: number;
  parkingPaise: number;
  popular: boolean;
  notes?: string;
}

export interface FareRule {
  vehicleCategorySlug: VehicleCategory['slug'];
  bookingType: 'ANY' | BookingType;
  baseFarePaise: number;
  perKmPaise: number;
  minKm: number;
  minKmPerDay: number;
  driverAllowancePerNightPaise: number;
  driverAllowancePerDayPaise: number;
  nightChargePaise: number;
  nightStartHour: number;
  nightEndHour: number;
  gstRateBps: number;
  hillMultiplierBps: number;
  airportFeePaise: number;
  platformFeePaise: number;
  localPackageHours?: number;
  localPackageKm?: number;
  localPackagePaise?: number;
}

export interface AddOn {
  code: string;
  label: string;
  description: string;
  pricePaise: number;
  perDay: boolean;
  icon: string;
}

export const LOCATIONS: Location[] = [
  { id: 'chd-city', name: 'Chandigarh', city: 'Chandigarh', state: 'Chandigarh', type: 'CITY', lat: 30.7333, lng: 76.7794, popular: true },
  { id: 'chd-airport', name: 'Chandigarh Airport (IXC)', city: 'Chandigarh', state: 'Chandigarh', type: 'AIRPORT', lat: 30.6735, lng: 76.7885, popular: true },
  { id: 'chd-railway', name: 'Chandigarh Railway Station', city: 'Chandigarh', state: 'Chandigarh', type: 'RAILWAY', lat: 30.7023, lng: 76.8222, popular: true },
  { id: 'chd-isbt17', name: 'ISBT Sector 17, Chandigarh', city: 'Chandigarh', state: 'Chandigarh', type: 'BUS_STAND', lat: 30.7412, lng: 76.7821 },
  { id: 'chd-isbt43', name: 'ISBT Sector 43, Chandigarh', city: 'Chandigarh', state: 'Chandigarh', type: 'BUS_STAND', lat: 30.7176, lng: 76.7462 },
  { id: 'mohali', name: 'Mohali', city: 'Mohali', state: 'Punjab', type: 'CITY', lat: 30.7046, lng: 76.7179, popular: true },
  { id: 'panchkula', name: 'Panchkula', city: 'Panchkula', state: 'Haryana', type: 'CITY', lat: 30.6942, lng: 76.8606 },
  { id: 'zirakpur', name: 'Zirakpur', city: 'Zirakpur', state: 'Punjab', type: 'CITY', lat: 30.6426, lng: 76.8173 },
  { id: 'kharar', name: 'Kharar', city: 'Kharar', state: 'Punjab', type: 'CITY', lat: 30.7460, lng: 76.6469 },

  { id: 'shimla', name: 'Shimla', city: 'Shimla', state: 'Himachal Pradesh', type: 'CITY', lat: 31.1048, lng: 77.1734, popular: true },
  { id: 'kufri', name: 'Kufri', city: 'Kufri', state: 'Himachal Pradesh', type: 'CITY', lat: 31.0979, lng: 77.2678 },
  { id: 'solan', name: 'Solan', city: 'Solan', state: 'Himachal Pradesh', type: 'CITY', lat: 30.9045, lng: 77.0967 },
  { id: 'kasauli', name: 'Kasauli', city: 'Kasauli', state: 'Himachal Pradesh', type: 'CITY', lat: 30.8986, lng: 76.9654, popular: true },
  { id: 'chail', name: 'Chail', city: 'Chail', state: 'Himachal Pradesh', type: 'CITY', lat: 30.9697, lng: 77.1975 },
  { id: 'narkanda', name: 'Narkanda', city: 'Narkanda', state: 'Himachal Pradesh', type: 'CITY', lat: 31.2575, lng: 77.4610 },
  { id: 'manali', name: 'Manali', city: 'Manali', state: 'Himachal Pradesh', type: 'CITY', lat: 32.2396, lng: 77.1887, popular: true },
  { id: 'kullu', name: 'Kullu', city: 'Kullu', state: 'Himachal Pradesh', type: 'CITY', lat: 31.9592, lng: 77.1089 },
  { id: 'kasol', name: 'Kasol', city: 'Kasol', state: 'Himachal Pradesh', type: 'CITY', lat: 32.0100, lng: 77.3150 },
  { id: 'manikaran', name: 'Manikaran', city: 'Manikaran', state: 'Himachal Pradesh', type: 'LANDMARK', lat: 32.0279, lng: 77.3478 },
  { id: 'mandi', name: 'Mandi', city: 'Mandi', state: 'Himachal Pradesh', type: 'CITY', lat: 31.7084, lng: 76.9320 },
  { id: 'bilaspur-hp', name: 'Bilaspur (HP)', city: 'Bilaspur', state: 'Himachal Pradesh', type: 'CITY', lat: 31.3407, lng: 76.7566 },
  { id: 'dharamshala', name: 'Dharamshala', city: 'Dharamshala', state: 'Himachal Pradesh', type: 'CITY', lat: 32.2190, lng: 76.3234, popular: true },
  { id: 'mcleodganj', name: 'McLeodganj', city: 'McLeodganj', state: 'Himachal Pradesh', type: 'CITY', lat: 32.2426, lng: 76.3213 },
  { id: 'palampur', name: 'Palampur', city: 'Palampur', state: 'Himachal Pradesh', type: 'CITY', lat: 32.1109, lng: 76.5363 },
  { id: 'bir-billing', name: 'Bir Billing', city: 'Bir', state: 'Himachal Pradesh', type: 'LANDMARK', lat: 32.0368, lng: 76.7088 },
  { id: 'dalhousie', name: 'Dalhousie', city: 'Dalhousie', state: 'Himachal Pradesh', type: 'CITY', lat: 32.5387, lng: 75.9710, popular: true },
  { id: 'khajjiar', name: 'Khajjiar', city: 'Khajjiar', state: 'Himachal Pradesh', type: 'LANDMARK', lat: 32.5556, lng: 76.0653 },
  { id: 'hamirpur', name: 'Hamirpur (HP)', city: 'Hamirpur', state: 'Himachal Pradesh', type: 'CITY', lat: 31.6862, lng: 76.5213 },
  { id: 'una', name: 'Una', city: 'Una', state: 'Himachal Pradesh', type: 'CITY', lat: 31.4685, lng: 76.2708 },
  { id: 'jibhi', name: 'Jibhi', city: 'Jibhi', state: 'Himachal Pradesh', type: 'CITY', lat: 31.7419, lng: 77.4243, popular: true },
  { id: 'tirthan', name: 'Tirthan Valley (Gushaini)', city: 'Kullu', state: 'Himachal Pradesh', type: 'LANDMARK', lat: 31.7531, lng: 77.5275 },
  { id: 'kaza', name: 'Kaza, Spiti Valley', city: 'Kaza', state: 'Himachal Pradesh', type: 'CITY', lat: 32.2311, lng: 78.0748, popular: true },
  { id: 'pgimer', name: 'PGIMER, Chandigarh', city: 'Chandigarh', state: 'Chandigarh', type: 'LANDMARK', lat: 30.7650, lng: 76.7760, popular: true },
];

/**
 * Runtime station registry. The static LOCATIONS above stay as the
 * offline/SSR fallback; when the API is reachable the admin-managed
 * stations list replaces it (same ids). See Admin → Stations.
 */
let runtimeLocationsCache: Location[] | undefined;

export function setRuntimeLocations(list: Location[]): void {
  if (Array.isArray(list) && list.length > 0) runtimeLocationsCache = list;
}

export function getLocations(): Location[] {
  return runtimeLocationsCache && runtimeLocationsCache.length > 0 ? runtimeLocationsCache : LOCATIONS;
}

export function getLocationByIdRuntime(id: string): Location | undefined {
  const fromRuntime = runtimeLocationsCache?.find((l) => l.id === id);
  if (fromRuntime) return fromRuntime;
  return LOCATIONS.find((l) => l.id === id);
}

export const VEHICLE_CATEGORIES: VehicleCategory[] = [
  {
    slug: 'HATCHBACK',
    name: 'Hatchback',
    shortName: 'Hatchback',
    description: 'Compact & budget-friendly for light luggage.',
    seats: 4,
    bags: 2,
    ac: true,
    idealFor: ['Solo / couple', 'Budget trips', 'Light luggage'],
    image: '/images/vehicles/hatchback.svg',
    tags: ['Best value'],
    startingPerKmPaise: 1200,
  },
  {
    slug: 'SEDAN',
    name: 'Sedan',
    shortName: 'Sedan',
    description: 'Comfortable sedans like Dzire / Etios. Most popular.',
    seats: 4,
    bags: 3,
    ac: true,
    idealFor: ['Small families', 'Airport runs', 'Weekend getaways'],
    image: '/images/vehicles/sedan.svg',
    tags: ['Most popular'],
    startingPerKmPaise: 1400,
  },
  {
    slug: 'SUV_ERtIGA',
    name: 'SUV (Ertiga)',
    shortName: 'Ertiga',
    description: 'Extra space for family and luggage on hill roads.',
    seats: 6,
    bags: 4,
    ac: true,
    idealFor: ['Families', 'Extra luggage', 'Hill comfort'],
    image: '/images/vehicles/ertiga.svg',
    tags: ['Family favourite'],
    startingPerKmPaise: 1700,
  },
  {
    slug: 'SUV_INNOVA_CRYSTA',
    name: 'Premium SUV (Innova Crysta)',
    shortName: 'Innova Crysta',
    description: 'Premium comfort for long mountain drives.',
    seats: 6,
    bags: 5,
    ac: true,
    idealFor: ['Long trips', 'Premium comfort', 'Groups'],
    image: '/images/vehicles/innova.svg',
    tags: ['Premium'],
    startingPerKmPaise: 2000,
  },
  {
    slug: 'TEMPO_TRAVELLER_12',
    name: 'Tempo Traveller (12 Seater)',
    shortName: 'Tempo 12',
    description: 'For group trips, pilgrimages and family outings.',
    seats: 12,
    bags: 10,
    ac: true,
    idealFor: ['Groups', 'Pilgrimages', 'Office trips'],
    image: '/images/vehicles/tempo.svg',
    tags: ['Groups'],
    startingPerKmPaise: 2800,
  },
];

export const ROUTES: Route[] = [
  { id: 'r-chd-shimla', slug: 'chandigarh-to-shimla-taxi', fromId: 'chd-city', toId: 'shimla', distanceMeters: 115000, durationSeconds: 14400, isHillRoute: true, tollPaise: 15000, stateTaxPaise: 0, parkingPaise: 0, popular: true, notes: 'Via NH5. Scenic Kalka-Shimla hills.' },
  { id: 'r-shimla-chd', slug: 'shimla-to-chandigarh-taxi', fromId: 'shimla', toId: 'chd-city', distanceMeters: 115000, durationSeconds: 14400, isHillRoute: true, tollPaise: 15000, stateTaxPaise: 5000, parkingPaise: 0, popular: true },
  { id: 'r-chd-manali', slug: 'chandigarh-to-manali-taxi', fromId: 'chd-city', toId: 'manali', distanceMeters: 310000, durationSeconds: 32400, isHillRoute: true, tollPaise: 45000, stateTaxPaise: 0, parkingPaise: 0, popular: true, notes: 'Via Kiratpur-Manali highway. Atal Tunnel route conditions apply seasonally.' },
  { id: 'r-manali-chd', slug: 'manali-to-chandigarh-taxi', fromId: 'manali', toId: 'chd-city', distanceMeters: 310000, durationSeconds: 32400, isHillRoute: true, tollPaise: 45000, stateTaxPaise: 5000, parkingPaise: 0, popular: true },
  { id: 'r-chd-dharamshala', slug: 'chandigarh-to-dharamshala-taxi', fromId: 'chd-city', toId: 'dharamshala', distanceMeters: 240000, durationSeconds: 21600, isHillRoute: true, tollPaise: 30000, stateTaxPaise: 0, parkingPaise: 0, popular: true },
  { id: 'r-dharamshala-chd', slug: 'dharamshala-to-chandigarh-taxi', fromId: 'dharamshala', toId: 'chd-city', distanceMeters: 240000, durationSeconds: 21600, isHillRoute: true, tollPaise: 30000, stateTaxPaise: 5000, parkingPaise: 0, popular: true },
  { id: 'r-chd-kasauli', slug: 'chandigarh-to-kasauli-taxi', fromId: 'chd-city', toId: 'kasauli', distanceMeters: 60000, durationSeconds: 5400, isHillRoute: true, tollPaise: 5000, stateTaxPaise: 0, parkingPaise: 0, popular: true },
  { id: 'r-chd-dalhousie', slug: 'chandigarh-to-dalhousie-taxi', fromId: 'chd-city', toId: 'dalhousie', distanceMeters: 320000, durationSeconds: 25200, isHillRoute: true, tollPaise: 40000, stateTaxPaise: 0, parkingPaise: 0, popular: true },
  { id: 'r-chd-mandi', slug: 'chandigarh-to-mandi-taxi', fromId: 'chd-city', toId: 'mandi', distanceMeters: 200000, durationSeconds: 18000, isHillRoute: true, tollPaise: 30000, stateTaxPaise: 0, parkingPaise: 0, popular: false },
  { id: 'r-chd-palampur', slug: 'chandigarh-to-palampur-taxi', fromId: 'chd-city', toId: 'palampur', distanceMeters: 250000, durationSeconds: 21600, isHillRoute: true, tollPaise: 35000, stateTaxPaise: 0, parkingPaise: 0, popular: false },
  { id: 'r-chd-mcleodganj', slug: 'chandigarh-to-mcleodganj-taxi', fromId: 'chd-city', toId: 'mcleodganj', distanceMeters: 250000, durationSeconds: 23400, isHillRoute: true, tollPaise: 30000, stateTaxPaise: 0, parkingPaise: 0, popular: true },
  { id: 'r-chd-kullu', slug: 'chandigarh-to-kullu-taxi', fromId: 'chd-city', toId: 'kullu', distanceMeters: 270000, durationSeconds: 28800, isHillRoute: true, tollPaise: 40000, stateTaxPaise: 0, parkingPaise: 0, popular: false },
  { id: 'r-chd-bir', slug: 'chandigarh-to-bir-billing-taxi', fromId: 'chd-city', toId: 'bir-billing', distanceMeters: 280000, durationSeconds: 25200, isHillRoute: true, tollPaise: 35000, stateTaxPaise: 0, parkingPaise: 0, popular: false },
  { id: 'r-chd-solan', slug: 'chandigarh-to-solan-taxi', fromId: 'chd-city', toId: 'solan', distanceMeters: 68000, durationSeconds: 7200, isHillRoute: true, tollPaise: 8000, stateTaxPaise: 0, parkingPaise: 0, popular: false },
  { id: 'r-airport-shimla', slug: 'chandigarh-airport-to-shimla-taxi', fromId: 'chd-airport', toId: 'shimla', distanceMeters: 120000, durationSeconds: 15000, isHillRoute: true, tollPaise: 15000, stateTaxPaise: 0, parkingPaise: 15000, popular: true, notes: 'Airport pickup with flight tracking.' },
  { id: 'r-airport-manali', slug: 'chandigarh-airport-to-manali-taxi', fromId: 'chd-airport', toId: 'manali', distanceMeters: 315000, durationSeconds: 33000, isHillRoute: true, tollPaise: 45000, stateTaxPaise: 0, parkingPaise: 15000, popular: true },
  { id: 'r-chd-airport-drop', slug: 'chandigarh-to-airport-taxi', fromId: 'chd-city', toId: 'chd-airport', distanceMeters: 15000, durationSeconds: 1800, isHillRoute: false, tollPaise: 0, stateTaxPaise: 0, parkingPaise: 0, popular: false },
  { id: 'r-chd-jibhi', slug: 'chandigarh-to-jibhi-taxi', fromId: 'chd-city', toId: 'jibhi', distanceMeters: 245000, durationSeconds: 27000, isHillRoute: true, tollPaise: 30000, stateTaxPaise: 0, parkingPaise: 0, popular: true, notes: 'Via Aut tunnel, then Tirthan valley road. Jalori Pass conditions apply.' },
  { id: 'r-chd-kaza', slug: 'chandigarh-to-kaza-spiti-taxi', fromId: 'chd-city', toId: 'kaza', distanceMeters: 420000, durationSeconds: 39600, isHillRoute: true, tollPaise: 45000, stateTaxPaise: 5000, parkingPaise: 0, popular: true, notes: 'Spiti circuit via Shimla–Kinnaur or Manali–Kunzum (seasonal). Snow-Ready recommended.' },
  { id: 'r-chd-kasol', slug: 'chandigarh-to-kasol-taxi', fromId: 'chd-city', toId: 'kasol', distanceMeters: 290000, durationSeconds: 28800, isHillRoute: true, tollPaise: 40000, stateTaxPaise: 0, parkingPaise: 0, popular: true },
  { id: 'r-shimla-manali', slug: 'shimla-to-manali-taxi', fromId: 'shimla', toId: 'manali', distanceMeters: 245000, durationSeconds: 27000, isHillRoute: true, tollPaise: 35000, stateTaxPaise: 0, parkingPaise: 0, popular: false, notes: 'Intra-Himachal route.' },
  { id: 'r-manali-dharamshala', slug: 'manali-to-dharamshala-taxi', fromId: 'manali', toId: 'dharamshala', distanceMeters: 215000, durationSeconds: 21600, isHillRoute: true, tollPaise: 30000, stateTaxPaise: 0, parkingPaise: 0, popular: false, notes: 'Intra-Himachal route via Mandi.' },
];

export const FARE_RULES: FareRule[] = [
  // ONE_WAY
  { vehicleCategorySlug: 'HATCHBACK', bookingType: 'ONE_WAY', baseFarePaise: 0, perKmPaise: 1200, minKm: 130, minKmPerDay: 250, driverAllowancePerNightPaise: 25000, driverAllowancePerDayPaise: 25000, nightChargePaise: 20000, nightStartHour: 22, nightEndHour: 5, gstRateBps: 500, hillMultiplierBps: 11000, airportFeePaise: 12000, platformFeePaise: 0 },
  { vehicleCategorySlug: 'SEDAN', bookingType: 'ONE_WAY', baseFarePaise: 0, perKmPaise: 1400, minKm: 130, minKmPerDay: 250, driverAllowancePerNightPaise: 30000, driverAllowancePerDayPaise: 30000, nightChargePaise: 25000, nightStartHour: 22, nightEndHour: 5, gstRateBps: 500, hillMultiplierBps: 11000, airportFeePaise: 15000, platformFeePaise: 0 },
  { vehicleCategorySlug: 'SUV_ERtIGA', bookingType: 'ONE_WAY', baseFarePaise: 0, perKmPaise: 1700, minKm: 130, minKmPerDay: 250, driverAllowancePerNightPaise: 35000, driverAllowancePerDayPaise: 35000, nightChargePaise: 25000, nightStartHour: 22, nightEndHour: 5, gstRateBps: 500, hillMultiplierBps: 11000, airportFeePaise: 15000, platformFeePaise: 0 },
  { vehicleCategorySlug: 'SUV_INNOVA_CRYSTA', bookingType: 'ONE_WAY', baseFarePaise: 0, perKmPaise: 2000, minKm: 130, minKmPerDay: 250, driverAllowancePerNightPaise: 40000, driverAllowancePerDayPaise: 40000, nightChargePaise: 30000, nightStartHour: 22, nightEndHour: 5, gstRateBps: 500, hillMultiplierBps: 11000, airportFeePaise: 20000, platformFeePaise: 0 },
  { vehicleCategorySlug: 'TEMPO_TRAVELLER_12', bookingType: 'ONE_WAY', baseFarePaise: 0, perKmPaise: 2800, minKm: 150, minKmPerDay: 300, driverAllowancePerNightPaise: 50000, driverAllowancePerDayPaise: 50000, nightChargePaise: 35000, nightStartHour: 22, nightEndHour: 5, gstRateBps: 500, hillMultiplierBps: 11000, airportFeePaise: 25000, platformFeePaise: 0 },

  // ROUND_TRIP (same rates, minKmPerDay applies)
  { vehicleCategorySlug: 'HATCHBACK', bookingType: 'ROUND_TRIP', baseFarePaise: 0, perKmPaise: 1150, minKm: 130, minKmPerDay: 250, driverAllowancePerNightPaise: 25000, driverAllowancePerDayPaise: 25000, nightChargePaise: 20000, nightStartHour: 22, nightEndHour: 5, gstRateBps: 500, hillMultiplierBps: 11000, airportFeePaise: 12000, platformFeePaise: 0 },
  { vehicleCategorySlug: 'SEDAN', bookingType: 'ROUND_TRIP', baseFarePaise: 0, perKmPaise: 1350, minKm: 130, minKmPerDay: 250, driverAllowancePerNightPaise: 30000, driverAllowancePerDayPaise: 30000, nightChargePaise: 25000, nightStartHour: 22, nightEndHour: 5, gstRateBps: 500, hillMultiplierBps: 11000, airportFeePaise: 15000, platformFeePaise: 0 },
  { vehicleCategorySlug: 'SUV_ERtIGA', bookingType: 'ROUND_TRIP', baseFarePaise: 0, perKmPaise: 1600, minKm: 130, minKmPerDay: 250, driverAllowancePerNightPaise: 35000, driverAllowancePerDayPaise: 35000, nightChargePaise: 25000, nightStartHour: 22, nightEndHour: 5, gstRateBps: 500, hillMultiplierBps: 11000, airportFeePaise: 15000, platformFeePaise: 0 },
  { vehicleCategorySlug: 'SUV_INNOVA_CRYSTA', bookingType: 'ROUND_TRIP', baseFarePaise: 0, perKmPaise: 1900, minKm: 130, minKmPerDay: 250, driverAllowancePerNightPaise: 40000, driverAllowancePerDayPaise: 40000, nightChargePaise: 30000, nightStartHour: 22, nightEndHour: 5, gstRateBps: 500, hillMultiplierBps: 11000, airportFeePaise: 20000, platformFeePaise: 0 },
  { vehicleCategorySlug: 'TEMPO_TRAVELLER_12', bookingType: 'ROUND_TRIP', baseFarePaise: 0, perKmPaise: 2600, minKm: 150, minKmPerDay: 300, driverAllowancePerNightPaise: 50000, driverAllowancePerDayPaise: 50000, nightChargePaise: 35000, nightStartHour: 22, nightEndHour: 5, gstRateBps: 500, hillMultiplierBps: 11000, airportFeePaise: 25000, platformFeePaise: 0 },

  // LOCAL_HOURLY (package based - simplified for demo)
  { vehicleCategorySlug: 'HATCHBACK', bookingType: 'LOCAL_HOURLY', baseFarePaise: 180000, perKmPaise: 1200, minKm: 40, minKmPerDay: 40, driverAllowancePerNightPaise: 0, driverAllowancePerDayPaise: 0, nightChargePaise: 20000, nightStartHour: 22, nightEndHour: 5, gstRateBps: 500, hillMultiplierBps: 10000, airportFeePaise: 0, platformFeePaise: 0, localPackageHours: 8, localPackageKm: 80, localPackagePaise: 220000 },
  { vehicleCategorySlug: 'SEDAN', bookingType: 'LOCAL_HOURLY', baseFarePaise: 200000, perKmPaise: 1400, minKm: 40, minKmPerDay: 40, driverAllowancePerNightPaise: 0, driverAllowancePerDayPaise: 0, nightChargePaise: 25000, nightStartHour: 22, nightEndHour: 5, gstRateBps: 500, hillMultiplierBps: 10000, airportFeePaise: 0, platformFeePaise: 0, localPackageHours: 8, localPackageKm: 80, localPackagePaise: 250000 },
  { vehicleCategorySlug: 'SUV_ERtIGA', bookingType: 'LOCAL_HOURLY', baseFarePaise: 240000, perKmPaise: 1700, minKm: 40, minKmPerDay: 40, driverAllowancePerNightPaise: 0, driverAllowancePerDayPaise: 0, nightChargePaise: 25000, nightStartHour: 22, nightEndHour: 5, gstRateBps: 500, hillMultiplierBps: 10000, airportFeePaise: 0, platformFeePaise: 0, localPackageHours: 8, localPackageKm: 80, localPackagePaise: 320000 },
  { vehicleCategorySlug: 'SUV_INNOVA_CRYSTA', bookingType: 'LOCAL_HOURLY', baseFarePaise: 300000, perKmPaise: 2000, minKm: 40, minKmPerDay: 40, driverAllowancePerNightPaise: 0, driverAllowancePerDayPaise: 0, nightChargePaise: 30000, nightStartHour: 22, nightEndHour: 5, gstRateBps: 500, hillMultiplierBps: 10000, airportFeePaise: 0, platformFeePaise: 0, localPackageHours: 8, localPackageKm: 80, localPackagePaise: 380000 },
  { vehicleCategorySlug: 'TEMPO_TRAVELLER_12', bookingType: 'LOCAL_HOURLY', baseFarePaise: 450000, perKmPaise: 2800, minKm: 40, minKmPerDay: 40, driverAllowancePerNightPaise: 0, driverAllowancePerDayPaise: 0, nightChargePaise: 35000, nightStartHour: 22, nightEndHour: 5, gstRateBps: 500, hillMultiplierBps: 10000, airportFeePaise: 0, platformFeePaise: 0, localPackageHours: 8, localPackageKm: 80, localPackagePaise: 550000 },

  // AIRPORT_TRANSFER (use one-way rates + airport fee)
  { vehicleCategorySlug: 'HATCHBACK', bookingType: 'AIRPORT_TRANSFER', baseFarePaise: 0, perKmPaise: 1200, minKm: 40, minKmPerDay: 250, driverAllowancePerNightPaise: 25000, driverAllowancePerDayPaise: 25000, nightChargePaise: 20000, nightStartHour: 22, nightEndHour: 5, gstRateBps: 500, hillMultiplierBps: 11000, airportFeePaise: 12000, platformFeePaise: 0 },
  { vehicleCategorySlug: 'SEDAN', bookingType: 'AIRPORT_TRANSFER', baseFarePaise: 0, perKmPaise: 1400, minKm: 40, minKmPerDay: 250, driverAllowancePerNightPaise: 30000, driverAllowancePerDayPaise: 30000, nightChargePaise: 25000, nightStartHour: 22, nightEndHour: 5, gstRateBps: 500, hillMultiplierBps: 11000, airportFeePaise: 15000, platformFeePaise: 0 },
  { vehicleCategorySlug: 'SUV_ERtIGA', bookingType: 'AIRPORT_TRANSFER', baseFarePaise: 0, perKmPaise: 1700, minKm: 40, minKmPerDay: 250, driverAllowancePerNightPaise: 35000, driverAllowancePerDayPaise: 35000, nightChargePaise: 25000, nightStartHour: 22, nightEndHour: 5, gstRateBps: 500, hillMultiplierBps: 11000, airportFeePaise: 15000, platformFeePaise: 0 },
  { vehicleCategorySlug: 'SUV_INNOVA_CRYSTA', bookingType: 'AIRPORT_TRANSFER', baseFarePaise: 0, perKmPaise: 2000, minKm: 40, minKmPerDay: 250, driverAllowancePerNightPaise: 40000, driverAllowancePerDayPaise: 40000, nightChargePaise: 30000, nightStartHour: 22, nightEndHour: 5, gstRateBps: 500, hillMultiplierBps: 11000, airportFeePaise: 20000, platformFeePaise: 0 },
  { vehicleCategorySlug: 'TEMPO_TRAVELLER_12', bookingType: 'AIRPORT_TRANSFER', baseFarePaise: 0, perKmPaise: 2800, minKm: 40, minKmPerDay: 300, driverAllowancePerNightPaise: 50000, driverAllowancePerDayPaise: 50000, nightChargePaise: 35000, nightStartHour: 22, nightEndHour: 5, gstRateBps: 500, hillMultiplierBps: 11000, airportFeePaise: 25000, platformFeePaise: 0 },
];

export const ADD_ONS: AddOn[] = [
  { code: 'EXTRA_LUGGAGE_CARRIER', label: 'Roof carrier', description: 'Extra luggage space on top', pricePaise: 30000, perDay: false, icon: 'luggage' },
  { code: 'PET_FRIENDLY', label: 'Pet friendly', description: 'Bring your pet along (carrier recommended)', pricePaise: 30000, perDay: false, icon: 'paw' },
  { code: 'CHILD_SEAT', label: 'Child seat', description: 'Safety seat for little ones', pricePaise: 15000, perDay: true, icon: 'baby' },
  { code: 'SNOW_CHAINS', label: 'Snow chains', description: 'For winter hill routes (seasonal)', pricePaise: 50000, perDay: false, icon: 'snowflake' },
  { code: 'COMFORT_KIT', label: 'Comfort kit', description: 'Water, mints, sickness bags, tissues', pricePaise: 9900, perDay: false, icon: 'heart' },
  { code: 'WHEELCHAIR_FRIENDLY', label: 'Wheelchair-friendly vehicle', description: 'Easy-access vehicle + attendant seat (Care Ride)', pricePaise: 25000, perDay: false, icon: 'heart' },
  { code: 'WAIT_AT_HOSPITAL', label: 'Wait-at-hospital package', description: 'Driver waits up to 4 hrs at hospital (Care Ride)', pricePaise: 49900, perDay: false, icon: 'clock' },
  { code: 'FRONT_SEAT_RESERVATION', label: 'Front seat reservation', description: 'For motion sickness / elderly travellers', pricePaise: 0, perDay: false, icon: 'heart' },
];

export function getLocationById(id: string): Location | undefined {
  return getLocationByIdRuntime(id);
}

export function getRouteById(id: string): Route | undefined {
  return ROUTES.find((r) => r.id === id);
}

export function getRouteBySlug(slug: string): Route | undefined {
  return ROUTES.find((r) => r.slug === slug);
}

export function findRoute(fromId: string, toId: string): Route | undefined {
  return ROUTES.find((r) => r.fromId === fromId && r.toId === toId);
}

export function getFareRule(category: VehicleCategory['slug'], bookingType: BookingType): FareRule | undefined {
  return FARE_RULES.find((r) => r.vehicleCategorySlug === category && r.bookingType === bookingType)
    ?? FARE_RULES.find((r) => r.vehicleCategorySlug === category && r.bookingType === 'ONE_WAY');
}

export function getPopularRoutes(): Route[] {
  return ROUTES.filter((r) => r.popular);
}

export function getRouteLabel(route: Route): { from: Location; to: Location } | null {
  const from = getLocationById(route.fromId);
  const to = getLocationById(route.toId);
  if (!from || !to) return null;
  return { from, to };
}
