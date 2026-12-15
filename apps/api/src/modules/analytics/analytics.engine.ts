/**
 * Admin analytics aggregation (pure functions — unit-tested without Nest).
 *
 * Definitions (kept deliberately simple and honest):
 * - "Earned gross"  = fare sum of COMPLETED bookings (money actually made).
 * - "Pipeline gross" = fare sum of active bookings (CONFIRMED .. IN_TRIP).
 * - Commission is the platform's flat 12% of earned gross (matches the
 *   driver-facing "transparent 12% commission" copy); driver payout = rest.
 * - Cancellation rate = cancelled / (completed + active + cancelled).
 */

export const COMMISSION_PCT = 12;

const ACTIVE_STATUSES = new Set([
  'CONFIRMED',
  'DRIVER_ASSIGNED',
  'DRIVER_ACCEPTED',
  'DRIVER_ARRIVED',
  'DRIVER_EN_ROUTE',
  'IN_TRIP',
]);

const round0 = (n: number) => Math.round(Number.isFinite(n) ? n : 0);

/** Best-effort fare (paise) for a booking record in either storage shape. */
export function bookingFarePaise(b: any): number {
  const snap = b?.quote?.snapshot ?? b?.quote ?? {};
  const direct = snap.totalPaise ?? snap.grandTotalPaise ?? snap.farePaise;
  if (typeof direct === 'number' && direct > 0) return round0(direct);
  const taxable = snap.taxablePaise ?? snap.subtotalPaise;
  if (typeof taxable === 'number' && taxable > 0) return round0(taxable + (snap.taxPaise ?? 0));
  const flat = b?.farePaise ?? b?.totalPaise;
  if (typeof flat === 'number' && flat > 0) return round0(flat);
  return round0(b?.amountPaidPaise || 0);
}

export interface AnalyticsInputs {
  /** Platform commission % (admin-configurable via site settings; defaults to 12). */
  commissionPct?: number;
  bookings?: any[];
  drivers?: any[];
  demand?: any[];
  tickets?: any[];
  payouts?: any[];
  emptyLegsLive?: number;
}

export function buildAnalyticsOverview(input: AnalyticsInputs) {
  const bookings = input.bookings ?? [];
  const drivers = input.drivers ?? [];
  const demand = input.demand ?? [];
  const tickets = input.tickets ?? [];
  const payouts = input.payouts ?? [];

  // ---- Bookings + revenue -------------------------------------------------
  const byStatus: Record<string, number> = {};
  let active = 0;
  let completed = 0;
  let cancelled = 0;
  let awaitingPayment = 0;
  let draft = 0;
  let earnedGrossPaise = 0;
  let pipelineGrossPaise = 0;
  let collectedPaise = 0;

  for (const b of bookings) {
    const status = String(b?.status || 'UNKNOWN');
    byStatus[status] = (byStatus[status] || 0) + 1;
    const fare = bookingFarePaise(b);
    collectedPaise += round0(b?.amountPaidPaise || 0);
    if (status === 'COMPLETED') {
      completed += 1;
      earnedGrossPaise += fare;
    } else if (ACTIVE_STATUSES.has(status)) {
      active += 1;
      pipelineGrossPaise += fare;
    } else if (status.startsWith('CANCELLED')) {
      cancelled += 1;
    } else if (status === 'PENDING_PAYMENT') {
      awaitingPayment += 1;
    } else if (status === 'DRAFT') {
      draft += 1;
    }
  }

  const decided = completed + active + cancelled;
  const commissionPct =
    typeof input.commissionPct === 'number' && Number.isFinite(input.commissionPct)
      ? Math.min(40, Math.max(0, input.commissionPct))
      : COMMISSION_PCT;
  const commissionPaise = round0((earnedGrossPaise * commissionPct) / 100);

  // ---- Demand -------------------------------------------------------------
  const routeCounts = new Map<string, { from: string; to: string; count: number }>();
  for (const d of demand) {
    const from = String(d?.from || '').trim();
    const to = String(d?.to || '').trim();
    if (!from && !to) continue;
    const key = `${from} → ${to}`.toLowerCase();
    const cur = routeCounts.get(key);
    if (cur) cur.count += 1;
    else routeCounts.set(key, { from, to, count: 1 });
  }
  const topRoutes = [...routeCounts.values()].sort((a, b) => b.count - a.count).slice(0, 8);

  // ---- Supply -------------------------------------------------------------
  let driversAvailable = 0;
  let driversOnTrip = 0;
  let driversOffline = 0;
  for (const d of drivers) {
    if (d?.status === 'AVAILABLE') driversAvailable += 1;
    else if (d?.status === 'ON_TRIP') driversOnTrip += 1;
    else driversOffline += 1;
  }

  // ---- Support ------------------------------------------------------------
  let ticketsOpen = 0;
  let ticketsResolved = 0;
  for (const t of tickets) {
    const s = String(t?.status || '').toUpperCase();
    if (s === 'OPEN') ticketsOpen += 1;
    else if (s === 'RESOLVED' || s === 'CLOSED' || s === 'DONE') ticketsResolved += 1;
  }

  // ---- Payouts ------------------------------------------------------------
  let payoutsTotalPaise = 0;
  let payoutsGrossPaise = 0;
  let payoutsReady = 0;
  for (const p of payouts) {
    payoutsTotalPaise += round0(p?.payoutPaise ?? p?.amountPaise ?? 0);
    payoutsGrossPaise += round0(p?.grossPaise ?? 0);
    if (String(p?.status || '').toUpperCase() === 'READY') payoutsReady += 1;
  }

  return {
    generatedAt: new Date().toISOString(),
    bookings: {
      total: bookings.length,
      byStatus,
      active,
      completed,
      cancelled,
      awaitingPayment,
      draft,
      cancellationRatePct: decided > 0 ? round0((cancelled / decided) * 1000) / 10 : 0,
    },
    revenue: {
      earnedGrossPaise,
      pipelineGrossPaise,
      collectedPaise,
      commissionPaise,
      commissionPct,
      driverPayoutPaise: earnedGrossPaise - commissionPaise,
      avgCompletedFarePaise: completed > 0 ? round0(earnedGrossPaise / completed) : 0,
    },
    demand: {
      totalSearches: demand.length,
      uniqueRoutes: routeCounts.size,
      topRoutes,
    },
    supply: {
      driversTotal: drivers.length,
      driversAvailable,
      driversOnTrip,
      driversOffline,
      emptyLegsLive: round0(input.emptyLegsLive ?? 0),
    },
    support: {
      ticketsTotal: tickets.length,
      ticketsOpen,
      ticketsResolved,
    },
    payouts: {
      driversWithPayouts: payouts.length,
      totalPayoutPaise: payoutsTotalPaise,
      totalGrossPaise: payoutsGrossPaise,
      readyCount: payoutsReady,
    },
  };
}
