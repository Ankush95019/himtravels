/**
 * Booking state machine.
 *
 * Pure domain logic: validates transitions and returns the transition record.
 * No DB, no side effects. The service layer persists the transition and triggers
 * side effects (notifications, refunds, dispatch) based on the result.
 */

export const BOOKING_STATUSES = [
  'DRAFT',
  'PENDING_PAYMENT',
  'CONFIRMED',
  'DRIVER_ASSIGNED',
  'DRIVER_EN_ROUTE',
  'DRIVER_ARRIVED',
  'IN_TRIP',
  'COMPLETED',
  'CANCELLED_BY_CUSTOMER',
  'CANCELLED_BY_DRIVER',
  'CANCELLED_BY_ADMIN',
  'NO_SHOW',
  'RESCHEDULED',
  'REFUNDED',
] as const;

export type BookingStatus = (typeof BOOKING_STATUSES)[number];

export const ACTOR_TYPES = ['CUSTOMER', 'DRIVER', 'ADMIN', 'SYSTEM'] as const;
export type ActorType = (typeof ACTOR_TYPES)[number];

export type BookingAction =
  | 'QUOTE_CREATED'
  | 'PAYMENT_INITIATED'
  | 'PAYMENT_CONFIRMED'
  | 'PAYMENT_FAILED'
  | 'ASSIGN_DRIVER'
  | 'DRIVER_ACCEPTED'
  | 'DRIVER_EN_ROUTE'
  | 'DRIVER_ARRIVED'
  | 'TRIP_STARTED'
  | 'TRIP_COMPLETED'
  | 'CANCEL_BY_CUSTOMER'
  | 'CANCEL_BY_DRIVER'
  | 'CANCEL_BY_ADMIN'
  | 'MARK_NO_SHOW'
  | 'RESCHEDULE'
  | 'RESCHEDULE_CONFIRMED'
  | 'REFUND_ISSUED'
  | 'EXPIRE';

export interface TransitionContext {
  bookingId: string;
  from: BookingStatus;
  action: BookingAction;
  actorType: ActorType;
  actorId: string | null;
  reason?: string;
  metadata?: Record<string, unknown>;
  now?: string; // ISO timestamp (injectable for tests)
}

export interface TransitionResult {
  ok: true;
  transition: {
    bookingId: string;
    from: BookingStatus;
    to: BookingStatus;
    action: BookingAction;
    actorType: ActorType;
    actorId: string | null;
    reason: string | null;
    metadata: Record<string, unknown>;
    createdAt: string;
  };
  sideEffects: SideEffect[];
}

export interface TransitionError {
  ok: false;
  code: 'INVALID_TRANSITION' | 'UNAUTHORIZED_ACTOR' | 'TERMINAL_STATE';
  message: string;
  from: BookingStatus;
  action: BookingAction;
}

export type SideEffect =
  | { type: 'NOTIFY_CUSTOMER'; template: string }
  | { type: 'NOTIFY_DRIVER'; template: string }
  | { type: 'NOTIFY_OPS'; template: string }
  | { type: 'TRIGGER_BACKUP_DRIVER_FLOW' }
  | { type: 'INITIATE_REFUND' }
  | { type: 'RELEASE_DRIVER' }
  | { type: 'REQUEST_REVIEW' }
  | { type: 'GENERATE_INVOICE' }
  | { type: 'SCHEDULE_RETURN_REMINDER' };

type TransitionDef = {
  to: BookingStatus;
  allowedActors: ActorType[];
  sideEffects?: SideEffect[];
};

/**
 * Allowed transitions keyed by `${from}::${action}`.
 * This is the single source of truth for the booking lifecycle.
 */
