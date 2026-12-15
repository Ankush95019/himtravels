/**
 * Platform engine — pure business logic for Phase 2/3 differentiators.
 * All money integer paise. Deterministic, unit-tested, DB-free so the
 * same functions can be reused by web/admin/mobile behind the API.
 */

export interface CancellationInput {
  paidPaise: number;
  pickupAt: string; // ISO
  now?: string; // ISO, defaults to Date.now()
  cancelledBy?: 'CUSTOMER' | 'DRIVER' | 'ADMIN' | 'WEATHER';
}

export interface CancellationResult {
  hoursBeforePickup: number;
  refundPaise: number;
  feePaise: number;
  refundPct: number;
  tier: 'FREE_24H_PLUS' | 'REFUND_75' | 'REFUND_50' | 'NO_REFUND' | 'FULL_DRIVER_OR_WEATHER';
  walletCreditPaise: number;
  freeReschedule: boolean;
  note: string;
}

/** Cancellation/refund timeline (spec §5.6 + ASSUMPTIONS.md placeholder policy). */
export function computeCancellationRefund(i: CancellationInput): CancellationResult {
  const now = i.now ? new Date(i.now).getTime() : Date.now();
  const pickup = new Date(i.pickupAt).getTime();
  const hours = Math.max(0, (pickup - now) / 3_600_000);
  const paid = Math.max(0, Math.floor(i.paidPaise));

  if (i.cancelledBy === 'DRIVER') {
    return { hoursBeforePickup: round2(hours), refundPaise: paid, feePaise: 0, refundPct: 100, tier: 'FULL_DRIVER_OR_WEATHER', walletCreditPaise: 20000, freeReschedule: true, note: 'Driver cancelled: full refund + ₹200 wallet credit. Backup-driver flow triggered.' };
  }
  if (i.cancelledBy === 'WEATHER') {
    return { hoursBeforePickup: round2(hours), refundPaise: paid, feePaise: 0, refundPct: 100, tier: 'FULL_DRIVER_OR_WEATHER', walletCreditPaise: 0, freeReschedule: true, note: 'Official road closure: free reschedule or full refund.' };
  }
  if (hours > 24) return { hoursBeforePickup: round2(hours), refundPaise: paid, feePaise: 0, refundPct: 100, tier: 'FREE_24H_PLUS', walletCreditPaise: 0, freeReschedule: true, note: 'Cancelled more than 24h before pickup — free cancellation.' };
  if (hours >= 12) { const r = Math.round(paid * 0.75); return { hoursBeforePickup: round2(hours), refundPaise: r, feePaise: paid - r, refundPct: 75, tier: 'REFUND_75', walletCreditPaise: 0, freeReschedule: false, note: '12–24h window: 75% refund.' }; }
  if (hours >= 4) { const r = Math.round(paid * 0.5); return { hoursBeforePickup: round2(hours), refundPaise: r, feePaise: paid - r, refundPct: 50, tier: 'REFUND_50', walletCreditPaise: 0, freeReschedule: false, note: '4–12h window: 50% refund.' }; }
  return { hoursBeforePickup: round2(hours), refundPaise: 0, feePaise: paid, refundPct: 0, tier: 'NO_REFUND', walletCreditPaise: 0, freeReschedule: false, note: 'Less than 4h before pickup: no refund (no-show policy).' };
}

export interface DispatchDriverInput {
  id: string; name: string; rating: number; hillCertified: boolean;
  vehicleCategorySlug: string; status: string; returningTo?: string; // e.g. 'CHANDIGARH'
  distanceKm?: number;
}
export interface DispatchScore { driverId: string; name: string; score: number; breakdown: Record<string, number>; reasons: string[] }

