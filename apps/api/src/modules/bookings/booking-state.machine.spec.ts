import { describe, it, expect } from 'vitest';
import {
  transition,
  assertTransition,
  getAllowedActions,
  isTerminalStatus,
  type TransitionContext,
} from './booking-state.machine';

const base = (overrides: Partial<TransitionContext> = {}): TransitionContext => ({
  bookingId: 'bk_123',
  from: 'DRAFT',
  action: 'QUOTE_CREATED',
  actorType: 'CUSTOMER',
  actorId: 'user_1',
  now: '2026-12-10T10:00:00.000Z',
  ...overrides,
});

describe('booking-state.machine', () => {
  describe('happy path', () => {
    it('moves DRAFT -> PENDING_PAYMENT on QUOTE_CREATED', () => {
      const r = transition(base());
      expect(r.ok).toBe(true);
      if (!r.ok) return;
      expect(r.transition.to).toBe('PENDING_PAYMENT');
      expect(r.transition.from).toBe('DRAFT');
      expect(r.transition.createdAt).toBe('2026-12-10T10:00:00.000Z');
    });

    it('moves PENDING_PAYMENT -> CONFIRMED on PAYMENT_CONFIRMED and emits notifications', () => {
      const r = transition(base({ from: 'PENDING_PAYMENT', action: 'PAYMENT_CONFIRMED', actorType: 'SYSTEM' }));
      expect(r.ok).toBe(true);
      if (!r.ok) return;
      expect(r.transition.to).toBe('CONFIRMED');
      expect(r.sideEffects).toEqual(
        expect.arrayContaining([
          expect.objectContaining({ type: 'NOTIFY_CUSTOMER', template: 'booking_confirmed' }),
          expect.objectContaining({ type: 'NOTIFY_OPS' }),
        ]),
      );
    });

    it('keeps PENDING_PAYMENT on PAYMENT_FAILED (retry allowed)', () => {
      const r = transition(base({ from: 'PENDING_PAYMENT', action: 'PAYMENT_FAILED', actorType: 'SYSTEM' }));
      expect(r.ok).toBe(true);
      if (!r.ok) return;
      expect(r.transition.to).toBe('PENDING_PAYMENT');
    });

    it('walks the full happy path to COMPLETED', () => {
      const steps: Array<[TransitionContext['from'], TransitionContext['action'], TransitionContext['actorType'], string]> = [
        ['DRAFT', 'QUOTE_CREATED', 'CUSTOMER', 'PENDING_PAYMENT'],
        ['PENDING_PAYMENT', 'PAYMENT_CONFIRMED', 'SYSTEM', 'CONFIRMED'],
        ['CONFIRMED', 'ASSIGN_DRIVER', 'ADMIN', 'DRIVER_ASSIGNED'],
        ['DRIVER_ASSIGNED', 'DRIVER_EN_ROUTE', 'DRIVER', 'DRIVER_EN_ROUTE'],
        ['DRIVER_EN_ROUTE', 'DRIVER_ARRIVED', 'DRIVER', 'DRIVER_ARRIVED'],
        ['DRIVER_ARRIVED', 'TRIP_STARTED', 'DRIVER', 'IN_TRIP'],
        ['IN_TRIP', 'TRIP_COMPLETED', 'DRIVER', 'COMPLETED'],
      ];

      for (const [from, action, actorType, expectedTo] of steps) {
        const r = transition(base({ from, action, actorType, actorId: 'actor_1' }));
        expect(r.ok).toBe(true);
        if (!r.ok) continue;
        expect(r.transition.to).toBe(expectedTo);
      }
    });

    it('emits review + invoice + release on TRIP_COMPLETED', () => {
      const r = transition(base({ from: 'IN_TRIP', action: 'TRIP_COMPLETED', actorType: 'DRIVER', actorId: 'drv_1' }));
      expect(r.ok).toBe(true);
      if (!r.ok) return;
      expect(r.sideEffects).toEqual(
        expect.arrayContaining([
          expect.objectContaining({ type: 'REQUEST_REVIEW' }),
          expect.objectContaining({ type: 'GENERATE_INVOICE' }),
          expect.objectContaining({ type: 'RELEASE_DRIVER' }),
        ]),
      );
    });
  });

  describe('cash-to-driver / direct confirm', () => {
    it('allows DRAFT -> CONFIRMED on PAYMENT_CONFIRMED (cash-to-driver flow)', () => {
      const r = transition(base({ from: 'DRAFT', action: 'PAYMENT_CONFIRMED', actorType: 'SYSTEM' }));
      expect(r.ok).toBe(true);
      if (!r.ok) return;
      expect(r.transition.to).toBe('CONFIRMED');
    });
  });

  describe('cancellations', () => {
    it('allows customer to cancel from CONFIRMED and triggers refund', () => {
      const r = transition(base({ from: 'CONFIRMED', action: 'CANCEL_BY_CUSTOMER', actorType: 'CUSTOMER' }));
      expect(r.ok).toBe(true);
      if (!r.ok) return;
      expect(r.transition.to).toBe('CANCELLED_BY_CUSTOMER');
      expect(r.sideEffects).toEqual(expect.arrayContaining([expect.objectContaining({ type: 'INITIATE_REFUND' })]));
    });

    it('allows customer to cancel from DRIVER_EN_ROUTE and releases driver', () => {
      const r = transition(base({ from: 'DRIVER_EN_ROUTE', action: 'CANCEL_BY_CUSTOMER', actorType: 'CUSTOMER' }));
      expect(r.ok).toBe(true);
      if (!r.ok) return;
      expect(r.transition.to).toBe('CANCELLED_BY_CUSTOMER');
      expect(r.sideEffects).toEqual(expect.arrayContaining([expect.objectContaining({ type: 'RELEASE_DRIVER' })]));
    });

    it('does NOT allow customer to cancel once IN_TRIP', () => {
      const r = transition(base({ from: 'IN_TRIP', action: 'CANCEL_BY_CUSTOMER', actorType: 'CUSTOMER' }));
      expect(r.ok).toBe(false);
      if (r.ok) return;
      expect(r.code).toBe('INVALID_TRANSITION');
    });

    it('allows admin to cancel even when IN_TRIP', () => {
      const r = transition(base({ from: 'IN_TRIP', action: 'CANCEL_BY_ADMIN', actorType: 'ADMIN' }));
      expect(r.ok).toBe(true);
      if (!r.ok) return;
      expect(r.transition.to).toBe('CANCELLED_BY_ADMIN');
    });
  });

  describe('driver cancellation triggers backup flow', () => {
    it('triggers backup driver flow when driver cancels after assignment', () => {
      const r = transition(base({ from: 'DRIVER_ASSIGNED', action: 'CANCEL_BY_DRIVER', actorType: 'DRIVER', actorId: 'drv_1' }));
      expect(r.ok).toBe(true);
      if (!r.ok) return;
      expect(r.transition.to).toBe('CANCELLED_BY_DRIVER');
      expect(r.sideEffects).toEqual(
        expect.arrayContaining([
          expect.objectContaining({ type: 'TRIGGER_BACKUP_DRIVER_FLOW' }),
          expect.objectContaining({ type: 'NOTIFY_CUSTOMER', template: 'driver_cancelled_reassigning' }),
          expect.objectContaining({ type: 'RELEASE_DRIVER' }),
        ]),
      );
    });

    it('triggers backup flow when driver cancels en route', () => {
      const r = transition(base({ from: 'DRIVER_EN_ROUTE', action: 'CANCEL_BY_DRIVER', actorType: 'DRIVER' }));
      expect(r.ok).toBe(true);
      if (!r.ok) return;
      expect(r.sideEffects.some((e) => e.type === 'TRIGGER_BACKUP_DRIVER_FLOW')).toBe(true);
    });

    it('allows ops to reassign a backup driver after driver cancellation', () => {
      const r = transition(base({ from: 'CANCELLED_BY_DRIVER', action: 'ASSIGN_DRIVER', actorType: 'ADMIN', actorId: 'ops_1' }));
      expect(r.ok).toBe(true);
      if (!r.ok) return;
      expect(r.transition.to).toBe('DRIVER_ASSIGNED');
      expect(r.sideEffects).toEqual(
        expect.arrayContaining([
          expect.objectContaining({ type: 'NOTIFY_CUSTOMER', template: 'backup_driver_assigned' }),
        ]),
      );
    });

    it('allows admin to cancel and refund if backup driver cannot be found', () => {
      const r = transition(base({ from: 'CANCELLED_BY_DRIVER', action: 'CANCEL_BY_ADMIN', actorType: 'ADMIN' }));
      expect(r.ok).toBe(true);
      if (!r.ok) return;
      expect(r.transition.to).toBe('CANCELLED_BY_ADMIN');
    });
  });

  describe('no show', () => {
    it('allows driver/admin/system to mark no-show at DRIVER_ARRIVED', () => {
      const r = transition(base({ from: 'DRIVER_ARRIVED', action: 'MARK_NO_SHOW', actorType: 'DRIVER' }));
      expect(r.ok).toBe(true);
      if (!r.ok) return;
      expect(r.transition.to).toBe('NO_SHOW');
      expect(r.sideEffects).toEqual(expect.arrayContaining([expect.objectContaining({ type: 'RELEASE_DRIVER' })]));
    });

    it('does not allow no-show before driver arrives', () => {
      const r = transition(base({ from: 'DRIVER_EN_ROUTE', action: 'MARK_NO_SHOW', actorType: 'DRIVER' }));
      expect(r.ok).toBe(false);
    });
  });

  describe('reschedule', () => {
    it('allows reschedule from CONFIRMED and then reconfirm', () => {
      const r1 = transition(base({ from: 'CONFIRMED', action: 'RESCHEDULE', actorType: 'CUSTOMER' }));
      expect(r1.ok).toBe(true);
      if (!r1.ok) return;
      expect(r1.transition.to).toBe('RESCHEDULED');

      const r2 = transition(base({ from: 'RESCHEDULED', action: 'RESCHEDULE_CONFIRMED', actorType: 'ADMIN' }));
      expect(r2.ok).toBe(true);
      if (!r2.ok) return;
      expect(r2.transition.to).toBe('CONFIRMED');
    });

    it('releases driver when rescheduling an assigned booking', () => {
      const r = transition(base({ from: 'DRIVER_ASSIGNED', action: 'RESCHEDULE', actorType: 'ADMIN' }));
      expect(r.ok).toBe(true);
      if (!r.ok) return;
      expect(r.sideEffects).toEqual(expect.arrayContaining([expect.objectContaining({ type: 'RELEASE_DRIVER' })]));
    });
  });

  describe('refunds', () => {
    it('marks cancelled booking as REFUNDED', () => {
      const r = transition(base({ from: 'CANCELLED_BY_CUSTOMER', action: 'REFUND_ISSUED', actorType: 'SYSTEM' }));
      expect(r.ok).toBe(true);
      if (!r.ok) return;
      expect(r.transition.to).toBe('REFUNDED');
      expect(r.sideEffects).toEqual(expect.arrayContaining([expect.objectContaining({ type: 'NOTIFY_CUSTOMER', template: 'refund_issued' })]));
    });

    it('does not refund a completed booking via this action', () => {
      const r = transition(base({ from: 'COMPLETED', action: 'REFUND_ISSUED', actorType: 'ADMIN' }));
      expect(r.ok).toBe(false);
      if (r.ok) return;
      expect(r.code).toBe('TERMINAL_STATE');
    });
  });

  describe('guards and errors', () => {
    it('rejects invalid transition', () => {
      const r = transition(base({ from: 'DRAFT', action: 'TRIP_COMPLETED', actorType: 'SYSTEM' }));
      expect(r.ok).toBe(false);
      if (r.ok) return;
      expect(r.code).toBe('INVALID_TRANSITION');
      expect(r.message).toMatch(/Cannot apply action/);
    });

    it('rejects unauthorized actor', () => {
      // Only ADMIN/SYSTEM can assign driver
      const r = transition(base({ from: 'CONFIRMED', action: 'ASSIGN_DRIVER', actorType: 'CUSTOMER' }));
      expect(r.ok).toBe(false);
      if (r.ok) return;
      expect(r.code).toBe('UNAUTHORIZED_ACTOR');
    });

    it('rejects transitions from terminal states', () => {
      const r = transition(base({ from: 'COMPLETED', action: 'CANCEL_BY_ADMIN', actorType: 'ADMIN' }));
      expect(r.ok).toBe(false);
      if (r.ok) return;
      expect(r.code).toBe('TERMINAL_STATE');
    });

    it('assertTransition throws with statusCode on invalid transition', () => {
      expect(() =>
        assertTransition(base({ from: 'CONFIRMED', action: 'ASSIGN_DRIVER', actorType: 'CUSTOMER' })),
      ).toThrow(/not allowed/);
    });
  });

  describe('helpers', () => {
    it('lists allowed actions for a state', () => {
      const actions = getAllowedActions('CONFIRMED');
      expect(actions).toContain('ASSIGN_DRIVER');
      expect(actions).toContain('CANCEL_BY_CUSTOMER');
      expect(actions).toContain('CANCEL_BY_ADMIN');
      expect(actions).toContain('RESCHEDULE');
      expect(actions).not.toContain('TRIP_COMPLETED');
    });

    it('filters allowed actions by actor type', () => {
      const customerActions = getAllowedActions('CONFIRMED', 'CUSTOMER');
      expect(customerActions).toContain('CANCEL_BY_CUSTOMER');
      expect(customerActions).toContain('RESCHEDULE');
      expect(customerActions).not.toContain('ASSIGN_DRIVER');
    });

    it('identifies terminal statuses', () => {
      expect(isTerminalStatus('COMPLETED')).toBe(true);
      expect(isTerminalStatus('REFUNDED')).toBe(true);
      expect(isTerminalStatus('CANCELLED_BY_CUSTOMER')).toBe(false); // can still be refunded
      expect(isTerminalStatus('IN_TRIP')).toBe(false);
    });
  });
});