const TRANSITIONS: Record<string, TransitionDef> = {
  // --- Happy path ---
  'DRAFT::QUOTE_CREATED': {
    to: 'PENDING_PAYMENT',
    allowedActors: ['CUSTOMER', 'ADMIN', 'SYSTEM'],
  },
  'DRAFT::PAYMENT_CONFIRMED': {
    // Cash-to-driver / zero-advance flows can skip pending_payment
    to: 'CONFIRMED',
    allowedActors: ['CUSTOMER', 'ADMIN', 'SYSTEM'],
    sideEffects: [{ type: 'NOTIFY_CUSTOMER', template: 'booking_confirmed' }, { type: 'NOTIFY_OPS', template: 'new_booking' }],
  },
  'PENDING_PAYMENT::PAYMENT_CONFIRMED': {
    to: 'CONFIRMED',
    allowedActors: ['CUSTOMER', 'ADMIN', 'SYSTEM'],
    sideEffects: [{ type: 'NOTIFY_CUSTOMER', template: 'booking_confirmed' }, { type: 'NOTIFY_OPS', template: 'new_booking' }],
  },
  'PENDING_PAYMENT::PAYMENT_FAILED': {
    to: 'PENDING_PAYMENT', // stays pending; customer can retry
    allowedActors: ['CUSTOMER', 'ADMIN', 'SYSTEM'],
    sideEffects: [{ type: 'NOTIFY_CUSTOMER', template: 'payment_failed' }],
  },
  'CONFIRMED::ASSIGN_DRIVER': {
    to: 'DRIVER_ASSIGNED',
    allowedActors: ['ADMIN', 'SYSTEM'],
    sideEffects: [{ type: 'NOTIFY_CUSTOMER', template: 'driver_assigned' }, { type: 'NOTIFY_DRIVER', template: 'trip_assigned' }],
  },
  'DRIVER_ASSIGNED::DRIVER_EN_ROUTE': {
    to: 'DRIVER_EN_ROUTE',
    allowedActors: ['DRIVER', 'ADMIN', 'SYSTEM'],
    sideEffects: [{ type: 'NOTIFY_CUSTOMER', template: 'driver_en_route' }],
  },
  'DRIVER_EN_ROUTE::DRIVER_ARRIVED': {
    to: 'DRIVER_ARRIVED',
    allowedActors: ['DRIVER', 'ADMIN', 'SYSTEM'],
    sideEffects: [{ type: 'NOTIFY_CUSTOMER', template: 'driver_arrived' }],
  },
  'DRIVER_ARRIVED::TRIP_STARTED': {
    to: 'IN_TRIP',
    allowedActors: ['DRIVER', 'ADMIN', 'SYSTEM'],
    sideEffects: [{ type: 'NOTIFY_CUSTOMER', template: 'trip_started' }],
  },
  'IN_TRIP::TRIP_COMPLETED': {
    to: 'COMPLETED',
    allowedActors: ['DRIVER', 'ADMIN', 'SYSTEM'],
    sideEffects: [
      { type: 'NOTIFY_CUSTOMER', template: 'trip_completed' },
      { type: 'REQUEST_REVIEW', },
      { type: 'GENERATE_INVOICE' },
      { type: 'RELEASE_DRIVER' },
    ],
  },

  // --- Driver can also accept (keeps status as driver_assigned but logs action) ---
  'DRIVER_ASSIGNED::DRIVER_ACCEPTED': {
    to: 'DRIVER_ASSIGNED',
    allowedActors: ['DRIVER', 'SYSTEM'],
  },

  // --- Cancellations by customer ---
  'DRAFT::CANCEL_BY_CUSTOMER': {
    to: 'CANCELLED_BY_CUSTOMER',
    allowedActors: ['CUSTOMER', 'ADMIN', 'SYSTEM'],
  },
  'PENDING_PAYMENT::CANCEL_BY_CUSTOMER': {
    to: 'CANCELLED_BY_CUSTOMER',
    allowedActors: ['CUSTOMER', 'ADMIN', 'SYSTEM'],
    sideEffects: [{ type: 'NOTIFY_OPS', template: 'booking_cancelled' }],
  },
  'CONFIRMED::CANCEL_BY_CUSTOMER': {
    to: 'CANCELLED_BY_CUSTOMER',
    allowedActors: ['CUSTOMER', 'ADMIN', 'SYSTEM'],
    sideEffects: [
      { type: 'NOTIFY_OPS', template: 'booking_cancelled' },
      { type: 'NOTIFY_CUSTOMER', template: 'booking_cancelled' },
      { type: 'INITIATE_REFUND' },
    ],
  },
  'DRIVER_ASSIGNED::CANCEL_BY_CUSTOMER': {
    to: 'CANCELLED_BY_CUSTOMER',
    allowedActors: ['CUSTOMER', 'ADMIN', 'SYSTEM'],
    sideEffects: [
      { type: 'NOTIFY_DRIVER', template: 'booking_cancelled' },
      { type: 'NOTIFY_OPS', template: 'booking_cancelled' },
      { type: 'RELEASE_DRIVER' },
      { type: 'INITIATE_REFUND' },
    ],
  },
  'DRIVER_EN_ROUTE::CANCEL_BY_CUSTOMER': {
    to: 'CANCELLED_BY_CUSTOMER',
    allowedActors: ['CUSTOMER', 'ADMIN', 'SYSTEM'],
    sideEffects: [
      { type: 'NOTIFY_DRIVER', template: 'booking_cancelled' },
      { type: 'NOTIFY_OPS', template: 'booking_cancelled' },
      { type: 'RELEASE_DRIVER' },
      { type: 'INITIATE_REFUND' },
    ],
  },
  'DRIVER_ARRIVED::CANCEL_BY_CUSTOMER': {
    to: 'CANCELLED_BY_CUSTOMER',
    allowedActors: ['CUSTOMER', 'ADMIN', 'SYSTEM'],
    sideEffects: [
      { type: 'NOTIFY_DRIVER', template: 'booking_cancelled' },
      { type: 'NOTIFY_OPS', template: 'booking_cancelled' },
      { type: 'RELEASE_DRIVER' },
      { type: 'INITIATE_REFUND' },
    ],
  },

  // --- Cancellations by driver (triggers backup flow) ---
  'DRIVER_ASSIGNED::CANCEL_BY_DRIVER': {
    to: 'CANCELLED_BY_DRIVER',
    allowedActors: ['DRIVER', 'ADMIN', 'SYSTEM'],
    sideEffects: [
      { type: 'TRIGGER_BACKUP_DRIVER_FLOW' },
      { type: 'NOTIFY_OPS', template: 'driver_cancelled' },
      { type: 'NOTIFY_CUSTOMER', template: 'driver_cancelled_reassigning' },
      { type: 'RELEASE_DRIVER' },
    ],
  },
  'DRIVER_EN_ROUTE::CANCEL_BY_DRIVER': {
    to: 'CANCELLED_BY_DRIVER',
    allowedActors: ['DRIVER', 'ADMIN', 'SYSTEM'],
    sideEffects: [
      { type: 'TRIGGER_BACKUP_DRIVER_FLOW' },
      { type: 'NOTIFY_OPS', template: 'driver_cancelled' },
      { type: 'NOTIFY_CUSTOMER', template: 'driver_cancelled_reassigning' },
      { type: 'RELEASE_DRIVER' },
    ],
  },
  'DRIVER_ARRIVED::CANCEL_BY_DRIVER': {
    to: 'CANCELLED_BY_DRIVER',
    allowedActors: ['DRIVER', 'ADMIN', 'SYSTEM'],
    sideEffects: [
      { type: 'TRIGGER_BACKUP_DRIVER_FLOW' },
      { type: 'NOTIFY_OPS', template: 'driver_cancelled' },
      { type: 'NOTIFY_CUSTOMER', template: 'driver_cancelled_reassigning' },
      { type: 'RELEASE_DRIVER' },
    ],
  },

  // --- Cancellations by admin (any non-terminal) ---
  'DRAFT::CANCEL_BY_ADMIN': { to: 'CANCELLED_BY_ADMIN', allowedActors: ['ADMIN', 'SYSTEM'] },
  'PENDING_PAYMENT::CANCEL_BY_ADMIN': {
    to: 'CANCELLED_BY_ADMIN',
    allowedActors: ['ADMIN', 'SYSTEM'],
    sideEffects: [{ type: 'NOTIFY_CUSTOMER', template: 'booking_cancelled_admin' }],
  },
  'CONFIRMED::CANCEL_BY_ADMIN': {
    to: 'CANCELLED_BY_ADMIN',
    allowedActors: ['ADMIN', 'SYSTEM'],
    sideEffects: [{ type: 'NOTIFY_CUSTOMER', template: 'booking_cancelled_admin' }, { type: 'INITIATE_REFUND' }],
  },
  'DRIVER_ASSIGNED::CANCEL_BY_ADMIN': {
    to: 'CANCELLED_BY_ADMIN',
    allowedActors: ['ADMIN', 'SYSTEM'],
    sideEffects: [{ type: 'NOTIFY_CUSTOMER', template: 'booking_cancelled_admin' }, { type: 'NOTIFY_DRIVER', template: 'booking_cancelled' }, { type: 'RELEASE_DRIVER' }, { type: 'INITIATE_REFUND' }],
  },
  'DRIVER_EN_ROUTE::CANCEL_BY_ADMIN': {
    to: 'CANCELLED_BY_ADMIN',
    allowedActors: ['ADMIN', 'SYSTEM'],
    sideEffects: [{ type: 'NOTIFY_CUSTOMER', template: 'booking_cancelled_admin' }, { type: 'NOTIFY_DRIVER', template: 'booking_cancelled' }, { type: 'RELEASE_DRIVER' }, { type: 'INITIATE_REFUND' }],
  },
  'DRIVER_ARRIVED::CANCEL_BY_ADMIN': {
    to: 'CANCELLED_BY_ADMIN',
    allowedActors: ['ADMIN', 'SYSTEM'],
    sideEffects: [{ type: 'NOTIFY_CUSTOMER', template: 'booking_cancelled_admin' }, { type: 'NOTIFY_DRIVER', template: 'booking_cancelled' }, { type: 'RELEASE_DRIVER' }, { type: 'INITIATE_REFUND' }],
  },
  'IN_TRIP::CANCEL_BY_ADMIN': {
    to: 'CANCELLED_BY_ADMIN',
    allowedActors: ['ADMIN', 'SYSTEM'],
    sideEffects: [{ type: 'NOTIFY_CUSTOMER', template: 'booking_cancelled_admin' }, { type: 'NOTIFY_DRIVER', template: 'booking_cancelled' }, { type: 'RELEASE_DRIVER' }],
  },

  // --- No show ---
  'DRIVER_ARRIVED::MARK_NO_SHOW': {
    to: 'NO_SHOW',
    allowedActors: ['DRIVER', 'ADMIN', 'SYSTEM'],
    sideEffects: [{ type: 'NOTIFY_OPS', template: 'no_show' }, { type: 'RELEASE_DRIVER' }],
  },

  // --- Reschedule ---
  'CONFIRMED::RESCHEDULE': {
    to: 'RESCHEDULED',
    allowedActors: ['CUSTOMER', 'ADMIN', 'SYSTEM'],
    sideEffects: [{ type: 'NOTIFY_OPS', template: 'booking_rescheduled' }],
  },
  'DRIVER_ASSIGNED::RESCHEDULE': {
    to: 'RESCHEDULED',
    allowedActors: ['CUSTOMER', 'ADMIN', 'SYSTEM'],
    sideEffects: [{ type: 'NOTIFY_DRIVER', template: 'booking_rescheduled' }, { type: 'RELEASE_DRIVER' }, { type: 'NOTIFY_OPS', template: 'booking_rescheduled' }],
  },
  'RESCHEDULED::RESCHEDULE_CONFIRMED': {
    to: 'CONFIRMED',
    allowedActors: ['ADMIN', 'SYSTEM', 'CUSTOMER'],
    sideEffects: [{ type: 'NOTIFY_CUSTOMER', template: 'booking_rescheduled_confirmed' }],
  },

  // --- Refunds (booking status tracking; payment refund is tracked separately) ---
  'CANCELLED_BY_CUSTOMER::REFUND_ISSUED': {
    to: 'REFUNDED',
    allowedActors: ['ADMIN', 'SYSTEM'],
    sideEffects: [{ type: 'NOTIFY_CUSTOMER', template: 'refund_issued' }],
  },
  'CANCELLED_BY_DRIVER::REFUND_ISSUED': {
    to: 'REFUNDED',
    allowedActors: ['ADMIN', 'SYSTEM'],
    sideEffects: [{ type: 'NOTIFY_CUSTOMER', template: 'refund_issued' }],
  },
  'CANCELLED_BY_ADMIN::REFUND_ISSUED': {
    to: 'REFUNDED',
    allowedActors: ['ADMIN', 'SYSTEM'],
    sideEffects: [{ type: 'NOTIFY_CUSTOMER', template: 'refund_issued' }],
  },
  'NO_SHOW::REFUND_ISSUED': {
    to: 'REFUNDED',
    allowedActors: ['ADMIN', 'SYSTEM'],
    sideEffects: [{ type: 'NOTIFY_CUSTOMER', template: 'refund_issued' }],
  },

  // --- Backup driver reassignment after driver cancellation ---
  // When a driver cancels, booking moves to CANCELLED_BY_DRIVER and the backup
  // flow is triggered (side effect above). Ops/system can then reassign a new
  // driver, moving the booking back into the dispatch flow.
  'CANCELLED_BY_DRIVER::ASSIGN_DRIVER': {
    to: 'DRIVER_ASSIGNED',
    allowedActors: ['ADMIN', 'SYSTEM'],
    sideEffects: [
      { type: 'NOTIFY_CUSTOMER', template: 'backup_driver_assigned' },
      { type: 'NOTIFY_DRIVER', template: 'trip_assigned' },
    ],
  },
  'CANCELLED_BY_DRIVER::CANCEL_BY_ADMIN': {
    to: 'CANCELLED_BY_ADMIN',
    allowedActors: ['ADMIN', 'SYSTEM'],
    sideEffects: [{ type: 'NOTIFY_CUSTOMER', template: 'booking_cancelled_admin' }, { type: 'INITIATE_REFUND' }],
  },

  // --- Payment expiry (system) ---
  'PENDING_PAYMENT::EXPIRE': {
    to: 'CANCELLED_BY_ADMIN',
    allowedActors: ['SYSTEM', 'ADMIN'],
    sideEffects: [{ type: 'NOTIFY_CUSTOMER', template: 'booking_expired' }],
  },
};

