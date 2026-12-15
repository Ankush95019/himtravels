import { BadRequestException, ConflictException, ForbiddenException, Injectable, NotFoundException, Inject, ServiceUnavailableException } from '@nestjs/common';
import { randomUUID } from 'crypto';
import { PricingService, type QuoteRequestDto } from '../pricing/pricing.service';
import { PaymentsService } from '../payments/payments.service';
import { PrismaService } from '../../prisma/prisma.service';
import { NotificationsService } from '../notifications/notifications.service';
import { PlatformService } from '../platform/platform.service';
import { assertTransition, type BookingStatus, type BookingAction, type ActorType } from './booking-state.machine';

export interface CreateBookingDto {
  quoteRequest: QuoteRequestDto;
  customer: { name: string; phone: string; email?: string };
  pickupAddress: string;
  dropAddress?: string;
  specialRequests?: string;
  flightNumber?: string;
  trainNumber?: string;
  paymentCollectionType?: 'FULL' | 'PARTIAL_ADVANCE' | 'PAY_DRIVER';
  idempotencyKey?: string;
}

export interface DriverRecord {
  id: string;
  name: string;
  phone: string;
  vehicleNumber: string;
  vehicleModel: string;
  vehicleCategorySlug: string;
  rating: number;
  languages: string[];
  hillCertified: boolean;
  status: 'AVAILABLE' | 'ON_TRIP' | 'OFFLINE' | 'SUSPENDED';
}

export interface BookingRecord {
  id: string;
  bookingNumber: string;
  status: BookingStatus;
  quote: any;
  customer: CreateBookingDto['customer'];
  pickupAddress: string;
  dropAddress?: string;
  specialRequests?: string;
  flightNumber?: string;
  trainNumber?: string;
  paymentCollectionType: 'FULL' | 'PARTIAL_ADVANCE' | 'PAY_DRIVER';
  paymentOrderId?: string;
  paymentId?: string;
  amountPaidPaise: number;
  createdAt: string;
  updatedAt: string;
  history: any[];
  driver?: DriverRecord | null;
  driverAssignedAt?: string;
  invoiceNumber?: string;
}

const SEEDED_DRIVERS: DriverRecord[] = [
  { id: 'drv_001', name: 'Ramesh Thakur', phone: '+91 98160 11101', vehicleNumber: 'HP 02 A 4521', vehicleModel: 'Maruti Dzire', vehicleCategorySlug: 'SEDAN', rating: 4.8, languages: ['Hindi', 'English', 'Pahari'], hillCertified: true, status: 'AVAILABLE' },
  { id: 'drv_002', name: 'Suresh Kumar', phone: '+91 98160 11102', vehicleNumber: 'HP 01 B 7788', vehicleModel: 'Toyota Innova Crysta', vehicleCategorySlug: 'SUV_INNOVA_CRYSTA', rating: 4.9, languages: ['Hindi', 'English'], hillCertified: true, status: 'AVAILABLE' },
  { id: 'drv_003', name: 'Vikram Rana', phone: '+91 98160 11103', vehicleNumber: 'CH 01 C 2234', vehicleModel: 'Maruti Ertiga', vehicleCategorySlug: 'SUV_ERtIGA', rating: 4.7, languages: ['Hindi', 'English', 'Punjabi'], hillCertified: true, status: 'AVAILABLE' },
  { id: 'drv_004', name: 'Mohan Lal', phone: '+91 98160 11104', vehicleNumber: 'HP 03 D 9901', vehicleModel: 'WagonR', vehicleCategorySlug: 'HATCHBACK', rating: 4.6, languages: ['Hindi', 'Pahari'], hillCertified: true, status: 'AVAILABLE' },
  { id: 'drv_005', name: 'Prakash Negi', phone: '+91 98160 11105', vehicleNumber: 'HP 63 E 1200', vehicleModel: 'Tempo Traveller 12', vehicleCategorySlug: 'TEMPO_TRAVELLER_12', rating: 4.9, languages: ['Hindi', 'English', 'Pahari'], hillCertified: true, status: 'AVAILABLE' },
  { id: 'drv_006', name: 'Devinder Singh', phone: '+91 98160 11106', vehicleNumber: 'CH 01 D 5540', vehicleModel: 'Maruti Ertiga', vehicleCategorySlug: 'SUV_ERtIGA', rating: 4.7, languages: ['Hindi', 'Punjabi', 'English'], hillCertified: true, status: 'AVAILABLE' },
  { id: 'drv_007', name: 'Anita Chauhan', phone: '+91 98160 11107', vehicleNumber: 'HP 52 A 3011', vehicleModel: 'Maruti Dzire', vehicleCategorySlug: 'SEDAN', rating: 4.9, languages: ['Hindi', 'English'], hillCertified: true, status: 'AVAILABLE' },
  { id: 'drv_008', name: 'Jai Chand Thakur', phone: '+91 98160 11108', vehicleNumber: 'HP 34 B 8802', vehicleModel: 'Toyota Innova Crysta', vehicleCategorySlug: 'SUV_INNOVA_CRYSTA', rating: 4.8, languages: ['Hindi', 'Pahari'], hillCertified: true, status: 'ON_TRIP' },
  { id: 'drv_009', name: 'Kuldeep Rana', phone: '+91 98160 11109', vehicleNumber: 'HP 01 C 6640', vehicleModel: 'Hyundai Aura', vehicleCategorySlug: 'SEDAN', rating: 4.6, languages: ['Hindi', 'English'], hillCertified: false, status: 'AVAILABLE' },
  { id: 'drv_010', name: 'Sanjay Bhardwaj', phone: '+91 98160 11110', vehicleNumber: 'PB 65 F 2290', vehicleModel: 'Maruti WagonR', vehicleCategorySlug: 'HATCHBACK', rating: 4.5, languages: ['Hindi', 'Punjabi'], hillCertified: false, status: 'AVAILABLE' },
];

@Injectable()
export class BookingsService {
  private bookings = new Map<string, BookingRecord>();
  private drivers: DriverRecord[] = SEEDED_DRIVERS.map((d) => ({ ...d }));

  constructor(
    @Inject(PricingService) private readonly pricingService: PricingService,
    @Inject(PaymentsService) private readonly paymentsService: PaymentsService,
    @Inject(PrismaService) private readonly prisma: PrismaService,
    @Inject(NotificationsService) private readonly notifications: NotificationsService,
    @Inject(PlatformService) private readonly platform: PlatformService,
  ) {}

  private get db() {
    return this.prisma.enabled ? this.prisma.client : null;
  }

  private async requireVerifiedDriver(userId: string) {
    if (!this.db) throw new ServiceUnavailableException('Driver marketplace requires the connected database.');
    const driver = await this.db.driver.findUnique({ where: { userId }, include: { user: true, vehicles: true } });
    if (!driver || !driver.isActive || !driver.isVerified || !driver.user?.isActive) {
      throw new ForbiddenException('An active, verified driver profile is required.');
    }
    return driver;
  }

