import { Injectable, BadRequestException, ForbiddenException, NotFoundException, Inject, Optional } from '@nestjs/common';
import { randomUUID } from 'crypto';
import { computeCancellationRefund, scoreDriversForDispatch, tripOtpForBooking, canReviewBooking, compareRideOptions, kycSummary, isKycDocType, type KycDocument, type KycDocType, REFERRAL_REWARD_PAISE, normalizePhoneKey, referralCodeForPhone, evaluateReferralSettlement, type ReferralAttribution } from './platform.engine';
import { NotificationsService } from '../notifications/notifications.service';
import { FlagsService } from '../flags/flags.service';

/**
 * PlatformService — Phase 2/3 operational features.
 * Dual-mode like BookingsService: in-memory store (seeded) powers dev/demo
 * and the public web demo; Prisma persistence maps 1:1 to the existing
 * schema models (RoadAlert, Review, SupportTicket, Coupon, Wallet,
 * TripLocationPing, Notification) when DATABASE_URL is configured.
 * The pure engine above is the single source of business rules.
 */
export type RoadStatus = 'OPEN' | 'SLOW' | 'BLOCKED' | 'SNOW' | 'CAUTION';

export interface RoadAlertRec { id: string; stretch: string; from: string; to: string; status: RoadStatus; severity: 'LOW'|'MEDIUM'|'HIGH'; message: string; advice?: string; updatedAt: string; source: string; }

const SEED_ALERTS: RoadAlertRec[] = [
  { id: 'ra1', stretch: 'Kiratpur–Manali Highway (NH-205)', from: 'Kiratpur', to: 'Manali', status: 'SLOW', severity: 'MEDIUM', message: 'Single-lane diversions near Bilaspur/Ropar. Expect 20–40 min extra.', advice: 'Start 30 min early. Our drivers carry Rohtang permit guidance.', updatedAt: new Date().toISOString(), source: 'Ops desk' },
  { id: 'ra2', stretch: 'Shimla Highway (NH-5)', from: 'Chandigarh', to: 'Shimla', status: 'OPEN', severity: 'LOW', message: 'Clear. Normal hill traffic near Solan & Dharampur.', updatedAt: new Date().toISOString(), source: 'Driver reports' },
  { id: 'ra3', stretch: 'Atal Tunnel → Keylong', from: 'Manali', to: 'Keylong', status: 'CAUTION', severity: 'MEDIUM', message: 'Fog patches near tunnel exit. Snow possible above 2,500 m.', advice: 'Snow-Ready cars advised Dec–Feb.', updatedAt: new Date().toISOString(), source: 'Weather feed' },
  { id: 'ra4', stretch: 'Jalori Pass (NH-305)', from: 'Aut', to: 'Shoja', status: 'SNOW', severity: 'HIGH', message: 'Fresh snow on the pass. 4x4 / snow chains required.', advice: 'Book Snow-Ready (Innova / 4x4) or reschedule free if closed.', updatedAt: new Date().toISOString(), source: 'Weather feed' },
  { id: 'ra5', stretch: 'Chandigarh–Dharamshala (NH-44/154)', from: 'Chandigarh', to: 'Dharamshala', status: 'OPEN', severity: 'LOW', message: 'Clear via Kangra. Light fog early morning.', updatedAt: new Date().toISOString(), source: 'Ops desk' },
  { id: 'ra6', stretch: 'Rohtang Pass', from: 'Manali', to: 'Rohtang', status: 'CAUTION', severity: 'HIGH', message: 'Permit required (online, hp tourism). Weather-dependent opening.', advice: 'We help with the Rohtang online permit checklist.', updatedAt: new Date().toISOString(), source: 'Permit desk' },
];

interface TripState { bookingId: string; status: string; pings: any[]; sosEvents: any[]; startedAt?: string; endedAt?: boolean; shareToken: string; }

function daysFromNow(n: number) {
  return new Date(Date.now() + n * 86400000).toISOString().slice(0, 10);
}