const TERMINAL_STATUSES: ReadonlySet<BookingStatus> = new Set([
  'COMPLETED',
  'REFUNDED',
]);

export function isTerminalStatus(status: BookingStatus): boolean {
  return TERMINAL_STATUSES.has(status);
}

export function getAllowedActions(from: BookingStatus, actorType?: ActorType): BookingAction[] {
  const actions: BookingAction[] = [];
  for (const [key, def] of Object.entries(TRANSITIONS)) {
    const [state, action] = key.split('::') as [BookingStatus, BookingAction];
    if (state !== from) continue;
    if (actorType && !def.allowedActors.includes(actorType)) continue;
    actions.push(action);
  }
  return actions;
}

export function transition(ctx: TransitionContext): TransitionResult | TransitionError {
  const { bookingId, from, action, actorType, actorId, reason, metadata } = ctx;
  const now = ctx.now ?? new Date().toISOString();

  if (isTerminalStatus(from)) {
    return {
      ok: false,
      code: 'TERMINAL_STATE',
      message: `Booking ${bookingId} is in terminal state ${from} and cannot transition via ${action}`,
      from,
      action,
    };
  }

  const key = `${from}::${action}`;
  const def = TRANSITIONS[key];
  if (!def) {
    return {
      ok: false,
      code: 'INVALID_TRANSITION',
      message: `Cannot apply action ${action} to booking in status ${from}`,
      from,
      action,
    };
  }

  if (!def.allowedActors.includes(actorType)) {
    return {
      ok: false,
      code: 'UNAUTHORIZED_ACTOR',
      message: `Actor type ${actorType} is not allowed to perform ${action} on a booking in status ${from}`,
      from,
      action,
    };
  }

  return {
    ok: true,
    transition: {
      bookingId,
      from,
      to: def.to,
      action,
      actorType,
      actorId,
      reason: reason ?? null,
      metadata: metadata ?? {},
      createdAt: now,
    },
    sideEffects: def.sideEffects ?? [],
  };
}

/**
 * Helper for services: throws on invalid transition.
 */
export function assertTransition(ctx: TransitionContext): TransitionResult {
  const result = transition(ctx);
  if (!result.ok) {
    const err = new Error(result.message);
    (err as any).code = result.code;
    (err as any).statusCode = result.code === 'UNAUTHORIZED_ACTOR' ? 403 : 409;
    throw err;
  }
  return result;
}