  private normalizeRideOffer(input: any) {
    const fromCity = String(input?.fromCity || '').trim();
    const toCity = String(input?.toCity || '').trim();
    const vehicleCategory = String(input?.vehicleCategory || '').trim();
    const departureAt = new Date(input?.departureAt);
    const seatsTotal = Number(input?.seatsTotal);
    const pricePerSeatPaise = Number(input?.pricePerSeatPaise);
    if (fromCity.length < 2 || fromCity.length > 80 || toCity.length < 2 || toCity.length > 80 || fromCity.toLowerCase() === toCity.toLowerCase()) throw new BadRequestException('Enter distinct pickup and destination cities.');
    if (!Number.isFinite(departureAt.getTime()) || departureAt.getTime() <= Date.now()) throw new BadRequestException('Departure must be a future date and time.');
    if (vehicleCategory.length < 2 || vehicleCategory.length > 50) throw new BadRequestException('Vehicle category is required.');
    if (!Number.isInteger(seatsTotal) || seatsTotal < 1 || seatsTotal > 8) throw new BadRequestException('Seats must be between 1 and 8.');
    if (!Number.isSafeInteger(pricePerSeatPaise) || pricePerSeatPaise < 100) throw new BadRequestException('Seat price must be at least ₹1.');
    return { fromCity, toCity, departureAt, vehicleCategory, seatsTotal, seatsAvailable: seatsTotal, pricePerSeatPaise };
  }

  async listMarketplaceRides() {
    if (!this.db) return { data: [] };
    const data = await this.db.driverRideOffer.findMany({
      where: { isPublished: true, departureAt: { gt: new Date() }, seatsAvailable: { gt: 0 }, driver: { isActive: true, isVerified: true, user: { isActive: true } } },
      orderBy: { departureAt: 'asc' },
      select: { id: true, fromCity: true, toCity: true, departureAt: true, vehicleCategory: true, seatsAvailable: true, pricePerSeatPaise: true, driver: { select: { firstName: true, ratingAvg: true } } },
    });
    return { data };
  }

  async listDriverRideOffers(userId: string) {
    const driver = await this.requireVerifiedDriver(userId);
    return { data: await this.db.driverRideOffer.findMany({ where: { driverId: driver.id }, orderBy: { departureAt: 'asc' }, include: { _count: { select: { bookings: { where: { status: 'CONFIRMED' } } } } } }) };
  }

  async createDriverRideOffer(userId: string, input: any) {
    const driver = await this.requireVerifiedDriver(userId);
    const data = this.normalizeRideOffer(input);
    return { data: await this.db.driverRideOffer.create({ data: { ...data, driverId: driver.id } }) };
  }

  async updateDriverRideOffer(userId: string, offerId: string, input: any) {
    const driver = await this.requireVerifiedDriver(userId);
    const offer = await this.db.driverRideOffer.findFirst({ where: { id: offerId, driverId: driver.id } });
    if (!offer) throw new NotFoundException('Ride listing not found.');
    if (!offer.isPublished) throw new ConflictException('Withdrawn ride listings cannot be edited. Publish a new ride instead.');
    const data = this.normalizeRideOffer({ ...offer, ...input });
    if (data.seatsTotal < offer.seatsTotal - offer.seatsAvailable) throw new BadRequestException('Seat capacity cannot be lower than seats already reserved.');
    data.seatsAvailable = data.seatsTotal;
    const updated = await this.db.driverRideOffer.updateMany({ where: { id: offerId, driverId: driver.id, isPublished: true, bookings: { none: { status: 'CONFIRMED' } } }, data });
    if (!updated.count) {
      const activeBookings = await this.db.driverRideBooking.count({ where: { offerId, status: 'CONFIRMED' } });
      if (activeBookings) throw new ConflictException('This ride has confirmed customer bookings. Changes are locked to protect those customers; contact support if a change is unavoidable.');
      throw new ConflictException('This listing changed or was withdrawn. Refresh your ride list before editing.');
    }
    return { data: await this.db.driverRideOffer.findUnique({ where: { id: offerId } }) };
  }

  async withdrawDriverRideOffer(userId: string, offerId: string) {
    const driver = await this.requireVerifiedDriver(userId);
    const offer = await this.db.driverRideOffer.findFirst({ where: { id: offerId, driverId: driver.id } });
    if (!offer) throw new NotFoundException('Ride listing not found.');
    if (!offer.isPublished) return { data: offer, alreadyWithdrawn: true };
    const withdrawn = await this.db.driverRideOffer.updateMany({ where: { id: offerId, driverId: driver.id, isPublished: true, bookings: { none: { status: 'CONFIRMED' } } }, data: { isPublished: false } });
    if (!withdrawn.count) {
      const activeBookings = await this.db.driverRideBooking.count({ where: { offerId, status: 'CONFIRMED' } });
      if (activeBookings) throw new ConflictException(`Cannot withdraw: ${activeBookings} confirmed customer booking(s) remain. Their booking is not cancelled; contact support for safe rebooking.`);
      throw new ConflictException('This listing changed while you were withdrawing it. Refresh your ride list.');
    }
    return { data: await this.db.driverRideOffer.findUnique({ where: { id: offerId } }), consequence: 'Listing removed from customer search. No customer bookings were affected.' };
  }

  async bookMarketplaceRide(customerId: string, offerId: string, seatsInput: number) {
    if (!this.db) throw new ServiceUnavailableException('Ride booking is temporarily unavailable.');
    const seats = Number(seatsInput);
    if (!Number.isInteger(seats) || seats < 1 || seats > 8) throw new BadRequestException('Choose between 1 and 8 seats.');
    try {
      return await this.db.$transaction(async (tx: any) => {
        const offer = await tx.driverRideOffer.findFirst({ where: { id: offerId, isPublished: true, departureAt: { gt: new Date() } } });
        if (!offer || offer.seatsAvailable < seats) throw new ConflictException('This ride is no longer available for that number of seats.');
        const reserved = await tx.driverRideOffer.updateMany({ where: { id: offerId, isPublished: true, seatsAvailable: { gte: seats }, departureAt: { gt: new Date() } }, data: { seatsAvailable: { decrement: seats } } });
        if (!reserved.count) throw new ConflictException('Seats just sold out. Refresh the ride list and try another option.');
        const booking = await tx.driverRideBooking.create({ data: { offerId, customerId, seats }, include: { offer: { select: { fromCity: true, toCity: true, departureAt: true, pricePerSeatPaise: true } } } });
        return { data: booking };
      });
    } catch (error: any) {
      if (error?.code === 'P2002') throw new ConflictException('You already have a booking for this ride.');
      throw error;
    }
  }

