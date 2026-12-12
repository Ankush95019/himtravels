import { BadRequestException, Injectable, NotFoundException, Inject } from '@nestjs/common';
import { randomUUID } from 'crypto';
import { PricingService, type QuoteRequestDto } from '../pricing/pricing.service';
import { PaymentsService } from '../payments/payments.service';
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
  status: 'AVAILABLE' | 'ON_TRIP' | 'OFFLINE';
}

interface BookingRecord {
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
];

@Injectable()
export class BookingsService {
  private bookings = new Map<string, BookingRecord>();
  private drivers: DriverRecord[] = SEEDED_DRIVERS.map((d) => ({ ...d }));

  constructor(
    @Inject(PricingService) private readonly pricingService: PricingService,
    @Inject(PaymentsService) private readonly paymentsService: PaymentsService,
  ) {}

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
    const seq = String(this.bookings.size + 1).padStart(5, '0');
    return `INV-${y}${m}-${seq}`;
  }

  create(dto: CreateBookingDto) {
    if (!dto.customer?.name || !dto.customer?.phone) {
      throw new BadRequestException('Customer name and phone are required');
    }
    if (!dto.pickupAddress) {
      throw new BadRequestException('Pickup address is required');
    }

    // Idempotency: return existing booking if same key was used
    if (dto.idempotencyKey) {
      for (const b of this.bookings.values()) {
        if ((b as any).idempotencyKey === dto.idempotencyKey) return { data: b, sideEffects: [] };
      }
    }

    const quote = this.pricingService.quote({
      ...dto.quoteRequest,
      paymentCollectionType: dto.paymentCollectionType || dto.quoteRequest.paymentCollectionType,
    });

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

  async createPaymentOrder(bookingId: string) {
    const booking = this.getOrThrow(bookingId);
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

    booking.paymentOrderId = order.orderId;
    booking.updatedAt = new Date().toISOString();
    return { data: { bookingId: booking.id, bookingNumber: booking.bookingNumber, amountPaise, ...order } };
  }

  confirmPayment(bookingId: string, params: { orderId: string; paymentId?: string; signature?: string }) {
    const booking = this.getOrThrow(bookingId);
    const result = this.paymentsService.confirmPayment(params);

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
    return { data: booking, payment: result, sideEffects: t.sideEffects };
  }

  confirmCashBooking(bookingId: string) {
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
    return { data: booking, sideEffects: t.sideEffects };
  }

  assignDriver(bookingId: string, driverId: string, actorId: string | null = null) {
    const booking = this.getOrThrow(bookingId);
    const driver = this.drivers.find((d) => d.id === driverId);
    if (!driver) throw new NotFoundException(`Driver ${driverId} not found`);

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
    // mark driver as on trip in catalog
    driver.status = 'ON_TRIP';
    this.ensureInvoice(booking);
    return { data: booking, sideEffects: t.sideEffects };
  }

  transitionStatus(bookingId: string, action: BookingAction, actorType: ActorType, actorId: string | null, reason?: string) {
    const booking = this.getOrThrow(bookingId);
    const result = assertTransition({ bookingId, from: booking.status, action, actorType, actorId, reason });
    booking.status = result.transition.to;
    booking.updatedAt = result.transition.createdAt;
    booking.history.push(result.transition);
    return { data: booking, sideEffects: result.sideEffects };
  }

  listDrivers() {
    return { data: this.drivers };
  }

  findOne(id: string) {
    return { data: this.getOrThrow(id) };
  }

  list() {
    return { data: Array.from(this.bookings.values()).sort((a, b) => b.createdAt.localeCompare(a.createdAt)) };
  }

  getInvoice(bookingId: string) {
    const booking = this.getOrThrow(bookingId);
    this.ensureInvoice(booking);
    const snapshot = booking.quote?.snapshot;
    const subtotalPaise = snapshot?.taxablePaise ?? 0;
    const cgstPaise = Math.floor((snapshot?.taxPaise ?? 0) / 2);
    const sgstPaise = (snapshot?.taxPaise ?? 0) - cgstPaise;
    return {
      data: {
        invoiceNumber: booking.invoiceNumber,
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
        note: 'This is a demo GST-style invoice generated from an in-memory booking. Not a real tax document.',
      },
    };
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
}