/** Smart auto-assignment scoring (Phase 2): rating, hill-certified, category match, return-leg match, proximity. */
export function scoreDriversForDispatch(drivers: DispatchDriverInput[], opts: { vehicleCategorySlug?: string; destinationCity?: string; hillRoute?: boolean }): DispatchScore[] {
  const scored = drivers.map((d) => {
    const breakdown: Record<string, number> = {};
    const reasons: string[] = [];
    breakdown.rating = Math.round((Math.min(5, Math.max(0, d.rating)) / 5) * 40);
    if (d.rating >= 4.7) reasons.push(`Top-rated ${d.rating.toFixed(1)}`);
    breakdown.hillCertified = d.hillCertified ? 25 : 0;
    if (d.hillCertified) reasons.push('Hill-certified driver');
    if (opts.hillRoute && !d.hillCertified) reasons.push('Not hill-certified for a hill route');
    breakdown.categoryMatch = opts.vehicleCategorySlug ? (d.vehicleCategorySlug === opts.vehicleCategorySlug ? 15 : 0) : 10;
    if (opts.vehicleCategorySlug && d.vehicleCategorySlug === opts.vehicleCategorySlug) reasons.push('Exact vehicle category');
    breakdown.availability = d.status === 'AVAILABLE' ? 10 : d.status === 'ON_TRIP' ? 0 : 2;
    breakdown.returnLegMatch = opts.destinationCity && d.returningTo && d.returningTo.toUpperCase() === opts.destinationCity.toUpperCase() ? 15 : 0;
    if (breakdown.returnLegMatch) reasons.push(`Already returning toward ${opts.destinationCity} — empty-leg saving`);
    let proximity = 0;
    if (typeof d.distanceKm === 'number') { proximity = d.distanceKm <= 5 ? 10 : d.distanceKm <= 15 ? 7 : d.distanceKm <= 30 ? 4 : 1; }
    breakdown.proximity = proximity;
    // Normalise: components above sum to <=115; cap at 100.
    const score = Math.min(100, Object.values(breakdown).reduce((a, b) => a + b, 0));
    return { driverId: d.id, name: d.name, score, breakdown, reasons };
  });
  return scored.sort((a, b) => b.score - a.score);
}

export function emptyLegPricing(normalPaise: number, discountPct = 30): { normalPaise: number; dealPaise: number; discountPaise: number; discountPct: number } {
  const pct = Math.min(60, Math.max(0, discountPct));
  const deal = Math.round(normalPaise * (1 - pct / 100));
  return { normalPaise, dealPaise: deal, discountPaise: normalPaise - deal, discountPct: pct };
}

/** Seat-sharing per-seat price: ~1/3 of a full car, min ₹299/seat. */
export function seatSharingPerSeatPaise(fullCarPaise: number): number {
  return Math.max(29900, Math.round(fullCarPaise / 3));
}

/** Deterministic 6-digit trip OTPs (start/end) derived from booking id. Same result on every server restart. */
export function tripOtpForBooking(bookingId: string, kind: 'START' | 'END'): string {
  const s = `${bookingId}:${kind}:giricab-trip-otp`;
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); }
  return String(100000 + (Math.abs(h) % 900000));
}

export function canReviewBooking(status: string): boolean {
  return status === 'COMPLETED';
}

export interface CompareInput { distanceMeters: number; durationSeconds: number; cabPaise: number; passengers?: number }
export interface CompareOption { mode: 'CAB' | 'VOLVO_BUS' | 'SELF_DRIVE'; label: string; costPaise: number; costForPassengersPaise: number; durationSeconds: number; note: string }

/** Honest cab-vs-bus-vs-self-drive comparison (spec §5.20). Constants are admin-tunable placeholders. */
export function compareRideOptions(i: CompareInput): CompareOption[] {
  const pax = Math.max(1, Math.floor(i.passengers || 2));
  const km = i.distanceMeters / 1000;
  const volvoPerSeat = Math.max(24900, Math.round(km * 750)); // ~₹7.50/km/seat HRTC/HPRTC class
  const selfDrivePerKm = 2100; // ₹21/km all-in (rental + fuel avg, placeholder)
  return [
    { mode: 'CAB', label: 'GiriCab private cab', costPaise: i.cabPaise, costForPassengersPaise: i.cabPaise, durationSeconds: i.durationSeconds, note: 'Door-to-door, stops anywhere, hill-certified driver' },
    { mode: 'VOLVO_BUS', label: 'Volvo / HRTC bus', costPaise: volvoPerSeat, costForPassengersPaise: volvoPerSeat * pax, durationSeconds: Math.round(i.durationSeconds * 1.35), note: 'Cheapest per person; fixed departures, bus-stand to bus-stand' },
    { mode: 'SELF_DRIVE', label: 'Self-drive rental', costPaise: Math.round(km * selfDrivePerKm) + 50000, costForPassengersPaise: Math.round(km * selfDrivePerKm) + 50000, durationSeconds: Math.round(i.durationSeconds * 1.1), note: 'Drive yourself; add fuel, permits & hill-stress. Not advised first time in snow' },
  ];
}