  async listCustomerRideBookings(customerId: string) {
    if (!this.db) throw new ServiceUnavailableException('Ride bookings are temporarily unavailable.');
    return { data: await this.db.driverRideBooking.findMany({ where: { customerId }, orderBy: { createdAt: 'desc' }, include: { offer: { select: { fromCity: true, toCity: true, departureAt: true, vehicleCategory: true, pricePerSeatPaise: true, driver: { select: { firstName: true } } } } } }) };
  }

  async cancelCustomerRideBooking(customerId: string, bookingId: string) {
    if (!this.db) throw new ServiceUnavailableException('Ride bookings are temporarily unavailable.');
    return this.db.$transaction(async (tx: any) => {
      const booking = await tx.driverRideBooking.findFirst({ where: { id: bookingId, customerId, status: 'CONFIRMED' }, include: { offer: true } });
      if (!booking) throw new NotFoundException('Active ride booking not found.');
      if (booking.offer.departureAt.getTime() - Date.now() <= 24 * 60 * 60 * 1000) throw new ConflictException('Online cancellation closes 24 hours before departure. Contact support; your booking remains active until support confirms a change.');
      const cancelled = await tx.driverRideBooking.updateMany({ where: { id: bookingId, customerId, status: 'CONFIRMED' }, data: { status: 'CANCELLED', cancelledAt: new Date() } });
      if (!cancelled.count) throw new ConflictException('This ride booking has already changed.');
      await tx.driverRideOffer.update({ where: { id: booking.offerId }, data: { seatsAvailable: { increment: booking.seats } } });
      return { ok: true, consequence: 'Booking cancelled; seats returned to the published ride.' };
    });
  }

  async listDriverBookings(userId: string) {
    const driver = await this.requireVerifiedDriver(userId);
    const bookings = await this.db.booking.findMany({
      where: { assignedDriverId: driver.id, status: { in: ['DRIVER_ASSIGNED', 'DRIVER_EN_ROUTE', 'DRIVER_ARRIVED', 'IN_TRIP'] } },
      orderBy: { pickupAt: 'asc' },
      select: { id: true, bookingNumber: true, status: true, pickupAddress: true, dropAddress: true, pickupAt: true, vehicleCategorySlug: true, guestName: true, guestPhone: true, guestEmail: true, totalPaise: true, fareSnapshot: true, stateHistory: { select: { action: true }, orderBy: { createdAt: 'desc' } } },
    });
    return { data: bookings.map(({ stateHistory, ...booking }: any) => ({ ...booking, driverAccepted: stateHistory.some((entry: any) => entry.action === 'DRIVER_ACCEPTED') })) };
  }

  async acceptDriverBooking(userId: string, bookingId: string) {
    const driver = await this.requireVerifiedDriver(userId);
    const booking = await this.db.booking.findFirst({ where: { id: bookingId, assignedDriverId: driver.id, status: 'DRIVER_ASSIGNED' }, select: { id: true } });
    if (!booking) throw new NotFoundException('This trip is not assigned to your driver account or is no longer available.');
    return this.transitionStatus(bookingId, 'DRIVER_ACCEPTED', 'DRIVER', userId, 'Accepted by assigned driver');
  }

  private makeBookingNumber() {
    const d = new Date();
    const y = d.getFullYear().toString().slice(-2);
    const m = String(d.getMonth() + 1).padStart(2, '0');
    const day = String(d.getDate()).padStart(2, '0');
    const rand = Math.random().toString(36).slice(2, 7).toUpperCase();
    return `GC${y}${m}${day}-${rand}`;
  }

  private makeInvoiceNumber() {
    const d = new Date();
    const y = d.getFullYear().toString().slice(-2);
    const m = String(d.getMonth() + 1).padStart(2, '0');
    const seq = String(Date.now()).slice(-5);
    return `INV-${y}${m}-${seq}`;
  }

  // ---------- Public API ----------

  async create(dto: CreateBookingDto) {
    if (!dto.customer?.name || !dto.customer?.phone) {
      throw new BadRequestException('Customer name and phone are required');
    }
    if (!dto.pickupAddress) {
      throw new BadRequestException('Pickup address is required');
    }

    const quote = this.pricingService.quote({
      ...dto.quoteRequest,
      paymentCollectionType: dto.paymentCollectionType || dto.quoteRequest.paymentCollectionType,
    });

    if (this.db) return this.createDb(dto, quote);
    return this.createMemory(dto, quote);
  }

  async createPaymentOrder(bookingId: string) {
    const booking = await this.getBookingRecord(bookingId);
    if (booking.status !== 'PENDING_PAYMENT') {
      throw new BadRequestException(`Booking is not pending payment (status: ${booking.status})`);
    }
    if (booking.paymentCollectionType === 'PAY_DRIVER') {
      throw new BadRequestException('This booking is pay-to-driver; no online payment required.');
    }

    const amountPaise = booking.paymentCollectionType === 'FULL'
      ? booking.quote.snapshot.totalPaise
      : booking.quote.snapshot.advancePaise;

    const order = await this.paymentsService.createOrder({
      bookingId: booking.id,
      amountPaise,
      currency: 'INR',
      receipt: booking.bookingNumber,
      notes: { bookingNumber: booking.bookingNumber, phone: booking.customer.phone },
    });

    if (this.db) {
      await this.db.booking.update({ where: { id: booking.id }, data: { updatedAt: new Date() } });
      await this.db.payment.create({
        data: {
          bookingId: booking.id,
          mode: 'RAZORPAY',
          status: 'PENDING',
          amountPaise,
          currency: 'INR',
          provider: order.provider,
          providerOrderId: order.orderId,
          metadata: { mode: order.mode },
        },
      }).catch(() => null);
    } else {
      const mem = this.getOrThrow(bookingId);
      mem.paymentOrderId = order.orderId;
      mem.updatedAt = new Date().toISOString();
    }

    return { data: { ...order, bookingNumber: booking.bookingNumber, bookingId: booking.id, amountPaise } };
  }

  async confirmPayment(bookingId: string, params: { orderId: string; paymentId?: string; signature?: string }) {
    const result = this.paymentsService.confirmPayment(params);
    if (this.db) return this.confirmPaymentDb(bookingId, params, result);
    return this.confirmPaymentMemory(bookingId, params, result);
  }

  async confirmCashBooking(bookingId: string) {
    if (this.db) return this.confirmCashDb(bookingId);
    return this.confirmCashMemory(bookingId);
  }

  // Controller aliases (keep backward-compatible names)
  async createPaymentForBooking(bookingId: string) {
    return this.createPaymentOrder(bookingId);
  }

  async confirmCash(bookingId: string) {
    return this.confirmCashBooking(bookingId);
  }

