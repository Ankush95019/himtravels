import { describe, it, expect } from 'vitest';
import { bookingFarePaise, buildAnalyticsOverview, COMMISSION_PCT } from './analytics.engine';

const bk = (status: string, extra: any = {}) => ({ status, ...extra });
const snapBooking = (status: string, snapshot: any, amountPaidPaise = 0) =>
  bk(status, { quote: { snapshot }, amountPaidPaise });

describe('bookingFarePaise', () => {
  it('prefers snapshot totalPaise', () => {
    expect(bookingFarePaise(snapBooking('COMPLETED', { totalPaise: 505000 }))).toBe(505000);
  });
  it('falls back to taxable + tax', () => {
    expect(bookingFarePaise(snapBooking('COMPLETED', { taxablePaise: 450000, taxPaise: 9000 }))).toBe(459000);
  });
  it('falls back to flat fare fields, then amount paid', () => {
    expect(bookingFarePaise(bk('CONFIRMED', { farePaise: 123000 }))).toBe(123000);
    expect(bookingFarePaise(bk('CONFIRMED', { amountPaidPaise: 50000 }))).toBe(50000);
    expect(bookingFarePaise(bk('DRAFT', {}))).toBe(0);
    expect(bookingFarePaise(null)).toBe(0);
  });
});

describe('buildAnalyticsOverview bookings + revenue', () => {
  const bookings = [
    snapBooking('COMPLETED', { totalPaise: 600000 }, 600000),
    snapBooking('COMPLETED', { totalPaise: 400000 }, 400000),
    snapBooking('IN_TRIP', { totalPaise: 300000 }, 300000),
    snapBooking('CONFIRMED', { taxablePaise: 200000, taxPaise: 10000 }, 100000),
    bk('CANCELLED_BY_CUSTOMER', { amountPaidPaise: 0 }),
    bk('PENDING_PAYMENT', { amountPaidPaise: 0 }),
    bk('DRAFT', {}),
  ];
  const out = buildAnalyticsOverview({ bookings });

  it('buckets statuses correctly', () => {
    expect(out.bookings.total).toBe(7);
    expect(out.bookings.completed).toBe(2);
    expect(out.bookings.active).toBe(2);
    expect(out.bookings.cancelled).toBe(1);
    expect(out.bookings.awaitingPayment).toBe(1);
    expect(out.bookings.draft).toBe(1);
    expect(out.bookings.byStatus['COMPLETED']).toBe(2);
  });
  it('separates earned vs pipeline gross and applies 12% commission', () => {
    expect(out.revenue.earnedGrossPaise).toBe(1000000);
    expect(out.revenue.pipelineGrossPaise).toBe(510000);
    expect(out.revenue.commissionPaise).toBe(Math.round((1000000 * COMMISSION_PCT) / 100));
    expect(out.revenue.driverPayoutPaise).toBe(1000000 - out.revenue.commissionPaise);
    expect(out.revenue.avgCompletedFarePaise).toBe(500000);
    expect(out.revenue.collectedPaise).toBe(1400000);
  });
  it('computes cancellation rate over decided bookings', () => {
    expect(out.bookings.cancellationRatePct).toBe(20); // 1 / (2+2+1)
  });
  it('empty inputs produce zeros, never NaN', () => {
    const e = buildAnalyticsOverview({});
    expect(e.bookings.total).toBe(0);
    expect(e.bookings.cancellationRatePct).toBe(0);
    expect(e.revenue.avgCompletedFarePaise).toBe(0);
    expect(e.revenue.earnedGrossPaise).toBe(0);
    expect(e.demand.topRoutes).toEqual([]);
  });
});

describe('buildAnalyticsOverview demand / supply / support / payouts', () => {
  const out = buildAnalyticsOverview({
    demand: [
      { from: 'Chandigarh', to: 'Manali' },
      { from: 'Chandigarh', to: 'Manali' },
      { from: 'chandigarh', to: 'manali' },
      { from: 'Delhi', to: 'Shimla' },
      { from: '', to: '' },
    ],
    drivers: [
      { status: 'AVAILABLE' },
      { status: 'AVAILABLE' },
      { status: 'ON_TRIP' },
      { status: 'OFFLINE' },
    ],
    tickets: [{ status: 'OPEN' }, { status: 'OPEN' }, { status: 'RESOLVED' }],
    payouts: [
      { payoutPaise: 538560, grossPaise: 612000, status: 'READY' },
      { payoutPaise: 400400, grossPaise: 455000, status: 'PENDING_VERIFICATION' },
    ],
    emptyLegsLive: 5,
  });

  it('ranks demand routes case-insensitively and skips blank rows', () => {
    expect(out.demand.totalSearches).toBe(5);
    expect(out.demand.uniqueRoutes).toBe(2);
    expect(out.demand.topRoutes[0]).toMatchObject({ count: 3 });
    expect(out.demand.topRoutes[0].from.toLowerCase()).toBe('chandigarh');
  });
  it('counts supply, support and payouts', () => {
    expect(out.supply).toMatchObject({ driversTotal: 4, driversAvailable: 2, driversOnTrip: 1, driversOffline: 1, emptyLegsLive: 5 });
    expect(out.support).toMatchObject({ ticketsTotal: 3, ticketsOpen: 2, ticketsResolved: 1 });
    expect(out.payouts).toMatchObject({ driversWithPayouts: 2, totalPayoutPaise: 938960, totalGrossPaise: 1067000, readyCount: 1 });
  });
});
