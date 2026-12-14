# GiriCab — Himachal–Chandigarh Taxi Booking Platform

> **GiriCab** ("Giri" = hills) is a production-grade, API-first taxi booking platform for intercity and local travel in India, launching on the **Himachal Pradesh ↔ Chandigarh corridor**.

This repository is a Turborepo monorepo containing the customer web app, admin panel, NestJS API, shared packages, and the data model that will power future mobile apps.

---

## Status: Phases 0–3 implemented (web + API + driver PWA); Phase 4/5 partial; Phase 6 Expo scaffolds — see `docs/PHASE_REPORT.md`

This delivery implements the **Phase 0 foundation** and a **Phase 1 MVP vertical slice**:

- Monorepo structure (Turborepo + pnpm workspaces)
- Shared domain types and Zod validation schemas (`packages/types`, `packages/validation`)
- PostgreSQL + PostGIS Prisma schema covering the full data model (multi-region, RBAC, bookings, pricing, dispatch, payments, etc.)
- Corridor seed data (cities, routes, vehicle categories, fare rules, sample drivers/vehicles)
- **Pricing engine** (real business logic) with unit tests
- **Booking state machine** (real business logic) with unit tests
- NestJS API skeleton with modular structure, DTOs, and core endpoints wired
- Next.js customer web app with premium landing page, route search, fare results, booking flow, and SEO route pages
- Docker Compose for local Postgres + Redis
- Environment variable template and setup docs

See [`docs/PHASE_REPORT.md`](docs/PHASE_REPORT.md) for what is done, assumptions, gaps, and next steps.

---

## Monorepo layout

```
giricab/
├── apps/
│   ├── web/            # Customer website (Next.js, App Router) — PRIORITY
│   ├── admin/          # Admin & ops panel (Next.js) — scaffold
│   ├── api/            # NestJS backend (modular monolith, REST /v1)
│   └── driver-pwa/     # Driver web app (Phase 2) — placeholder
├── packages/
│   ├── ui/             # Shared UI primitives (shadcn/Radix-based)
│   ├── types/          # Shared TypeScript domain types & enums
│   ├── validation/     # Shared Zod schemas (used by web, api, mobile)
│   ├── api-client/     # Typed API client (fetch wrapper) for web/mobile
│   └── config/         # Shared tsconfig / eslint / tailwind presets
├── docs/               # Plans, phase reports, architecture notes
├── docker-compose.yml  # Local Postgres (PostGIS) + Redis
├── turbo.json
├── pnpm-workspace.yaml
└── .env.example
```

## Tech stack (per spec)

| Layer | Choice |
|---|---|
| Monorepo | Turborepo + pnpm |
| Web | Next.js (App Router) + React + TypeScript |
| Styling | Tailwind CSS + shadcn/ui patterns + Lucide icons |
| Motion | Framer Motion (Motion) + CSS animations; R3F-ready hero slot |
| State / data | TanStack Query, Zustand, React Hook Form + Zod |
| API | NestJS (TypeScript), REST + OpenAPI, `/v1` |
| DB | PostgreSQL + PostGIS, Prisma |
| Cache / queues | Redis + BullMQ |
| Payments | Razorpay (adapter interface, Cashfree fallback) |
| Auth | Phone OTP + JWT access/refresh, Google sign-in |
| Notifications | MSG91 (SMS/DLT), WhatsApp BSP, Resend/SES, FCM |

---

## Quick start (local)

### Prerequisites
- Node.js >= 20
- pnpm >= 9 (`corepack enable && corepack prepare pnpm@9.15.4 --activate`)
- Docker (for Postgres + Redis)

### 1. Install dependencies
```bash
pnpm install
```

### 2. Start infrastructure
```bash
docker compose up -d
```
This starts:
- PostgreSQL 16 + PostGIS on `localhost:5432` (db: `giricab`, user/pass: `postgres/postgres`)
- Redis 7 on `localhost:6379`

### 3. Configure environment
```bash
cp .env.example .env
# fill in at least DATABASE_URL and REDIS_URL (defaults work with docker compose)
```

### 4. Set up the database
```bash
pnpm db:generate   # generate Prisma client
pnpm db:migrate    # run migrations
pnpm db:seed       # seed corridor data (cities, routes, fares, vehicles)
```

### 5. Run the apps
```bash
pnpm dev          # runs all apps via turbo
# or individually:
pnpm dev:web      # http://localhost:3000
pnpm dev:api      # http://localhost:4000/v1
pnpm dev:admin    # http://localhost:3001
```

### 6. Run tests
```bash
pnpm test
# or just the critical domain tests:
pnpm --filter @giricab/api test
```

---

## Key design decisions

- **API-first:** all business logic (pricing, booking state machine, refunds, dispatch) lives in `apps/api` and `packages/`. The web/mobile clients only render and call APIs.
- **Money in paise:** every monetary value is an integer in paise (₹1 = 100 paise). No floats.
- **Immutable fare snapshot:** the quoted fare breakdown is stored on the booking at confirmation time. The customer is never re-priced.
- **Multi-region from day one:** regions, service areas, state tax rules, and fare rules are data-driven. No city/state/tax is hard-coded.
- **Booking state machine:** explicit transitions with actor + timestamp audit. Invalid transitions are rejected.
- **Provider adapters:** payments/SMS/WhatsApp/maps sit behind interfaces so providers can be swapped.
- **RBAC + region scoping:** `module:action` permissions enforced in the API; admin menu built from permissions.

## Core domain logic (tested)

- `apps/api/src/modules/pricing/pricing.engine.ts` — fare calculation (per-km, min km/day, hills, tolls, state tax, driver allowance, night, add-ons, GST, discount). Returns an itemised, immutable snapshot.
- `apps/api/src/modules/bookings/booking-state.machine.ts` — booking lifecycle transitions with guards.

Run the tests:
```bash
cd apps/api && pnpm test
```

## Environment variables

See [`.env.example`](.env.example) for the full list with descriptions. Never commit real secrets.

## Documentation

- [`docs/PHASE_REPORT.md`](docs/PHASE_REPORT.md) — what was built, assumptions, gaps, next steps
- [`docs/ARCHITECTURE.md`](docs/ARCHITECTURE.md) — architecture overview and module boundaries
- [`docs/ASSUMPTIONS.md`](docs/ASSUMPTIONS.md) — business assumptions that need confirmation

## License

Proprietary. All rights reserved.
