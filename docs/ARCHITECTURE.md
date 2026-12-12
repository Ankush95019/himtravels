# GiriCab Architecture

## Principles

1. **API-first.** Every business rule lives in the API / shared domain packages. Web, admin, driver PWA, and future mobile apps are clients.
2. **Modular monolith.** NestJS modules with clear boundaries, one deployable. Extract to services only when scale demands.
3. **Multi-region by default.** Regions, service areas, taxes, fares, and feature flags are data. No hard-coded city names in logic.
4. **Money is integer paise.** `₹499.00` = `49900` paise. No floating point.
5. **Immutable snapshots.** Fare quotes and booking confirmations store the full breakdown as a snapshot.
6. **Audit everything sensitive.** State transitions, refunds, payouts, role changes, fare changes, impersonation.
7. **Adapters for external providers.** Payment/SMS/WhatsApp/Maps/Email/Storage behind interfaces.

## System context

```
[Customer Web]  [Admin Web]  [Driver PWA]  [Mobile Apps (Phase 6)]
       \            |            /                 /
        \           |           /                 /
         +----------+----------+-----------------+
                    |
              [NestJS API /v1]
                    |
     +--------------+--------------+----------------+
     |              |              |                |
 [PostgreSQL]    [Redis]        [S3/R2]      [Providers]
 [ + PostGIS]  [cache/queue]   [assets]   Razorpay, MSG91,
 [  RDS]       [BullMQ]                   WhatsApp, Maps,
                                          FCM, SES/Resend
```

## Backend modules (NestJS)

| Module | Responsibility |
|---|---|
| `auth` | Phone OTP, JWT access/refresh, Google sign-in, session management |
| `users` | Customer profiles, saved addresses/travellers, preferences |
| `drivers` | Driver onboarding, KYC docs, verification, availability, hill-certified |
| `vehicles` | Vehicle records, categories, documents, photos, maintenance/expiry |
| `vendors` | Fleet owners, commission config, linked drivers/vehicles |
| `locations` | Regions, cities, service areas (PostGIS), routes, stops, POIs |
| `pricing` | Fare rules, quote calculation, fare snapshots, add-ons, coupons |
| `bookings` | Booking CRUD, state machine, guest checkout, itinerary/stops |
| `dispatch` | Manual assignment (P1), auto-assignment (P2), accept/decline |
| `trips` | Trip lifecycle, OTP start/end, location pings, tracking |
| `payments` | Razorpay orders, webhooks, refunds, wallet, payouts, invoices |
| `notifications` | SMS/WhatsApp/email/push templates and dispatch, event-driven |
| `reviews` | Ratings/reviews (completed trips only), moderation |
| `coupons` | Coupons, referral codes, wallet transactions |
| `road-alerts` | Weather/closure alerts, road status board, proactive notifications |
| `support` | Tickets, callbacks, lost-and-found |
| `reports` | KPIs, exports, demand logs (unserved route searches) |
| `audit` | Immutable audit log for sensitive actions |
| `admin` | RBAC, roles, permissions, staff accounts, region scoping |

## Booking state machine

```
draft
  -> pending_payment
    -> confirmed
      -> driver_assigned
        -> driver_en_route
          -> driver_arrived
            -> in_trip
              -> completed

Branches (from allowed states):
  pending_payment/confirmed/driver_assigned/driver_en_route/driver_arrived -> cancelled_by_customer
  driver_assigned/driver_en_route/driver_arrived -> cancelled_by_driver (triggers backup-driver flow)
  any non-terminal -> cancelled_by_admin
  driver_arrived -> no_show
  confirmed/driver_assigned -> rescheduled (creates/resets to confirmed with new schedule)
  cancelled_* / no_show -> refunded (payment-state tracked separately)
```

Every transition records: `from`, `to`, `actor_type` (customer/driver/admin/system), `actor_id`, `reason`, `metadata`, `created_at`.

## Pricing engine

Inputs: route (or custom distance), vehicle category, trip type (one-way/round-trip/local/multi-city), pickup datetime, return datetime, passenger/luggage counts, add-ons, coupon.

Output: immutable **FareSnapshot** with line items:
- `base_fare`
- `distance_charge` (billable_km * per_km_paise)
- `min_km_adjustment` (if actual < minimum)
- `hill_charge` (terrain multiplier delta)
- `toll_charge`
- `state_tax` (HP entry / permit)
- `driver_allowance` (night/days)
- `night_charge`
- `airport_fee`
- `add_ons_total`
- `discount` (coupon/wallet)
- `subtotal`
- `gst`
- `total`
- `advance_amount` / `balance_amount`

Rules:
- Billable km = max(actual_km, min_km_per_day * trip_days) for round trips; max(actual_km, min_one_way_km) for one-way.
- All component rates come from DB fare rules / route rules / state tax rules active at quote time.
- Snapshot stores rule IDs and values used, so future rule changes don't affect existing bookings.

## API conventions

- Base: `/v1`
- Auth: `Authorization: Bearer <access_token>`; refresh via `/v1/auth/refresh`
- Idempotency: `Idempotency-Key` header required on booking creation and payment actions.
- Errors: `{ error: { code, message, details?, request_id } }`
- Pagination: cursor-based `{ data, next_cursor, has_more }` for lists.
- Money: integer paise in API. UI formats.
- Timestamps: ISO 8601 UTC in API; UI renders IST.
- OpenAPI: generated from NestJS decorators, served at `/v1/docs`.

## Security

- OTP rate limits (per phone, per IP), attempt lockout.
- JWT short-lived access + rotating refresh tokens.
- RBAC guards on every admin endpoint; region scope guard.
- Zod validation on input (shared schemas).
- Helmet, CORS allowlist, body size limits.
- Webhook signature verification (Razorpay).
- Idempotency keys for payments/bookings.
- Audit log for sensitive actions.
- PII masking in support views by default.

## Environments

| Env | Purpose |
|---|---|
| local | Docker compose Postgres+Redis, mock providers |
| dev | Shared dev, sandbox payments/SMS |
| staging | Production-like, real integrations in test mode |
| prod | AWS ap-south-1, RDS, ElastiCache, CloudFront |

## Observability

- Structured JSON logs with `request_id`, `user_id`, `booking_id`.
- Sentry for errors (web + api).
- PostHog for product analytics and feature flags.
- Health endpoints: `/v1/health` (liveness), `/v1/health/ready` (DB+Redis).

## Folder conventions

- Domain logic in `*.service.ts` / `*.engine.ts` / `*.machine.ts` — pure where possible, tested.
- Controllers thin: validate, authorize, call service, return DTO.
- DB access via Prisma repositories/services.
- Shared types in `packages/types`, shared validation in `packages/validation`.