  async assignDriver(bookingId: string, driverId: string, actorId: string | null = null) {
    if (this.db) return this.assignDriverDb(bookingId, driverId, actorId);
    return this.assignDriverMemory(bookingId, driverId, actorId);
  }

  async transitionStatus(bookingId: string, action: BookingAction, actorType: ActorType, actorId: string | null, reason?: string) {
    const out: any = this.db
      ? await this.transitionStatusDb(bookingId, action, actorType, actorId, reason)
      : await this.transitionStatusMemory(bookingId, action, actorType, actorId, reason);
    try {
      const rec = out?.data;
      if (rec?.status === 'COMPLETED') this.platform.settleReferralForBooking(rec.id, rec.customer?.phone || '', rec.status);
    } catch { /* referral rewards must never break trip completion */ }
    return out;
  }

  async listDrivers() {
    if (this.db) return this.listDriversDb();
    return { data: this.drivers };
  }

  /* -------- admin fleet management (in-memory roster; DB sync at launch) -------- */

  listDriversAdmin() {
    return this.drivers.map((d) => ({ ...d, languages: [...d.languages] }));
  }

  private cleanDriverPatch(body: any, partial: boolean): Partial<DriverRecord> {
    const b = body && typeof body === 'object' ? body : {};
    const out: Partial<DriverRecord> = {};
    const str = (v: any, max: number) => {
      const t = typeof v === 'string' ? v.trim().slice(0, max) : '';
      return t.length ? t : undefined;
    };
    const apply = (k: keyof DriverRecord, v: any) => { if (v !== undefined) (out as any)[k] = v; };
    apply('name', str(b.name, 60));
    apply('phone', str(b.phone, 24));
    apply('vehicleNumber', str(b.vehicleNumber, 20));
    apply('vehicleModel', str(b.vehicleModel, 60));
    apply('vehicleCategorySlug', str(b.vehicleCategorySlug, 40));
    if (b.rating !== undefined) {
      const r = Number(b.rating);
      if (Number.isFinite(r)) out.rating = Math.min(5, Math.max(0, Math.round(r * 10) / 10));
    }
    if (Array.isArray(b.languages)) {
      out.languages = b.languages.filter((x: any) => typeof x === 'string').map((x: string) => x.trim().slice(0, 24)).filter(Boolean).slice(0, 5);
    }
    if (typeof b.hillCertified === 'boolean') out.hillCertified = b.hillCertified;
    const statuses = ['AVAILABLE', 'ON_TRIP', 'OFFLINE', 'SUSPENDED'];
    if (statuses.includes(b.status)) out.status = b.status;
    if (!partial && (!out.name || !out.phone || !out.vehicleNumber || !out.vehicleModel)) {
      throw new BadRequestException('Driver name, phone, vehicle number and model are required.');
    }
    return out;
  }

  createDriver(body: any): DriverRecord {
    const clean = this.cleanDriverPatch(body, false);
    const rec: DriverRecord = {
      id: `drv_${randomUUID().slice(0, 8)}`,
      name: clean.name as string,
      phone: clean.phone as string,
      vehicleNumber: clean.vehicleNumber as string,
      vehicleModel: clean.vehicleModel as string,
      vehicleCategorySlug: clean.vehicleCategorySlug || 'SEDAN',
      rating: clean.rating ?? 4.5,
      languages: clean.languages || ['Hindi', 'English'],
      hillCertified: clean.hillCertified === true,
      status: clean.status && clean.status !== 'ON_TRIP' ? clean.status : 'AVAILABLE',
    };
    this.drivers.push(rec);
    return { ...rec, languages: [...rec.languages] };
  }

  updateDriver(id: string, body: any): DriverRecord {
    const i = this.drivers.findIndex((d) => d.id === id);
    if (i < 0) throw new NotFoundException('Driver not found.');
    const clean = this.cleanDriverPatch(body, true);
    this.drivers[i] = { ...this.drivers[i], ...clean };
    return { ...this.drivers[i], languages: [...this.drivers[i].languages] };
  }

  deleteDriver(id: string): DriverRecord {
    const i = this.drivers.findIndex((d) => d.id === id);
    if (i < 0) throw new NotFoundException('Driver not found.');
    const [rec] = this.drivers.splice(i, 1);
    return { ...rec, languages: [...rec.languages] };
  }

  async findOne(id: string) {
    if (this.db) return { data: await this.getBookingRecordDb(id) };
    return { data: this.getOrThrow(id) };
  }

  async list() {
    if (this.db) return this.listDb();
    return { data: Array.from(this.bookings.values()).sort((a, b) => b.createdAt.localeCompare(a.createdAt)) };
  }

  /** Reject booking creation unless the authenticated customer is the contact on record. */
  assertCustomerIdentity(customer: { phone?: string; email?: string }, user: { phone?: string; email?: string; role?: string }) {
    if (user?.role === 'ADMIN' || user?.role === 'OPS') return;
    const normPhone = (v: string) => (v || '').replace(/\D/g, '').replace(/^91(?=\d{10}$)/, '');
    const samePhone = !!normPhone(customer?.phone || '') && normPhone(customer?.phone || '') === normPhone(user?.phone || '');
    const sameEmail = !!customer?.email && !!user?.email && customer.email.trim().toLowerCase() === user.email.trim().toLowerCase();
    const phoneIsLinked = !!normPhone(user?.phone || '');
    const emailIsLinked = !!user?.email;
    if ((phoneIsLinked && !samePhone) || (emailIsLinked && !sameEmail) || (!phoneIsLinked && !emailIsLinked)) {
      throw new ForbiddenException('Use all contact details linked to your account to create this booking.');
    }
  }

  /** Verify a signed-in user can access a booking before returning any PII or changing payment state. */
  async assertBookingAccess(bookingId: string, user: { sub?: string; phone?: string; email?: string; role?: string }) {
    const booking = await this.getBookingRecord(bookingId);
    if (user?.role === 'ADMIN' || user?.role === 'OPS' || this.ownsBooking(booking, user)) return;
    if (user?.role === 'DRIVER' && this.db && user.sub) {
      await this.requireVerifiedDriver(user.sub);
      const assignedToCaller = await this.db.booking.findFirst({ where: { id: bookingId, assignedDriver: { userId: user.sub } }, select: { id: true } });
      if (assignedToCaller) return;
    }
    throw new ForbiddenException('This booking does not belong to your account.');
  }

  /** Customer-scoped: only bookings matching the signed-in user's phone/email. */
  private ownsBooking(booking: any, user: { phone?: string; email?: string }): boolean {
    const norm = (v: string) => (v || '').replace(/\D/g, '').replace(/^91(?=\d{10}$)/, '');
    const bp = norm(booking?.customer?.phone || '');
    const up = norm(user?.phone || '');
    const be = String(booking?.customer?.email || '').trim().toLowerCase();
    const ue = String(user?.email || '').trim().toLowerCase();
    const phoneMatches = !!bp && !!up && bp === up;
    const emailMatches = !!be && !!ue && be === ue;
    const phoneLinked = !!up;
    const emailLinked = !!ue;
    // Compare every identity attribute available on the account. This prevents
    // a phone match from overriding a conflicting email (or vice versa).
    if (phoneLinked && emailLinked) return phoneMatches && emailMatches;
    if (phoneLinked) return phoneMatches;
    if (emailLinked) return emailMatches;
    return false;
  }