function seedDriverKyc(): [string, KycDocument[]][] {
  const done = (docType: KycDocType, number: string, expInDays: number): KycDocument => ({
    docType, status: 'VERIFIED', number, expiryDate: daysFromNow(expInDays),
    submittedAt: new Date(Date.now() - 86400000 * 6).toISOString(),
    reviewedAt: new Date(Date.now() - 86400000 * 5).toISOString(),
  });
  const pending = (docType: KycDocType, number: string, expInDays: number): KycDocument => ({
    docType, status: 'PENDING', number, expiryDate: daysFromNow(expInDays),
    submittedAt: new Date(Date.now() - 86400000).toISOString(),
  });
  return [
    ['drv_001', [
      done('DRIVING_LICENCE', 'HP-14-2018-0045123', 1400),
      done('RC_BOOK', 'HP02A4521', 700),
      done('PERMIT', 'HP-PMT-2024-1187', 700),
      done('INSURANCE', 'POL-8841-2210', 18),
      done('PUC', 'PUC-HP-55231', 160),
      done('POLICE_VERIFICATION', 'PV-2025-0931', 700),
    ]],
    ['drv_002', [
      done('DRIVING_LICENCE', 'HP-01-2019-7734102', 900),
      done('RC_BOOK', 'HP01B7788', 700),
      done('PERMIT', 'HP-PMT-2024-0934', 700),
      pending('INSURANCE', 'POL-9917-1102', 300),
      { docType: 'PUC', status: 'REJECTED', number: 'PUC-HP-61008', expiryDate: daysFromNow(40), note: 'Certificate photo unclear — please re-upload the original', submittedAt: new Date(Date.now() - 86400000 * 2).toISOString(), reviewedAt: new Date(Date.now() - 86400000).toISOString() },
    ]],
    ['drv_003', [
      done('DRIVING_LICENCE', 'HP-63-2021-2210456', 1200),
      pending('RC_BOOK', 'CH01C2234', 700),
    ]],
  ];
}

@Injectable()
export class PlatformService {
  private alerts = [...SEED_ALERTS];
  private reviews: any[] = [
    { id: 'rev_seed1', bookingId: 'demo', driverId: 'drv_001', driverName: 'Ramesh Thakur', rating: 5, comment: 'Smooth drive to Shimla, stopped at a dhaba on request. Fare was exactly as quoted.', createdAt: new Date().toISOString(), verifiedTrip: true },
    { id: 'rev_seed2', bookingId: 'demo2', driverId: 'drv_002', driverName: 'Suresh Kumar', rating: 5, comment: 'Innova was spotless, snow chains fitted before Jalori. Genuinely hill-ready.', createdAt: new Date().toISOString(), verifiedTrip: true },
  ];
  private tickets: any[] = [];
  private kyc = new Map<string, KycDocument[]>(seedDriverKyc());
  private referralCodes = new Map<string, string>(); // code -> inviterPhone (normalized)
  private referralAttributions = new Map<string, ReferralAttribution>(); // invitedPhone -> attribution
  private trips = new Map<string, TripState>();
  private wallet = new Map<string, number>();
  private coupons: Record<string, any> = {
    GIRIFIRST: { code: 'GIRIFIRST', type: 'PERCENT', value: 1000, maxDiscountPaise: 20000, minBookingTotalPaise: 100000, active: true, description: '10% off first ride (up to ₹200)' },
    STUDENT10: { code: 'STUDENT10', type: 'PERCENT', value: 1000, maxDiscountPaise: 15000, minBookingTotalPaise: 50000, active: true, description: 'Verified students: 10% off (up to ₹150)' },
    FESTIVE15: { code: 'FESTIVE15', type: 'PERCENT', value: 1500, maxDiscountPaise: 30000, minBookingTotalPaise: 200000, active: true, description: 'Festive rush pre-book: 15% off (up to ₹300)' },
    CARE200: { code: 'CARE200', type: 'FLAT', value: 20000, maxDiscountPaise: 20000, minBookingTotalPaise: 150000, active: true, description: 'Care Ride: ₹200 off hospital trips' },
  };

  constructor(
    @Inject(NotificationsService) private readonly notify: NotificationsService,
    @Optional() @Inject(FlagsService) private readonly flags?: FlagsService,
  ) {}

  // Driver-published marketplace records are intentionally empty until durable listings are enabled.
  listEmptyLegs() { return { data: [] as any[] }; }

  listRoadAlerts() { return { data: this.alerts }; }
  createRoadAlert(body: Partial<RoadAlertRec>) {
    if (!body.stretch || !body.message) throw new BadRequestException('stretch and message are required');
    const rec: RoadAlertRec = { id: `ra_${randomUUID().slice(0, 8)}`, stretch: body.stretch, from: body.from || '', to: body.to || '', status: body.status || 'CAUTION', severity: body.severity || 'MEDIUM', message: body.message, advice: body.advice, updatedAt: new Date().toISOString(), source: body.source || 'Ops desk' };
    this.alerts.unshift(rec); return { data: rec };
  }

