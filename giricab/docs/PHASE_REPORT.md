# GiriCab — Phase 0 + Phase 1 Foundation Report

Date: 2026-12-10  
Scope delivered: **Phase 0 (Foundation)** + **Phase 1 MVP foundation / vertical slice** (as a runnable web demo + production-grade domain core).

---

## 1. What was built

### Monorepo / foundation (Phase 0)
- Turborepo + pnpm workspace monorepo structure (`apps/web`, `apps/admin`, `apps/api`, `apps/driver-pwa`, `packages/*`).
- Shared packages:
  - `@giricab/types` — domain types/enums (booking, payment, fare snapshot, roles, etc.).
  - `@giricab/validation` — Zod schemas for search, quote, booking, OTP, admin fare rules.
  - `@giricab/api-client` — typed fetch client with auth/idempotency header support.
  - `@giricab/config` — base tsconfig.
  - `@giricab/ui` — placeholder for shared UI extraction.
- Docker Compose for local Postgres (PostGIS) + Redis.
- Root `.env.example` with all provider keys documented.
- Docs: `README.md`, `docs/ARCHITECTURE.md`, `docs/ASSUMPTIONS.md`, this report.

### Database / schema (Phase 0)
- Prisma schema (`apps/api/prisma/schema.prisma`) covering:
  - Regions, region config, feature flags, service areas (multi-region from day one)
  - Cities, locations, routes, state tax rules
  - Users, roles, permissions, role-permissions, user-region scopes (RBAC)
  - Vendors, drivers, driver documents, vehicles
  - Fare rules (versioned/effective-dated)
  - Bookings, booking stops, booking state history, trips, trip location pings
  - Payments, refunds, wallet, wallet transactions, payouts
  - Reviews, coupons, road alerts, support tickets, notifications, audit log, saved addresses
- Seed script (`apps/api/prisma/seed.ts`) for the Himachal–Chandigarh corridor:
  - Region + config + feature flags
  - 20 cities/hubs
  - 13 routes (both directions for key routes)
  - Fare rules for 5 vehicle categories × 4 booking types
  - Sample vendor, 3 hill-certified drivers, 2 vehicles
  - Coupons, sample road alerts
  - RBAC permissions and default roles

### Core domain logic (tested)
- **Pricing engine** (`apps/api/src/modules/pricing/pricing.engine.ts`)
  - Pure, deterministic, integer-paise math.
  - Handles one-way/round-trip/local/airport transfers, min-km rules, hill multiplier, tolls, state tax, parking, driver allowance, night charge, add-ons (flat/per-day), coupons (flat/percent/cap/min), GST, advance/balance split.
  - Returns immutable itemised `FareSnapshot` with inclusions/exclusions.
- **Booking state machine** (`apps/api/src/modules/bookings/booking-state.machine.ts`)
  - Explicit transition table with actor guards.
  - Covers happy path, cancellations (customer/driver/admin), no-show, reschedule, refund, expiry.
  - Driver-cancel triggers `TRIGGER_BACKUP_DRIVER_FLOW` side effect and allows backup reassignment.
  - Terminal-state protection and structured errors.
- **Tests:** 45 tests passing (18 pricing + 27 state machine) via Vitest.

### API skeleton (NestJS)
- NestJS app bootstrap (`main.ts`, `AppModule`, health endpoints).
- `PricingModule`: `GET /v1/pricing/routes`, `POST /v1/pricing/quote`, `POST /v1/pricing/quote/all` (uses real pricing engine).
- `BookingsModule`: `POST /v1/bookings`, `GET /v1/bookings`, `GET /v1/bookings/:id`, `POST /v1/bookings/:id/confirm-payment`, `POST /v1/bookings/:id/transition` (uses real state machine; in-memory store for skeleton).
- Health: `GET /v1/health`, `GET /v1/health/ready`.

### Customer web app (Next.js) — runnable demo
- Premium landing page with:
  - Hero with instant fare search widget (one-way/round-trip/local/airport)
  - Trust bar
  - Popular routes (live fare preview from pricing logic)
  - "Why GiriCab" differentiators (price lock, hill-certified drivers, backup guarantee, road/weather, real car, one-way pricing)
  - Vehicle fleet showcase
  - Live Road & Weather Board teaser (sample data, Phase 3 feature)
  - How it works
  - Testimonials (marked as demo)
  - FAQ
  - CTA band
- Search/results page: route summary, all vehicle categories with all-inclusive fare breakdown, inclusions/exclusions, select vehicle.
- Booking page: traveller details, pickup/drop details, add-ons, coupon (try `GIRIFIRST`), payment option (advance/full/pay to driver), locked fare summary, terms acceptance, confirm.
- Confirmation page: booking ID, trip summary, next-steps, WhatsApp/call actions.
- My Bookings: local demo booking history + cancel action.
- SEO route pages: `/routes` listing + `/routes/[slug]` programmatic pages for all seeded corridor routes (static generated).
- Policy pages: cancellation/refund, terms, privacy (templates, marked for legal review).
- Responsive, accessible-ish baseline, brand styling, no external image dependencies.