  async listOwnBookings(user: { phone?: string; email?: string }) {
    const all: any = await this.list();
    const rows = (all?.data || []).filter((b: any) => this.ownsBooking(b, user));
    return { data: rows };
  }

  /** Customer cancels their own booking (ownership enforced here). */
  async cancelOwnBooking(bookingId: string, user: { sub: string; phone?: string; email?: string }, reason?: string) {
    const booking = await this.getBookingRecord(bookingId);
    if (!this.ownsBooking(booking, user)) {
      throw new ForbiddenException('This booking does not belong to your account.');
    }
    return this.transitionStatus(bookingId, 'CANCEL_BY_CUSTOMER', 'CUSTOMER', user.sub, reason || 'Cancelled by customer');
  }

  async getInvoice(bookingId: string) {
    const booking = await this.getBookingRecord(bookingId);
    const invoiceNumber = booking.invoiceNumber || this.makeInvoiceNumber();
    if (!booking.invoiceNumber) {
      if (this.db) {
        await this.db.booking.update({ where: { id: booking.id }, data: { updatedAt: new Date() } }).catch(() => null);
      } else {
        const mem = this.bookings.get(booking.id);
        if (mem) mem.invoiceNumber = invoiceNumber;
      }
    }
    const snapshot = booking.quote?.snapshot;
    const subtotalPaise = snapshot?.taxablePaise ?? 0;
    const cgstPaise = Math.floor((snapshot?.taxPaise ?? 0) / 2);
    const sgstPaise = (snapshot?.taxPaise ?? 0) - cgstPaise;
    return {
      data: {
        invoiceNumber: booking.invoiceNumber || invoiceNumber,
        issuedAt: booking.updatedAt,
        bookingNumber: booking.bookingNumber,
        bookingId: booking.id,
        status: booking.status,
        billedTo: booking.customer,
        route: {
          pickupAddress: booking.pickupAddress,
          dropAddress: booking.dropAddress,
          routeId: snapshot?.routeId,
          bookingType: snapshot?.bookingType,
          vehicleCategory: snapshot?.vehicleCategorySlug,
          pickupAt: snapshot?.pickupAt,
          returnAt: snapshot?.returnAt,
          distanceKm: (snapshot?.billableDistanceMeters ?? 0) / 1000,
        },
        lines: snapshot?.lines ?? [],
        subtotalPaise,
        cgstPaise,
        sgstPaise,
        totalTaxPaise: snapshot?.taxPaise ?? 0,
        totalPaise: snapshot?.totalPaise ?? 0,
        advancePaise: snapshot?.advancePaise ?? 0,
        balancePaise: snapshot?.balancePaise ?? 0,
        amountPaidPaise: booking.amountPaidPaise,
        paymentCollectionType: booking.paymentCollectionType,
        paymentId: booking.paymentId || null,
        currency: snapshot?.currency ?? 'INR',
        seller: {
          name: 'GiriCab (Demo)',
          legalName: 'GiriCab Travels (Placeholder)',
          gstin: '02AABCG0000A1Z5 (DEMO)',
          address: 'SCO Placeholder, Sector 22, Chandigarh 160022',
          state: 'Chandigarh',
          email: 'billing@giricab.in',
          phone: '+91 98000 00000',
        },
        note: 'GST-style invoice generated from booking fare snapshot. Confirm legal GST details with CA before production use.',
      },
    };
  }
  // ---------- In-memory path (default / fallback) ----------

  private createMemory(dto: CreateBookingDto, quote: any) {
    if (dto.idempotencyKey) {
      for (const b of this.bookings.values()) {
        if ((b as any).idempotencyKey === dto.idempotencyKey) return { data: b, sideEffects: [] };
      }
    }

    const now = new Date().toISOString();
    const id = randomUUID();
    const booking: BookingRecord & { idempotencyKey?: string } = {
      id,
      bookingNumber: this.makeBookingNumber(),
      status: 'DRAFT',
      quote,
      customer: dto.customer,
      pickupAddress: dto.pickupAddress,
      dropAddress: dto.dropAddress,
      specialRequests: dto.specialRequests,
      flightNumber: dto.flightNumber,
      trainNumber: dto.trainNumber,
      paymentCollectionType: dto.paymentCollectionType || 'PARTIAL_ADVANCE',
      amountPaidPaise: 0,
      createdAt: now,
      updatedAt: now,
      history: [],
      idempotencyKey: dto.idempotencyKey,
      driver: null,
    };

    const t1 = assertTransition({
      bookingId: id,
      from: booking.status,
      action: 'QUOTE_CREATED',
      actorType: 'CUSTOMER',
      actorId: null,
      reason: 'Booking created from quote',
      now,
    });
    booking.status = t1.transition.to;
    booking.history.push(t1.transition);

    this.bookings.set(id, booking as BookingRecord);
    return { data: booking, sideEffects: t1.sideEffects };
  }

  private confirmPaymentMemory(bookingId: string, params: { orderId: string; paymentId?: string; signature?: string }, result: any) {
    const booking = this.getOrThrow(bookingId);
    if (booking.status === 'CONFIRMED') {
      return { data: booking, payment: result, sideEffects: [] };
    }
    const t = assertTransition({
      bookingId,
      from: booking.status,
      action: 'PAYMENT_CONFIRMED',
      actorType: 'SYSTEM',
      actorId: null,
      reason: result.alreadyCaptured ? 'Payment already captured (idempotent)' : 'Payment confirmed',
    });
    booking.status = t.transition.to;
    booking.paymentOrderId = params.orderId;
    booking.paymentId = result.payment.paymentId;
    booking.amountPaidPaise = result.payment.amountPaise;
    booking.updatedAt = t.transition.createdAt;
    booking.history.push(t.transition);
    this.ensureInvoice(booking);
    void this.notifications.notify('BOOKING_CONFIRMED', { phone: booking.customer.phone, email: booking.customer.email, bookingNumber: booking.bookingNumber, data: { bookingId: booking.id, totalPaise: booking.quote?.snapshot?.totalPaise } }).catch(() => null);
    return { data: booking, payment: result, sideEffects: t.sideEffects };
  }