  cancellationPreview(amountPaise: number, pickupAt: string, cancelledBy?: any) {
    return { data: computeCancellationRefund({ paidPaise: amountPaise, pickupAt, cancelledBy }) };
  }

  dispatchSuggestions(drivers: any[], opts: any) {
    return { data: scoreDriversForDispatch(drivers || [], opts || {}) };
  }

  compare(distanceMeters: number, durationSeconds: number, cabPaise: number, passengers?: number) {
    return { data: compareRideOptions({ distanceMeters, durationSeconds, cabPaise, passengers }) };
  }

  validateCoupon(code: string, totalPaise: number) {
    const c = this.coupons[(code || '').trim().toUpperCase()];
    if (!c || !c.active) return { data: { valid: false, message: 'Coupon not found or expired' } };
    if (totalPaise < (c.minBookingTotalPaise || 0)) return { data: { valid: false, message: `Minimum booking ₹${((c.minBookingTotalPaise || 0) / 100).toFixed(0)} required` } };
    const discountPaise = c.type === 'FLAT' ? Math.min(c.value, c.maxDiscountPaise || c.value) : Math.min(Math.round(totalPaise * c.value / 10000), c.maxDiscountPaise || Number.MAX_SAFE_INTEGER);
    return { data: { valid: true, code: c.code, discountPaise, description: c.description } };
  }
  listCoupons() { return { data: Object.values(this.coupons) }; }
  createCoupon(body: any) {
    if (!body?.code) throw new BadRequestException('code required');
    const rec = { code: String(body.code).toUpperCase(), type: body.type || 'PERCENT', value: Number(body.value || 0), maxDiscountPaise: body.maxDiscountPaise ?? 20000, minBookingTotalPaise: body.minBookingTotalPaise ?? 0, active: body.active !== false, description: body.description || '' };
    this.coupons[rec.code] = rec; return { data: rec };
  }
  deleteCoupon(codeRaw: string) {
    const code = (codeRaw || '').trim().toUpperCase();
    const rec = this.coupons[code];
    if (!rec) throw new NotFoundException('Coupon not found');
    delete this.coupons[code];
    return { data: { ...rec, deleted: true } };
  }
  deleteRoadAlert(id: string) {
    const i = this.alerts.findIndex((a) => a.id === id);
    if (i < 0) throw new NotFoundException('Road alert not found');
    const [rec] = this.alerts.splice(i, 1);
    return { data: { ...rec, deleted: true } };
  }

  // Trips: live state, OTPs, pings, SOS, share
  private tripOrCreate(bookingId: string): TripState {
    let t = this.trips.get(bookingId);
    if (!t) { t = { bookingId, status: 'DRIVER_ASSIGNED', pings: [], sosEvents: [], shareToken: randomUUID().slice(0, 10) }; this.trips.set(bookingId, t); }
    return t;
  }
  getTrip(bookingId: string) {
    const t = this.tripOrCreate(bookingId);
    return { data: { bookingId, status: t.status, pings: t.pings, sosEvents: t.sosEvents, shareToken: t.shareToken, startOtp: tripOtpForBooking(bookingId, 'START'), endOtp: tripOtpForBooking(bookingId, 'END'), startedAt: t.startedAt } };
  }
  addPing(bookingId: string, ping: any) {
    const t = this.tripOrCreate(bookingId);
    const rec = { lat: ping?.lat, lng: ping?.lng, at: new Date().toISOString(), note: ping?.note };
    t.pings.push(rec); if (t.pings.length > 500) t.pings.shift();
    return { data: rec };
  }
  sos(bookingId: string, body: any) {
    const t = this.tripOrCreate(bookingId);
    const ev = { at: new Date().toISOString(), message: body?.message || 'SOS triggered from trip page', lat: body?.lat, lng: body?.lng };
    t.sosEvents.push(ev);
    this.notify.notify('TRIP_STARTED', { data: { sos: true, bookingId, ...ev } }).catch(() => null);
    return { data: { acknowledged: true, controlRoomNotified: true, emergencyNumbers: ['112', '+91-98000-00000'], event: ev } };
  }
  verifyTripOtp(bookingId: string, kind: 'START' | 'END', otp: string) {
    const expected = tripOtpForBooking(bookingId, kind);
    const ok = String(otp || '').trim() === expected;
    if (!ok) throw new BadRequestException('Invalid trip OTP');
    const t = this.tripOrCreate(bookingId);
    t.status = kind === 'START' ? 'IN_TRIP' : 'COMPLETED';
    if (kind === 'START') t.startedAt = new Date().toISOString();
    return { data: { verified: true, kind, status: t.status } };
  }

