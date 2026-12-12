/**
 * GiriCab seed data (Phase 0/1)
 * Run: pnpm db:seed
 *
 * Seeds: region, cities, locations, routes, fare rules, sample vendor/drivers/vehicles,
 * RBAC roles/permissions, sample coupons, and road alerts.
 */
import { PrismaClient, RegionStatus, VehicleCategorySlug, BookingType, LocationType, DocumentStatus } from '@prisma/client';

const prisma = new PrismaClient();

async function main() {
  console.log('Seeding GiriCab...');

  // ---- Region ----
  const region = await prisma.region.upsert({
    where: { slug: 'himachal-chandigarh' },
    update: { name: 'Himachal–Chandigarh', status: RegionStatus.LIVE },
    create: {
      slug: 'himachal-chandigarh',
      name: 'Himachal–Chandigarh',
      status: RegionStatus.LIVE,
      launchDate: new Date('2026-12-15'),
      timezone: 'Asia/Kolkata',
      currency: 'INR',
      supportPhone: '+919800000000',
      supportWhatsapp: '+919800000000',
      languages: ['en', 'hi', 'pa'],
    },
  });

  await prisma.regionConfig.upsert({
    where: { regionId: region.id },
    update: {},
    create: {
      regionId: region.id,
      defaultAdvancePercentBps: 2000,
      freeCancellationHours: 24,
      nightStartHour: 22,
      nightEndHour: 5,
      airportWaitMinutesFree: 60,
      defaultWaitMinutesFree: 45,
      waitChargePerHourPaise: 10000,
      cancellationPolicy: {
        slabs: [
          { hoursBeforePickupGt: 24, refundPercent: 100 },
          { hoursBeforePickupGt: 12, refundPercent: 75 },
          { hoursBeforePickupGt: 4, refundPercent: 50 },
          { hoursBeforePickupGt: 0, refundPercent: 0 },
        ],
      },
    },
  });

  // Feature flags
  const flags = [
    ['ROAD_BOARD', true],
    ['CARE_RIDE', false],
    ['SNOW_READY', true],
    ['SEAT_SHARING', false],
    ['EMPTY_LEG_DEALS', false],
  ] as const;
  for (const [key, enabled] of flags) {
    await prisma.regionFeatureFlag.upsert({
      where: { regionId_key: { regionId: region.id, key } },
      update: { enabled },
      create: { regionId: region.id, key, enabled },
    });
  }

  // ---- Cities ----
  const citiesData = [
    { name: 'Chandigarh', state: 'Chandigarh', slug: 'chandigarh', lat: 30.7333, lng: 76.7794, isHub: true },
    { name: 'Mohali', state: 'Punjab', slug: 'mohali', lat: 30.7046, lng: 76.7179, isHub: true },
    { name: 'Panchkula', state: 'Haryana', slug: 'panchkula', lat: 30.6942, lng: 76.8606, isHub: true },
    { name: 'Zirakpur', state: 'Punjab', slug: 'zirakpur', lat: 30.6426, lng: 76.8173, isHub: false },
    { name: 'Kharar', state: 'Punjab', slug: 'kharar', lat: 30.7460, lng: 76.6469, isHub: false },
    { name: 'Shimla', state: 'Himachal Pradesh', slug: 'shimla', lat: 31.1048, lng: 77.1734, isHub: true },
    { name: 'Kufri', state: 'Himachal Pradesh', slug: 'kufri', lat: 31.0979, lng: 77.2678, isHub: false },
    { name: 'Solan', state: 'Himachal Pradesh', slug: 'solan', lat: 30.9045, lng: 77.0967, isHub: false },
    { name: 'Kasauli', state: 'Himachal Pradesh', slug: 'kasauli', lat: 30.8986, lng: 76.9654, isHub: false },
    { name: 'Manali', state: 'Himachal Pradesh', slug: 'manali', lat: 32.2396, lng: 77.1887, isHub: true },
    { name: 'Kullu', state: 'Himachal Pradesh', slug: 'kullu', lat: 31.9592, lng: 77.1089, isHub: false },
    { name: 'Kasol', state: 'Himachal Pradesh', slug: 'kasol', lat: 32.0100, lng: 77.3150, isHub: false },
    { name: 'Mandi', state: 'Himachal Pradesh', slug: 'mandi', lat: 31.7084, lng: 76.9320, isHub: false },
    { name: 'Bilaspur', state: 'Himachal Pradesh', slug: 'bilaspur-hp', lat: 31.3407, lng: 76.7566, isHub: false },
    { name: 'Dharamshala', state: 'Himachal Pradesh', slug: 'dharamshala', lat: 32.2190, lng: 76.3234, isHub: true },
    { name: 'McLeodganj', state: 'Himachal Pradesh', slug: 'mcleodganj', lat: 32.2426, lng: 76.3213, isHub: false },
    { name: 'Palampur', state: 'Himachal Pradesh', slug: 'palampur', lat: 32.1109, lng: 76.5363, isHub: false },
    { name: 'Dalhousie', state: 'Himachal Pradesh', slug: 'dalhousie', lat: 32.5387, lng: 75.9710, isHub: false },
    { name: 'Hamirpur', state: 'Himachal Pradesh', slug: 'hamirpur', lat: 31.6862, lng: 76.5213, isHub: false },
    { name: 'Una', state: 'Himachal Pradesh', slug: 'una', lat: 31.4685, lng: 76.2708, isHub: false },
  ];

  const cityMap = new Map<string, string>();
  for (const c of citiesData) {
    const city = await prisma.city.upsert({
      where: { regionId_slug: { regionId: region.id, slug: c.slug } },
      update: { name: c.name, state: c.state, lat: c.lat, lng: c.lng, isHub: c.isHub },
      create: { regionId: region.id, ...c },
    });
    cityMap.set(c.slug, city.id);
  }

  // ---- Key locations (airport, railway, bus stands) ----
  const chdId = cityMap.get('chandigarh')!;
  const locations = [
    { name: 'Chandigarh International Airport (IXC)', type: LocationType.AIRPORT, citySlug: 'chandigarh', lat: 30.6735, lng: 76.7885 },
    { name: 'Chandigarh Railway Station', type: LocationType.RAILWAY, citySlug: 'chandigarh', lat: 30.7023, lng: 76.8222 },
    { name: 'ISBT Sector 17, Chandigarh', type: LocationType.BUS_STAND, citySlug: 'chandigarh', lat: 30.7412, lng: 76.7821 },
    { name: 'ISBT Sector 43, Chandigarh', type: LocationType.BUS_STAND, citySlug: 'chandigarh', lat: 30.7176, lng: 76.7462 },
  ];
  for (const loc of locations) {
    const existing = await prisma.location.findFirst({ where: { name: loc.name } });
    if (!existing) {
      await prisma.location.create({
        data: { name: loc.name, type: loc.type, cityId: cityMap.get(loc.citySlug), lat: loc.lat, lng: loc.lng, state: 'Chandigarh' },
      });
    }
  }

  // ---- Routes ----
  const routesData = [
    { slug: 'chandigarh-to-shimla-taxi', from: 'chandigarh', to: 'shimla', km: 115, mins: 240, hill: true, toll: 15000, stateTax: 0, parking: 0 },
    { slug: 'shimla-to-chandigarh-taxi', from: 'shimla', to: 'chandigarh', km: 115, mins: 240, hill: true, toll: 15000, stateTax: 5000, parking: 0 },
    { slug: 'chandigarh-to-manali-taxi', from: 'chandigarh', to: 'manali', km: 310, mins: 540, hill: true, toll: 45000, stateTax: 0, parking: 0 },
    { slug: 'manali-to-chandigarh-taxi', from: 'manali', to: 'chandigarh', km: 310, mins: 540, hill: true, toll: 45000, stateTax: 5000, parking: 0 },
    { slug: 'chandigarh-to-dharamshala-taxi', from: 'chandigarh', to: 'dharamshala', km: 240, mins: 360, hill: true, toll: 30000, stateTax: 0, parking: 0 },
    { slug: 'dharamshala-to-chandigarh-taxi', from: 'dharamshala', to: 'chandigarh', km: 240, mins: 360, hill: true, toll: 30000, stateTax: 5000, parking: 0 },
    { slug: 'chandigarh-to-kasauli-taxi', from: 'chandigarh', to: 'kasauli', km: 60, mins: 90, hill: true, toll: 5000, stateTax: 0, parking: 0 },
    { slug: 'chandigarh-to-dalhousie-taxi', from: 'chandigarh', to: 'dalhousie', km: 320, mins: 420, hill: true, toll: 40000, stateTax: 0, parking: 0 },
    { slug: 'chandigarh-to-mandi-taxi', from: 'chandigarh', to: 'mandi', km: 200, mins: 300, hill: true, toll: 30000, stateTax: 0, parking: 0 },
    { slug: 'chandigarh-to-palampur-taxi', from: 'chandigarh', to: 'palampur', km: 250, mins: 360, hill: true, toll: 35000, stateTax: 0, parking: 0 },
    { slug: 'chandigarh-to-mcleodganj-taxi', from: 'chandigarh', to: 'mcleodganj', km: 250, mins: 390, hill: true, toll: 30000, stateTax: 0, parking: 0 },
    { slug: 'chandigarh-airport-to-shimla-taxi', from: 'chandigarh', to: 'shimla', km: 120, mins: 250, hill: true, toll: 15000, stateTax: 0, parking: 15000 },
    { slug: 'chandigarh-airport-to-manali-taxi', from: 'chandigarh', to: 'manali', km: 315, mins: 550, hill: true, toll: 45000, stateTax: 0, parking: 15000 },
  ];

  const routeMap = new Map<string, string>();
  for (const r of routesData) {
    const fromCityId = cityMap.get(r.from);
    const toCityId = cityMap.get(r.to);
    if (!fromCityId || !toCityId) continue;
    const route = await prisma.route.upsert({
      where: { regionId_slug: { regionId: region.id, slug: r.slug } },
      update: {
        distanceMeters: r.km * 1000,
        typicalDurationSeconds: r.mins * 60,
        isHillRoute: r.hill,
        tollPaise: r.toll,
        stateTaxPaise: r.stateTax,
        parkingPaise: r.parking,
      },
      create: {
        regionId: region.id,
        slug: r.slug,
        fromCityId,
        toCityId,
        distanceMeters: r.km * 1000,
        typicalDurationSeconds: r.mins * 60,
        isHillRoute: r.hill,
        tollPaise: r.toll,
        stateTaxPaise: r.stateTax,
        parkingPaise: r.parking,
      },
    });
    routeMap.set(r.slug, route.id);
  }

  // ---- Fare rules (defaults per category, region-level) ----
  const categories: Array<{ slug: VehicleCategorySlug; perKm: number; minKm: number; minKmDay: number; night: number; driverNight: number; airport: number }> = [
    { slug: VehicleCategorySlug.HATCHBACK, perKm: 1200, minKm: 130, minKmDay: 250, night: 20000, driverNight: 25000, airport: 12000 },
    { slug: VehicleCategorySlug.SEDAN, perKm: 1400, minKm: 130, minKmDay: 250, night: 25000, driverNight: 30000, airport: 15000 },
    { slug: VehicleCategorySlug.SUV_ERtIGA, perKm: 1700, minKm: 130, minKmDay: 250, night: 25000, driverNight: 35000, airport: 15000 },
    { slug: VehicleCategorySlug.SUV_INNOVA_CRYSTA, perKm: 2000, minKm: 130, minKmDay: 250, night: 30000, driverNight: 40000, airport: 20000 },
    { slug: VehicleCategorySlug.TEMPO_TRAVELLER_12, perKm: 2800, minKm: 150, minKmDay: 300, night: 35000, driverNight: 50000, airport: 25000 },
  ];

  const bookingTypes: BookingType[] = [BookingType.ONE_WAY, BookingType.ROUND_TRIP, BookingType.AIRPORT_TRANSFER, BookingType.LOCAL_HOURLY];

  for (const cat of categories) {
    for (const bt of bookingTypes) {
      const perKm = bt === BookingType.ROUND_TRIP ? Math.round(cat.perKm * 0.95) : cat.perKm;
      const minKm = bt === BookingType.AIRPORT_TRANSFER ? 40 : (bt === BookingType.LOCAL_HOURLY ? 40 : cat.minKm);
      // Upsert by a synthetic unique key via findFirst+create/update pattern
      const existing = await prisma.fareRule.findFirst({
        where: { regionId: region.id, routeId: null, vehicleCategory: cat.slug, bookingType: bt, isActive: true },
      });
      const data = {
        regionId: region.id,
        routeId: null as string | null,
        vehicleCategory: cat.slug,
        bookingType: bt,
        baseFarePaise: bt === BookingType.LOCAL_HOURLY ? (cat.perKm * 100) : 0,
        perKmPaise: perKm,
        minKm,
        minKmPerDay: cat.minKmDay,
        driverAllowancePerNightPaise: cat.driverNight,
        driverAllowancePerDayPaise: cat.driverNight,
        nightChargePaise: cat.night,
        nightStartHour: 22,
        nightEndHour: 5,
        airportFeePaise: cat.airport,
        platformFeePaise: 0,
        gstRateBps: 500,
        hillMultiplierBps: 11000,
        isActive: true,
        version: 'seed-v1',
      };
      if (existing) {
        await prisma.fareRule.update({ where: { id: existing.id }, data });
      } else {
        await prisma.fareRule.create({ data });
      }
    }
  }

  // ---- Sample vendor / drivers / vehicles ----
  const vendorUser = await prisma.user.upsert({
    where: { phone: '+919900000001' },
    update: {},
    create: { phone: '+919900000001', name: 'Himalayan Fleet', phoneVerified: true },
  });
  const vendor = await prisma.vendor.upsert({
    where: { userId: vendorUser.id },
    update: {},
    create: {
      userId: vendorUser.id,
      businessName: 'Himalayan Fleet Services',
      contactName: 'Rajesh Kumar',
      phone: '+919900000001',
      email: 'fleet@example.com',
      commissionBps: 1200,
    },
  });

  const driverSamples = [
    { phone: '+919900000101', first: 'Suresh', last: 'Thakur', hill: true, years: 8, snow: true, rating: 4.9, trips: 420 },
    { phone: '+919900000102', first: 'Amit', last: 'Sharma', hill: true, years: 5, snow: false, rating: 4.7, trips: 210 },
    { phone: '+919900000103', first: 'Vikram', last: 'Rana', hill: true, years: 10, snow: true, rating: 4.8, trips: 560 },
  ];

  for (let i = 0; i < driverSamples.length; i++) {
    const d = driverSamples[i];
    const user = await prisma.user.upsert({
      where: { phone: d.phone },
      update: { name: `${d.first} ${d.last}` },
      create: { phone: d.phone, name: `${d.first} ${d.last}`, phoneVerified: true },
    });
    const driver = await prisma.driver.upsert({
      where: { userId: user.id },
      update: { isHillCertified: d.hill, ratingAvg: d.rating as any, tripsCompleted: d.trips },
      create: {
        userId: user.id,
        vendorId: vendor.id,
        firstName: d.first,
        lastName: d.last,
        isActive: true,
        isVerified: true,
        isHillCertified: d.hill,
        hillExperienceYears: d.years,
        snowDrivingExperience: d.snow,
        policeVerified: true,
        ratingAvg: d.rating as any,
        ratingCount: Math.max(10, Math.floor(d.trips / 3)),
        tripsCompleted: d.trips,
        languages: ['hi', 'en', 'pa'],
      },
    });

    // Attach a sample vehicle to first two drivers
    if (i < 2) {
      const v = i === 0
        ? { cat: VehicleCategorySlug.SEDAN, make: 'Maruti', model: 'Dzire', year: 2023, color: 'White', plate: 'HP01AB1234', seats: 4, bags: 3 }
        : { cat: VehicleCategorySlug.SUV_ERtIGA, make: 'Maruti', model: 'Ertiga', year: 2024, color: 'Silver', plate: 'HP02CD5678', seats: 6, bags: 4 };
      await prisma.vehicle.upsert({
        where: { plateNumber: v.plate },
        update: {},
        create: {
          vendorId: vendor.id,
          driverId: driver.id,
          categorySlug: v.cat,
          make: v.make,
          model: v.model,
          year: v.year,
          color: v.color,
          plateNumber: v.plate,
          fuelType: 'PETROL' as any,
          seats: v.seats,
          bags: v.bags,
          ac: true,
          isActive: true,
          isVerified: true,
          permitExpiry: new Date('2027-12-31'),
          insuranceExpiry: new Date('2027-06-30'),
          pucExpiry: new Date('2027-03-31'),
          photoUrls: [],
        },
      });
    }
  }

  // ---- Coupons ----
  await prisma.coupon.upsert({
    where: { code: 'GIRIFIRST' },
    update: {},
    create: {
      code: 'GIRIFIRST',
      type: 'PERCENT',
      value: 1000, // 10% in bps
      maxDiscountPaise: 20000,
      minBookingTotalPaise: 100000,
      validFrom: new Date('2026-01-01'),
      validUntil: new Date('2027-12-31'),
      usageLimit: 1000,
      isActive: true,
      regionId: region.id,
    },
  });

  // ---- Road alerts (sample) ----
  const alertCount = await prisma.roadAlert.count();
  if (alertCount === 0) {
    await prisma.roadAlert.createMany({
      data: [
        { regionId: region.id, title: 'Normal traffic', routeLabel: 'Chandigarh – Shimla (NH5)', severity: 'CLEAR', status: 'OPEN', message: 'Normal traffic. Light fog possible early morning near Solan.', source: 'OPS', isActive: true },
        { regionId: region.id, title: 'Roadwork delay', routeLabel: 'Kiratpur – Manali Highway', severity: 'WARNING', status: 'OPEN', message: '4-laning work near Sundernagar. Add 30–45 min buffer.', source: 'OPS', isActive: true },
        { regionId: region.id, title: 'Snow watch', routeLabel: 'Atal Tunnel / Sissu side', severity: 'INFO', status: 'OPEN', message: 'Snow forecast this week. Snow-ready vehicles recommended.', source: 'OPS', isActive: true },
      ],
    });
  }

  // ---- RBAC (core roles & permissions) ----
  const permissions = [
    ['bookings', 'read'], ['bookings', 'create'], ['bookings', 'update'], ['bookings', 'cancel'], ['bookings', 'refund'],
    ['dispatch', 'read'], ['dispatch', 'assign'], ['dispatch', 'reassign'],
    ['drivers', 'read'], ['drivers', 'verify'], ['drivers', 'update'],
    ['vehicles', 'read'], ['vehicles', 'verify'], ['vehicles', 'update'],
    ['fares', 'read'], ['fares', 'edit'], ['fares', 'approve'],
    ['routes', 'read'], ['routes', 'edit'],
    ['payments', 'read'], ['payments', 'refund'], ['payments', 'payout'],
    ['coupons', 'read'], ['coupons', 'edit'], ['coupons', 'approve'],
    ['cms', 'read'], ['cms', 'edit'], ['cms', 'publish'],
    ['reports', 'read'], ['reports', 'export'],
    ['roles', 'read'], ['roles', 'manage'],
    ['settings', 'read'], ['settings', 'manage'],
    ['audit', 'read'],
    ['support', 'read'], ['support', 'update'],
    ['road_alerts', 'read'], ['road_alerts', 'edit'],
  ];
  const permMap = new Map<string, string>();
  for (const [module, action] of permissions) {
    const key = `${module}:${action}`;
    const p = await prisma.permission.upsert({
      where: { key },
      update: {},
      create: { key, module, action, description: `${action} ${module}` },
    });
    permMap.set(key, p.id);
  }

  const roleDefs: Array<{ slug: string; name: string; isSystem: boolean; perms: string[] | '*' }> = [
    { slug: 'super_admin', name: 'Super Admin', isSystem: true, perms: '*' },
    { slug: 'admin', name: 'Admin', isSystem: true, perms: permissions.map(([m,a]) => `${m}:${a}`).filter(k => !k.startsWith('settings:') && k !== 'roles:manage') },
    { slug: 'city_manager', name: 'Region / City Manager', isSystem: true, perms: ['bookings:read','bookings:update','dispatch:read','dispatch:assign','drivers:read','drivers:update','vehicles:read','routes:read','routes:edit','fares:read','coupons:read','coupons:edit','support:read','support:update','road_alerts:read','road_alerts:edit','reports:read'] },
    { slug: 'dispatcher', name: 'Dispatcher', isSystem: true, perms: ['bookings:read','bookings:update','dispatch:read','dispatch:assign','dispatch:reassign','drivers:read','vehicles:read','road_alerts:read'] },
    { slug: 'support_l1', name: 'Support Agent L1', isSystem: true, perms: ['bookings:read','bookings:update','support:read','support:update','road_alerts:read'] },
    { slug: 'finance', name: 'Finance / Accounts', isSystem: true, perms: ['bookings:read','payments:read','payments:refund','payments:payout','reports:read','reports:export'] },
    { slug: 'pricing_manager', name: 'Pricing Manager', isSystem: true, perms: ['fares:read','fares:edit','routes:read','reports:read'] },
    { slug: 'content_marketing', name: 'Content & Marketing Manager', isSystem: true, perms: ['cms:read','cms:edit','cms:publish','coupons:read','coupons:edit','reports:read'] },
  ];

  for (const r of roleDefs) {
    const role = await prisma.role.upsert({
      where: { slug: r.slug },
      update: { name: r.name },
      create: { slug: r.slug, name: r.name, isSystem: r.isSystem },
    });
    const keys = r.perms === '*' ? Array.from(permMap.keys()) : r.perms;
    for (const key of keys) {
      const permId = permMap.get(key);
      if (!permId) continue;
      await prisma.rolePermission.upsert({
        where: { roleId_permissionId: { roleId: role.id, permissionId: permId } },
        update: {},
        create: { roleId: role.id, permissionId: permId },
      });
    }
  }

  console.log('Seed complete.');
  console.log({ region: region.slug, cities: citiesData.length, routes: routesData.length });
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