  private confirmCashMemory(bookingId: string) {
    const booking = this.getOrThrow(bookingId);
    if (booking.paymentCollectionType !== 'PAY_DRIVER') {
      throw new BadRequestException('Only pay-to-driver bookings can be confirmed without online payment');
    }
    if (booking.status === 'CONFIRMED') return { data: booking, sideEffects: [] };
    const t = assertTransition({
      bookingId,
      from: booking.status,
      action: 'PAYMENT_CONFIRMED',
      actorType: 'CUSTOMER',
      actorId: null,
      reason: 'Pay-to-driver booking confirmed',
    });
    booking.status = t.transition.to;
    booking.updatedAt = t.transition.createdAt;
    booking.history.push(t.transition);
    this.ensureInvoice(booking);
    void this.notifications.notify('BOOKING_CONFIRMED', { phone: booking.customer.phone, email: booking.customer.email, bookingNumber: booking.bookingNumber, data: { bookingId: booking.id, paymentType: 'CASH' } }).catch(() => null);
    return { data: booking, sideEffects: t.sideEffects };
  }

  private assignDriverMemory(bookingId: string, driverId: string, actorId: string | null) {
    const booking = this.getOrThrow(bookingId);
    const driver = this.drivers.find((d) => d.id === driverId);
    if (!driver) throw new NotFoundException(`Driver ${driverId} not found`);
    if (driver.status === 'SUSPENDED') throw new BadRequestException(`Driver ${driver.name} is suspended and cannot be assigned`);

    const t = assertTransition({
      bookingId,
      from: booking.status,
      action: 'ASSIGN_DRIVER',
      actorType: 'ADMIN',
      actorId,
      reason: `Assigned driver ${driver.name} (${driver.vehicleNumber})`,
    });

    booking.status = t.transition.to;
    booking.driver = { ...driver, status: 'ON_TRIP' };
    booking.driverAssignedAt = t.transition.createdAt;
    booking.updatedAt = t.transition.createdAt;
    booking.history.push(t.transition);
    driver.status = 'ON_TRIP';
    this.ensureInvoice(booking);
    void this.notifications.notify('DRIVER_ASSIGNED', { phone: booking.customer.phone, email: booking.customer.email, bookingNumber: booking.bookingNumber, data: { bookingId: booking.id, driverName: driver.name, vehicleNumber: driver.vehicleNumber } }).catch(() => null);
    return { data: booking, sideEffects: t.sideEffects };
  }

  private transitionStatusMemory(bookingId: string, action: BookingAction, actorType: ActorType, actorId: string | null, reason?: string) {
    const booking = this.getOrThrow(bookingId);
    const result = assertTransition({ bookingId, from: booking.status, action, actorType, actorId, reason });
    booking.status = result.transition.to;
    booking.updatedAt = result.transition.createdAt;
    booking.history.push(result.transition);
    return { data: booking, sideEffects: result.sideEffects };
  }

  private ensureInvoice(booking: BookingRecord) {
    if (!booking.invoiceNumber && ['CONFIRMED', 'DRIVER_ASSIGNED', 'DRIVER_EN_ROUTE', 'ARRIVED', 'IN_TRIP', 'COMPLETED'].includes(booking.status)) {
      booking.invoiceNumber = this.makeInvoiceNumber();
    }
  }

  private getOrThrow(id: string): BookingRecord {
    const b = this.bookings.get(id);
    if (!b) throw new NotFoundException(`Booking ${id} not found`);
    return b;
  }

  private async getBookingRecord(id: string): Promise<BookingRecord> {
    if (this.db) return this.getBookingRecordDb(id);
    return this.getOrThrow(id);
  }
  // ---------- Prisma/DB path (active when DATABASE_URL is set) ----------

  private async resolveRegionId(): Promise<string> {
    const region = await this.db.region.findFirst({ where: { status: 'LIVE' }, orderBy: { createdAt: 'asc' } });
    if (region) return region.id;
    const any = await this.db.region.findFirst();
    if (any) return any.id;
    throw new BadRequestException('No region configured in DB. Run db:seed first.');
  }

  private async resolveRouteId(routeId?: string | null): Promise<string | null> {
    if (!routeId) return null;
    // If it's a UUID, try direct
    const byId = await this.db.route.findUnique({ where: { id: routeId } }).catch(() => null);
    if (byId) return byId.id;
    // Try by slug
    const bySlug = await this.db.route.findFirst({ where: { slug: routeId } }).catch(() => null);
    if (bySlug) return bySlug.id;
    // Try common mapping (our in-memory IDs -> seed slugs)
    const map: Record<string, string> = {
      'r-chd-shimla': 'chandigarh-to-shimla-taxi',
      'r-shimla-chd': 'shimla-to-chandigarh-taxi',
      'r-chd-manali': 'chandigarh-to-manali-taxi',
      'r-manali-chd': 'manali-to-chandigarh-taxi',
      'r-chd-dharamshala': 'chandigarh-to-dharamshala-taxi',
      'r-dharamshala-chd': 'dharamshala-to-chandigarh-taxi',
      'r-chd-kasauli': 'chandigarh-to-kasauli-taxi',
      'r-chd-dalhousie': 'chandigarh-to-dalhousie-taxi',
      'r-chd-mandi': 'chandigarh-to-mandi-taxi',
      'r-chd-palampur': 'chandigarh-to-palampur-taxi',
      'r-chd-mcleodganj': 'chandigarh-to-mcleodganj-taxi',
      'r-airport-shimla': 'chandigarh-airport-to-shimla-taxi',
      'r-airport-manali': 'chandigarh-airport-to-manali-taxi',
    };
    const slug = map[routeId];
    if (slug) {
      const byMapped = await this.db.route.findFirst({ where: { slug } }).catch(() => null);
      if (byMapped) return byMapped.id;
    }
    return null; // fall back to null rather than failing
  }

  private dbToRecord(b: any): BookingRecord {
    const snap = b.fareSnapshot || {};
    return {
      id: b.id,
      bookingNumber: b.bookingNumber,
      status: b.status,
      quote: { quoteId: snap.quoteId || `qt_${b.id.slice(0, 8)}`, expiresAt: snap.expiresAt || b.createdAt, snapshot: snap.snapshot || snap },
      customer: { name: b.guestName || b.customer?.name || '', phone: b.guestPhone || b.customer?.phone || '', email: b.guestEmail || b.customer?.email || undefined },
      pickupAddress: b.pickupAddress || '',
      dropAddress: b.dropAddress || undefined,
      specialRequests: b.specialRequests || undefined,
      flightNumber: b.flightNumber || undefined,
      trainNumber: b.trainNumber || undefined,
      paymentCollectionType: b.paymentCollectionType,
      paymentOrderId: b.payments?.[0]?.providerOrderId || undefined,
      paymentId: b.payments?.[0]?.providerPaymentId || undefined,
      amountPaidPaise: b.payments?.filter((p: any) => p.status === 'CAPTURED').reduce((s: number, p: any) => s + (p.amountPaise || 0), 0) || 0,
      createdAt: b.createdAt instanceof Date ? b.createdAt.toISOString() : b.createdAt,
      updatedAt: b.updatedAt instanceof Date ? b.updatedAt.toISOString() : b.updatedAt,
      history: (b.stateHistory || []).map((h: any) => ({
        from: h.from, to: h.to, action: h.action, actorType: h.actorType, actorId: h.actorId, reason: h.reason, createdAt: h.createdAt,
      })),
      driver: b.assignedDriver ? this.dbDriverToRecord(b.assignedDriver) : null,
      driverAssignedAt: b.updatedAt instanceof Date ? b.updatedAt.toISOString() : b.updatedAt,
      invoiceNumber: (snap._invoiceNumber as string) || undefined,
    };
  }