function round2(n: number) { return Math.round(n * 100) / 100; }

// ---- Driver return-trip (empty-leg) matching ----
// Coarse corridor steps toward the Chandigarh hub. Ranking heuristic only —
// live dispatch still confirms exact driver position/availability.
const STEPS_TO_HUB: Record<string, number> = {
  chandigarh: 0, solan: 1, kasauli: 1, mandi: 1, kangra: 1,
  shimla: 2, kullu: 2, dharamshala: 2, palampur: 2, bir: 2, 'bir billing': 2,
  manali: 3, kasol: 3, jibhi: 3, dalhousie: 3, kaza: 5, spiti: 5,
};
const hubSteps = (city: string) => STEPS_TO_HUB[(city || '').trim().toLowerCase()] ?? 2;
const normCity = (c?: string) => (c || '').trim().toLowerCase();

export interface ReturnTripLeg { id: string; fromCity: string; toCity: string; vehicleCategory?: string; [k: string]: any }
export interface ReturnTripMatch { leg: ReturnTripLeg; matchType: 'HOME' | 'TOWARD_HOME' | 'ON_THE_WAY'; score: number; reason: string }

export function matchReturnTrips(
  legs: ReturnTripLeg[],
  opts: { currentCity: string; homeCity?: string; vehicleCategory?: string; claimedIds?: Iterable<string> },
): ReturnTripMatch[] {
  const current = normCity(opts.currentCity);
  const home = normCity(opts.homeCity || 'Chandigarh');
  const claimed = new Set([...(opts.claimedIds || [])].map(String));
  const out: ReturnTripMatch[] = [];
  for (const leg of legs) {
    if (claimed.has(leg.id)) continue;
    if (opts.vehicleCategory && leg.vehicleCategory && leg.vehicleCategory !== opts.vehicleCategory) continue;
    const from = normCity(leg.fromCity);
    const to = normCity(leg.toCity);
    // Leg must depart from where the driver is now (or a neighbouring town, ≤1 hub-step away).
    if (from !== current && Math.abs(hubSteps(from) - hubSteps(current)) > 1) continue;
    const nearbyPenalty = from === current ? 0 : 25; // exact-city pickup preferred over deadheading from a neighbouring town
    if (to === home) out.push({ leg, matchType: 'HOME', score: 100 - nearbyPenalty, reason: `Heads straight home to ${leg.toCity}` });
    else if (hubSteps(to) < hubSteps(current)) out.push({ leg, matchType: 'TOWARD_HOME', score: 70 - nearbyPenalty, reason: `Moves you toward ${opts.homeCity || 'Chandigarh'}` });
    else if (to === 'chandigarh') out.push({ leg, matchType: 'ON_THE_WAY', score: 60 - nearbyPenalty, reason: 'Via the Chandigarh hub — easy to reposition from there' });
    else out.push({ leg, matchType: 'ON_THE_WAY', score: 35 - nearbyPenalty, reason: 'Paid repositioning run — better than running empty' });
  }
  return out.sort((a, b) => b.score - a.score || String(a.leg.date || '').localeCompare(String(b.leg.date || '')) || String(a.leg.departTime || '').localeCompare(String(b.leg.departTime || '')));
}

// ---------------------------------------------------------------------------
// Driver KYC / onboarding documents
// ---------------------------------------------------------------------------

export const KYC_REQUIRED_DOCS = [
  'DRIVING_LICENCE',
  'RC_BOOK',
  'PERMIT',
  'INSURANCE',
  'PUC',
  'POLICE_VERIFICATION',
] as const;
export type KycDocType = (typeof KYC_REQUIRED_DOCS)[number];
export type KycDocStatus = 'PENDING' | 'VERIFIED' | 'REJECTED';

export interface KycDocument {
  docType: KycDocType;
  status: KycDocStatus;
  number?: string;
  expiryDate?: string;
  note?: string;
  submittedAt?: string;
  reviewedAt?: string;
}

export interface KycChecklistEntry {
  docType: KycDocType;
  displayStatus: KycDocStatus | 'NOT_SUBMITTED';
  number?: string;
  expiryDate?: string;
  note?: string;
  submittedAt?: string;
  reviewedAt?: string;
}