---

## 2. Acceptance criteria check (Phase 1 MVP from spec)

> "A real customer can book and pay for Chandigarh → Shimla, ops assigns a driver, the customer receives driver details, and a GST invoice is generated."

| Criteria | Status | Notes |
|---|---|---|
| Customer can book Chandigarh → Shimla | ✅ Demo flow works end-to-end in web UI (search → select cab → details → confirm) | Real backend persistence not wired to web yet (web uses local demo state; API has booking skeleton) |
| Payment | ⚠️ Partial | Payment options UI (full/advance/pay driver) + Razorpay adapter interface planned; no live Razorpay integration in this demo. Web confirms as demo booking. |
| Ops assigns a driver | ⚠️ Partial | Booking state machine supports assignment; API has transition endpoint; no admin dispatch UI yet. |
| Customer receives driver details | ⚠️ Not wired | Notification adapters and WhatsApp/SMS templates not integrated; confirmation screen explains production behavior. |
| GST invoice generated | ⚠️ Not built | Fare snapshot includes GST line; invoice PDF generation is next. |
| OTP login | ⚠️ Not wired | Validation schemas + API shape planned; MSG91 integration not wired. |
| WhatsApp/SMS/email confirmations | ⚠️ Not wired | Provider adapters not implemented; templates/flow documented. |
| My Bookings + cancellation | ✅ Demo | Local demo bookings with cancel action; state machine supports real cancellation transitions. |
| Basic admin (bookings, manual dispatch, drivers, vehicles, routes, fares) | ⚠️ Not built | Schema + RBAC + API skeleton ready; admin UI is next. |
| SEO route pages | ✅ | Static route pages generated for seeded corridor routes. |
| Legal pages | ✅ | Templates included (must be lawyer-reviewed). |

**Honest summary:** the Phase 0 foundation and the Phase 1 customer-facing web vertical slice are built. The core business logic (pricing + booking state machine) is real and tested. The remaining Phase 1 work is wiring the web to the live API/DB, real OTP+Razorpay+notifications, admin panel, and invoice generation.

---

## 3. How to run

### Web demo (works now)
```bash
cd apps/web
npm install
npm run dev
# open http://localhost:3000
```

### Domain tests (works now)
```bash
cd apps/api
npm install   # or pnpm install from repo root
npx vitest run
```

### Full stack (after DB/Redis are up)
```bash
docker compose up -d
cp .env.example .env
pnpm install
pnpm db:generate
pnpm db:migrate
pnpm db:seed
pnpm dev
```

---

## 4. Known gaps / risks

- Web app is a **demo frontend** using local state and client-side pricing; it is not yet wired to the NestJS API.
- No real OTP auth, Razorpay checkout/webhooks, or WhatsApp/SMS/email sending.
- No admin panel UI (schema/RBAC is ready).
- No driver PWA.
- No live maps/distance API integration (routes use seeded distances).
- No real invoice PDF generation.
- No PostGIS spatial queries yet (schema supports it; migration SQL needed).
- No CI/CD workflow files, Terraform, or production deployment manifests.
- No automated E2E tests (Playwright) yet.
- Pricing/tax rules are **placeholders** and must be confirmed with CA/operator.
- Policy pages are templates, not legal advice.
- The web pricing engine is duplicated from API for demo; production should call API (single source).
- Node package vulnerabilities reported by npm audit in the web app — review/upgrade before production.

---

## 5. Recommended next steps (priority order)

1. **Wire web → API**: replace local demo state with API calls (quote, create booking, confirm payment) using `@giricab/api-client`.
2. **DB migrations + Prisma client**: run `prisma migrate dev` against local PostGIS; wire services to Prisma.
3. **OTP auth**: MSG91 DLT templates, OTP request/verify endpoints, JWT sessions, guest booking verification.
4. **Razorpay integration**: order creation, checkout, webhook signature verification, idempotent payment capture, refund API.
5. **Notifications**: WhatsApp/SMS/email adapters + templates for booking lifecycle.
6. **Admin panel (Phase 1)**: bookings list, manual driver assignment, drivers/vehicles CRUD, routes/fare rules editor.
7. **Invoice generation**: GST invoice PDF from fare snapshot.
8. **Maps**: Google Maps Places autocomplete + Distance Matrix adapter (behind interface).
9. **E2E tests**: Playwright for search→book→confirm; API tests for payment webhooks.
10. **Deploy**: staging on Vercel (web) + AWS ECS/RDS/ElastiCache (API) in ap-south-1.

---

## 6. Assumptions to confirm

See [`docs/ASSUMPTIONS.md`](./ASSUMPTIONS.md) — includes brand, rates, cancellation policy, commission, legal/compliance, and launch inputs that require founder confirmation.