  private dbDriverToRecord(d: any): DriverRecord {
    const vehicle = d.vehicles?.[0];
    return {
      id: d.id,
      name: [d.firstName, d.lastName].filter(Boolean).join(' '),
      phone: d.user?.phone || '',
      vehicleNumber: vehicle?.plateNumber || '—',
      vehicleModel: vehicle ? [vehicle.make, vehicle.model].filter(Boolean).join(' ') : '—',
      vehicleCategorySlug: vehicle?.categorySlug || 'SEDAN',
      rating: d.ratingAvg ? Number(d.ratingAvg) : 4.8,
      languages: d.languages || ['Hindi'],
      hillCertified: !!d.isHillCertified,
      status: d.isAvailable ? 'AVAILABLE' : 'ON_TRIP',
    };
  }

  private async createDb(dto: CreateBookingDto, quote: any) {
    // Idempotency
    if (dto.idempotencyKey) {
      const existing = await this.db.booking.findUnique({ where: { idempotencyKey: dto.idempotencyKey }, include: { stateHistory: true, assignedDriver: { include: { user: true, vehicles: true } }, payments: true } });
      if (existing) return { data: this.dbToRecord(existing), sideEffects: [] };
    }

    const regionId = await this.resolveRegionId();
    const routeId = await this.resolveRouteId(dto.quoteRequest.routeId);
    const now = new Date();
    const t1 = assertTransition({
      bookingId: 'pending',
      from: 'DRAFT',
      action: 'QUOTE_CREATED',
      actorType: 'CUSTOMER',
      actorId: null,
      reason: 'Booking created from quote',
      now: now.toISOString(),
    });

    const snapshot = { ...(quote || {}), _invoiceNumber: null };
    const booking = await this.db.booking.create({
      data: {
        bookingNumber: this.makeBookingNumber(),
        regionId,
        routeId,
        bookingType: dto.quoteRequest.bookingType,
        status: t1.transition.to,
        guestName: dto.customer.name,
        guestPhone: dto.customer.phone,
        guestEmail: dto.customer.email || null,
        pickupAddress: dto.pickupAddress,
        dropAddress: dto.dropAddress || null,
        pickupAt: new Date(dto.quoteRequest.pickupAt),
        returnAt: dto.quoteRequest.returnAt ? new Date(dto.quoteRequest.returnAt) : null,
        passengers: 1,
        luggageBags: 0,
        vehicleCategorySlug: dto.quoteRequest.vehicleCategorySlug,
        fareSnapshot: snapshot as any,
        totalPaise: quote.snapshot.totalPaise,
        advancePaise: quote.snapshot.advancePaise,
        balancePaise: quote.snapshot.balancePaise,
        currency: quote.snapshot.currency || 'INR',
        paymentStatus: 'PENDING',
        paymentCollectionType: dto.paymentCollectionType || 'PARTIAL_ADVANCE',
        couponCode: dto.quoteRequest.couponCode || null,
        specialRequests: dto.specialRequests || null,
        flightNumber: dto.flightNumber || null,
        trainNumber: dto.trainNumber || null,
        idempotencyKey: dto.idempotencyKey || null,
        stateHistory: {
          create: {
            from: 'DRAFT',
            to: t1.transition.to,
            action: 'QUOTE_CREATED',
            actorType: 'CUSTOMER',
            reason: 'Booking created from quote',
          },
        },
      },
      include: { stateHistory: true, assignedDriver: { include: { user: true, vehicles: true } }, payments: true },
    });

    return { data: this.dbToRecord(booking), sideEffects: t1.sideEffects };
  }

  private async getBookingRecordDb(id: string): Promise<BookingRecord> {
    const b = await this.db.booking.findUnique({ where: { id }, include: { stateHistory: { orderBy: { createdAt: 'asc' } }, assignedDriver: { include: { user: true, vehicles: true } }, payments: true } });
    if (!b) throw new NotFoundException(`Booking ${id} not found`);
    return this.dbToRecord(b);
  }

  private async listDb() {
    const rows = await this.db.booking.findMany({ include: { stateHistory: { orderBy: { createdAt: 'asc' } }, assignedDriver: { include: { user: true, vehicles: true } }, payments: true }, orderBy: { createdAt: 'desc' }, take: 100 });
    return { data: rows.map((b: any) => this.dbToRecord(b)) };
  }

  private async confirmPaymentDb(bookingId: string, params: { orderId: string; paymentId?: string; signature?: string }, result: any) {
    const b = await this.db.booking.findUnique({ where: { id: bookingId }, include: { payments: true, stateHistory: true, assignedDriver: { include: { user: true, vehicles: true } } } });
    if (!b) throw new NotFoundException(`Booking ${bookingId} not found`);
    if (b.status === 'CONFIRMED') return { data: this.dbToRecord(b), payment: result, sideEffects: [] };

    const t = assertTransition({ bookingId, from: b.status as BookingStatus, action: 'PAYMENT_CONFIRMED', actorType: 'SYSTEM', actorId: null, reason: result.alreadyCaptured ? 'Payment already captured (idempotent)' : 'Payment confirmed' });
    const snapshot = { ...(b.fareSnapshot as any), _invoiceNumber: (b.fareSnapshot as any)?._invoiceNumber || this.makeInvoiceNumber() };

    const updated = await this.db.booking.update({
      where: { id: bookingId },
      data: {
        status: t.transition.to,
        paymentStatus: 'CAPTURED',
        fareSnapshot: snapshot as any,
        stateHistory: { create: { from: b.status, to: t.transition.to, action: 'PAYMENT_CONFIRMED', actorType: 'SYSTEM', reason: t.transition.reason } },
      },
      include: { stateHistory: { orderBy: { createdAt: 'asc' } }, assignedDriver: { include: { user: true, vehicles: true } }, payments: true },
    });

    // upsert payment
    const existingPay = await this.db.payment.findFirst({ where: { bookingId, providerOrderId: params.orderId } });
    if (existingPay) {
      await this.db.payment.update({ where: { id: existingPay.id }, data: { status: 'CAPTURED', providerPaymentId: result.payment.paymentId || params.paymentId, capturedAt: new Date() } });
    } else {
      await this.db.payment.create({ data: { bookingId, mode: 'RAZORPAY', status: 'CAPTURED', amountPaise: result.payment.amountPaise || b.totalPaise, currency: b.currency, provider: result.payment.provider, providerOrderId: params.orderId, providerPaymentId: result.payment.paymentId || params.paymentId, capturedAt: new Date() } }).catch(() => null);
    }

    const fresh = await this.db.booking.findUnique({ where: { id: bookingId }, include: { stateHistory: { orderBy: { createdAt: 'asc' } }, assignedDriver: { include: { user: true, vehicles: true } }, payments: true } });
    const finalBooking = this.dbToRecord(fresh || updated);
    void this.notifications.notify('BOOKING_CONFIRMED', { phone: finalBooking.customer.phone, email: finalBooking.customer.email, bookingNumber: finalBooking.bookingNumber, data: { bookingId: finalBooking.id } }).catch(() => null);
    return { data: finalBooking, payment: result, sideEffects: t.sideEffects };
  }