const KYC_LABELS: Record<KycDocType, string> = {
  DRIVING_LICENCE: 'Driving licence',
  RC_BOOK: 'Vehicle RC book',
  PERMIT: 'Commercial permit',
  INSURANCE: 'Vehicle insurance',
  PUC: 'PUC certificate',
  POLICE_VERIFICATION: 'Police verification',
};
export const kycDocLabel = (docType: KycDocType) => KYC_LABELS[docType];

export function isKycDocType(v: any): v is KycDocType {
  return typeof v === 'string' && (KYC_REQUIRED_DOCS as readonly string[]).includes(v);
}

/**
 * Full KYC checklist for a driver: every required document is either
 * NOT_SUBMITTED or carrying its review status. Go-live gate: all six
 * VERIFIED and none expired. Verified docs expiring within 30 days are
 * flagged as warnings (renewal reminders) without blocking go-live.
 */
export function kycSummary(docs: KycDocument[] | undefined, nowIso: string) {
  const now = Date.parse(nowIso);
  const byType = new Map<string, KycDocument>();
  for (const d of docs ?? []) if (d?.docType) byType.set(d.docType, d);

  const checklist: KycChecklistEntry[] = KYC_REQUIRED_DOCS.map((docType) => {
    const d = byType.get(docType);
    if (!d) return { docType, displayStatus: 'NOT_SUBMITTED' as const };
    return {
      docType,
      displayStatus: d.status,
      number: d.number,
      expiryDate: d.expiryDate,
      note: d.note,
      submittedAt: d.submittedAt,
      reviewedAt: d.reviewedAt,
    };
  });

  const count = (st: KycChecklistEntry['displayStatus']) => checklist.filter((c) => c.displayStatus === st).length;
  const isExpired = (c: KycChecklistEntry) => !!c.expiryDate && Date.parse(c.expiryDate) < now;
  const verifiedCount = count('VERIFIED');

  return {
    checklist,
    verifiedCount,
    pendingCount: count('PENDING'),
    rejectedCount: count('REJECTED'),
    missingCount: count('NOT_SUBMITTED'),
    completionPct: Math.round((verifiedCount / KYC_REQUIRED_DOCS.length) * 100),
    expiredDocs: checklist.filter(isExpired).map((c) => c.docType),
    expiringSoon: checklist
      .filter((c) => c.displayStatus === 'VERIFIED' && !!c.expiryDate && !isExpired(c) && Date.parse(c.expiryDate as string) - now <= 30 * 86400000)
      .map((c) => c.docType),
    canGoLive: verifiedCount === KYC_REQUIRED_DOCS.length && !checklist.some(isExpired),
  };
}

// ---------------------------------------------------------------------------
// Referral rewards (Phase 4 growth)
// ---------------------------------------------------------------------------

/** Flat wallet credit paid to BOTH sides when the invited user's first trip completes. */
export const REFERRAL_REWARD_PAISE = 25000; // ₹250

export function normalizePhoneKey(phone: any): string {
  const digits = String(phone ?? '').replace(/\D/g, '');
  const last10 = digits.slice(-10);
  return last10 ? `+91${last10}` : '';
}

/** Stable human-readable code per phone (demo-grade; collisions resolved by the service). */
export function referralCodeForPhone(phone: string): string {
  const key = normalizePhoneKey(phone) || String(phone || 'unknown');
  let h = 5381;
  for (let i = 0; i < key.length; i++) h = ((h * 33) ^ key.charCodeAt(i)) >>> 0;
  return 'GC' + h.toString(36).toUpperCase().padStart(6, '0').slice(-6);
}

export interface ReferralAttribution {
  code: string;
  inviterPhone: string;
  invitedPhone: string;
  createdAt: string;
  settledBookingId?: string;
  settledAt?: string;
}

/** Pure settlement decision: first COMPLETED trip of the invited user pays out, exactly once. */
export function evaluateReferralSettlement(input: {
  bookingStatus: string;
  attribution?: ReferralAttribution | null;
}): { eligible: boolean; reason: string } {
  if (!input.attribution) return { eligible: false, reason: 'No referral attribution for this customer' };
  if (input.bookingStatus !== 'COMPLETED') return { eligible: false, reason: 'Booking not completed yet' };
  if (input.attribution.settledBookingId) return { eligible: false, reason: 'Referral already settled' };
  return { eligible: true, reason: 'ok' };
}