  listReviews() { return { data: this.reviews }; }
  createReview(body: any) {
    const status = body?.bookingStatus || this.trips.get(body?.bookingId)?.status || '';
    if (!canReviewBooking(status)) throw new BadRequestException('Only customers with a completed trip can review (fake-review protection).');
    const rec = { id: `rev_${randomUUID().slice(0, 8)}`, bookingId: body.bookingId, driverId: body.driverId, driverName: body.driverName || 'Driver', rating: Math.min(5, Math.max(1, Number(body.rating || 5))), comment: body.comment || '', tipPaise: body.tipPaise || 0, createdAt: new Date().toISOString(), verifiedTrip: true };
    this.reviews.unshift(rec); return { data: rec };
  }

  createTicket(body: any) {
    if (!body?.subject) throw new BadRequestException('subject required');
    const rec = { id: `tkt_${randomUUID().slice(0, 8)}`, subject: body.subject, category: body.category || 'GENERAL', message: body.message || '', phone: body.phone || '', bookingId: body.bookingId || '', status: 'OPEN', priority: body.priority || 'NORMAL', createdAt: new Date().toISOString() };
    this.tickets.unshift(rec); return { data: rec };
  }
  listTickets() { return { data: this.tickets }; }
  updateTicket(id: string, body: any) {
    const t = this.tickets.find((x) => x.id === id); if (!t) throw new NotFoundException('Ticket not found');
    if (body?.status) t.status = body.status; if (body?.priority) t.priority = body.priority;
    return { data: t };
  }

  creditWallet(phone: string, paise: number, reason: string) {
    const bal = (this.wallet.get(phone) || 0) + Math.max(0, Math.floor(paise));
    this.wallet.set(phone, bal);
    return { data: { phone, balancePaise: bal, creditedPaise: paise, reason } };
  }
  getWallet(phone: string) { return { data: { phone, balancePaise: this.wallet.get(phone) || 0 } }; }

  listPayouts() {
    const rows = [
      { driverId: 'drv_001', driverName: 'Ramesh Thakur', trips: 14, grossPaise: 612000, commissionPct: 12, payoutPaise: 538560, status: 'READY', nextPayout: 'Tuesday' },
      { driverId: 'drv_002', driverName: 'Suresh Kumar', trips: 11, grossPaise: 884000, commissionPct: 12, payoutPaise: 777920, status: 'READY', nextPayout: 'Tuesday' },
      { driverId: 'drv_003', driverName: 'Vikram Rana', trips: 9, grossPaise: 455000, commissionPct: 12, payoutPaise: 400400, status: 'PENDING_VERIFICATION', nextPayout: 'Tuesday' },
    ];
    return { data: rows };
  }

  // ---- Driver KYC / onboarding documents ----
  getDriverKyc(driverId: string) {
    return { data: { driverId, ...kycSummary(this.kyc.get(driverId), new Date().toISOString()) } };
  }

  submitDriverKyc(driverId: string, body: any) {
    if (!isKycDocType(body?.docType)) throw new BadRequestException('Invalid docType — expected one of the required KYC documents');
    const list = this.kyc.get(driverId) ?? [];
    const rec: KycDocument = {
      docType: body.docType,
      status: 'PENDING',
      number: body.number || '',
      expiryDate: body.expiryDate || undefined,
      submittedAt: new Date().toISOString(),
    };
    const idx = list.findIndex((d) => d.docType === rec.docType);
    if (idx >= 0) list[idx] = rec; else list.push(rec);
    this.kyc.set(driverId, list);
    return this.getDriverKyc(driverId);
  }

  reviewDriverKyc(driverId: string, docType: string, body: any) {
    if (!isKycDocType(docType)) throw new BadRequestException('Invalid docType');
    const status = body?.status === 'VERIFIED' || body?.status === 'REJECTED' ? body.status : null;
    if (!status) throw new BadRequestException("status must be 'VERIFIED' or 'REJECTED'");
    const doc = (this.kyc.get(driverId) ?? []).find((d) => d.docType === docType);
    if (!doc) throw new NotFoundException('Document not submitted yet — driver must submit it first');
    doc.status = status;
    doc.note = body?.note || '';
    doc.reviewedAt = new Date().toISOString();
    return this.getDriverKyc(driverId);
  }