  private async confirmCashDb(bookingId: string) {
    const b = await this.db.booking.findUnique({ where: { id: bookingId }, include: { stateHistory: true, assignedDriver: { include: { user: true, vehicles: true } }, payments: true } });
    if (!b) throw new NotFoundException(`Booking ${bookingId} not found`);
    if (b.paymentCollectionType !== 'PAY_DRIVER') throw new BadRequestException('Only pay-to-driver bookings can be confirmed without online payment');
    if (b.status === 'CONFIRMED') return { data: this.dbToRecord(b), sideEffects: [] };

    const t = assertTransition({ bookingId, from: b.status as BookingStatus, action: 'PAYMENT_CONFIRMED', actorType: 'CUSTOMER', actorId: null, reason: 'Pay-to-driver booking confirmed' });
    const snapshot = { ...(b.fareSnapshot as any), _invoiceNumber: (b.fareSnapshot as any)?._invoiceNumber || this.makeInvoiceNumber() };
    const updated = await this.db.booking.update({
      where: { id: bookingId },
      data: {
        status: t.transition.to,
        paymentStatus: 'NOT_REQUIRED',
        fareSnapshot: snapshot as any,
        stateHistory: { create: { from: b.status, to: t.transition.to, action: 'PAYMENT_CONFIRMED', actorType: 'CUSTOMER', reason: t.transition.reason } },
      },
      include: { stateHistory: { orderBy: { createdAt: 'asc' } }, assignedDriver: { include: { user: true, vehicles: true } }, payments: true },
    });
    const finalBooking = this.dbToRecord(updated);
    void this.notifications.notify('BOOKING_CONFIRMED', { phone: finalBooking.customer.phone, email: finalBooking.customer.email, bookingNumber: finalBooking.bookingNumber, data: { bookingId: finalBooking.id, paymentType: 'CASH' } }).catch(() => null);
    return { data: finalBooking, sideEffects: t.sideEffects };
  }

  private async assignDriverDb(bookingId: string, driverId: string, actorId: string | null) {
    const b = await this.db.booking.findUnique({ where: { id: bookingId }, include: { stateHistory: true, assignedDriver: { include: { user: true, vehicles: true } }, payments: true } });
    if (!b) throw new NotFoundException(`Booking ${bookingId} not found`);

    // Accept either DB UUID or our demo IDs (drv_001) by mapping
    let driver = await this.db.driver.findUnique({ where: { id: driverId }, include: { user: true, vehicles: true } }).catch(() => null);
    if (!driver) {
      // Try to map demo IDs by position
      const demoIndex = ['drv_001','drv_002','drv_003','drv_004','drv_005','drv_006','drv_007','drv_008','drv_009','drv_010'].indexOf(driverId);
      const all = await this.db.driver.findMany({ include: { user: true, vehicles: true }, orderBy: { createdAt: 'asc' }, take: 10 });
      driver = (demoIndex >= 0 ? all[demoIndex] : null) || all[0] || null;
    }
    if (!driver) throw new NotFoundException(`Driver ${driverId} not found. Seed drivers first.`);

    const t = assertTransition({ bookingId, from: b.status as BookingStatus, action: 'ASSIGN_DRIVER', actorType: 'ADMIN', actorId, reason: `Assigned driver ${driver.firstName} ${driver.lastName || ''}`.trim() });
    const snapshot = { ...(b.fareSnapshot as any), _invoiceNumber: (b.fareSnapshot as any)?._invoiceNumber || this.makeInvoiceNumber() };

    const updated = await this.db.booking.update({
      where: { id: bookingId },
      data: {
        status: t.transition.to,
        assignedDriverId: driver.id,
        fareSnapshot: snapshot as any,
        stateHistory: { create: { from: b.status, to: t.transition.to, action: 'ASSIGN_DRIVER', actorType: 'ADMIN', actorId, reason: t.transition.reason } },
      },
      include: { stateHistory: { orderBy: { createdAt: 'asc' } }, assignedDriver: { include: { user: true, vehicles: true } }, payments: true },
    });

    await this.db.driver.update({ where: { id: driver.id }, data: { isAvailable: false } }).catch(() => null);
    const finalBooking = this.dbToRecord(updated);
    void this.notifications.notify('DRIVER_ASSIGNED', { phone: finalBooking.customer.phone, email: finalBooking.customer.email, bookingNumber: finalBooking.bookingNumber, data: { bookingId: finalBooking.id, driverName: finalBooking.driver?.name } }).catch(() => null);
    return { data: finalBooking, sideEffects: t.sideEffects };
  }

  private async transitionStatusDb(bookingId: string, action: BookingAction, actorType: ActorType, actorId: string | null, reason?: string) {
    const b = await this.db.booking.findUnique({ where: { id: bookingId }, include: { stateHistory: true, assignedDriver: { include: { user: true, vehicles: true } }, payments: true } });
    if (!b) throw new NotFoundException(`Booking ${bookingId} not found`);
    const result = assertTransition({ bookingId, from: b.status as BookingStatus, action, actorType, actorId, reason });
    const updated = await this.db.booking.update({
      where: { id: bookingId },
      data: {
        status: result.transition.to,
        stateHistory: { create: { from: b.status, to: result.transition.to, action, actorType, actorId, reason } },
      },
      include: { stateHistory: { orderBy: { createdAt: 'asc' } }, assignedDriver: { include: { user: true, vehicles: true } }, payments: true },
    });
    return { data: this.dbToRecord(updated), sideEffects: result.sideEffects };
  }

  private async listDriversDb() {
    const drivers = await this.db.driver.findMany({ include: { user: true, vehicles: true }, orderBy: { createdAt: 'asc' }, take: 50 });
    return { data: drivers.map((d: any) => this.dbDriverToRecord(d)) };
  }
}