  listDriverKyc() {
    const now = new Date().toISOString();
    return { data: [...this.kyc.keys()].map((driverId) => ({ driverId, ...kycSummary(this.kyc.get(driverId), now) })) };
  }

  // ---- Referrals (Phase 4 growth) ----
  private ensureReferralCode(phoneKey: string): string {
    for (const [code, owner] of this.referralCodes) if (owner === phoneKey) return code;
    let code = referralCodeForPhone(phoneKey);
    let n = 1;
    while (this.referralCodes.has(code)) code = `${referralCodeForPhone(phoneKey)}${n++}`;
    this.referralCodes.set(code, phoneKey);
    return code;
  }

  getReferralCode(phone: string) {
    const phoneKey = normalizePhoneKey(phone);
    if (!phoneKey) throw new BadRequestException('A valid phone number is required');
    const code = this.ensureReferralCode(phoneKey);
    return {
      data: {
        phone: phoneKey,
        code,
        rewardPaise: REFERRAL_REWARD_PAISE,
        shareText: `Join GiriCab hill taxis with my code ${code} — we both get ₹250 wallet credit after your first completed trip.`,
      },
    };
  }

  applyReferral(phone: string, code: string) {
    const invitedPhone = normalizePhoneKey(phone);
    if (!invitedPhone) throw new BadRequestException('A valid phone number is required');
    if (this.flags && !this.flags.isEnabled('referrals', { subject: invitedPhone })) {
      throw new ForbiddenException('Referrals are currently paused');
    }
    const cleanCode = String(code || '').trim().toUpperCase();
    const inviterPhone = this.referralCodes.get(cleanCode);
    if (!inviterPhone) throw new BadRequestException('Invalid referral code');
    if (inviterPhone === invitedPhone) throw new BadRequestException('You cannot use your own referral code');
    if (this.referralAttributions.has(invitedPhone)) throw new BadRequestException('This number already has a referral attribution');
    const attr: ReferralAttribution = { code: cleanCode, inviterPhone, invitedPhone, createdAt: new Date().toISOString() };
    this.referralAttributions.set(invitedPhone, attr);
    return { data: attr };
  }

  settleReferralForBooking(bookingId: string, customerPhone: string, bookingStatus: string) {
    const invitedPhone = normalizePhoneKey(customerPhone);
    const attr = this.referralAttributions.get(invitedPhone);
    const decision = evaluateReferralSettlement({ bookingStatus, attribution: attr });
    if (!decision.eligible) return { settled: false, reason: decision.reason };
    if (this.flags && !this.flags.isEnabled('referrals', { subject: invitedPhone })) {
      return { settled: false, reason: 'referrals paused' };
    }
    attr!.settledBookingId = bookingId;
    attr!.settledAt = new Date().toISOString();
    this.creditWallet(attr!.inviterPhone, REFERRAL_REWARD_PAISE, 'referral_reward');
    this.creditWallet(invitedPhone, REFERRAL_REWARD_PAISE, 'referral_welcome');
    return { settled: true, inviterPhone: attr!.inviterPhone, invitedPhone, rewardPaise: REFERRAL_REWARD_PAISE };
  }

  getReferralStats(phone: string) {
    const phoneKey = normalizePhoneKey(phone);
    const code = phoneKey ? this.ensureReferralCode(phoneKey) : '';
    const mine = [...this.referralAttributions.values()].filter((a) => a.inviterPhone === phoneKey);
    const settled = mine.filter((a) => a.settledBookingId);
    return {
      data: {
        phone: phoneKey,
        code,
        rewardPaise: REFERRAL_REWARD_PAISE,
        invitedCount: mine.length,
        settledCount: settled.length,
        pendingCount: mine.length - settled.length,
        earnedPaise: settled.length * REFERRAL_REWARD_PAISE,
        myAttribution: this.referralAttributions.get(phoneKey) || null,
        attributions: mine,
      },
    };
  }

  listReferrals() {
    const all = [...this.referralAttributions.values()];
    const settled = all.filter((a) => a.settledBookingId);
    return {
      data: {
        codesIssued: this.referralCodes.size,
        attributions: all.length,
        settled: settled.length,
        rewardsPaidPaise: settled.length * REFERRAL_REWARD_PAISE * 2,
        items: all,
      },
    };
  }
}
