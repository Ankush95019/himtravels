# GiriCab — Phase Report (updated 2026-12-15)

Brand: **GiriCab** (assumed per repo; confirm trademark/domain — see ASSUMPTIONS.md).
All money integer paise. API-first: business logic in `apps/api`, shared types/Zod in `packages/`.

## Phase-by-phase status

| Phase | Status | Evidence |
|---|---|---|
| **0 Foundation** | ✅ Done | Turborepo/pnpm monorepo, Prisma+PostGIS schema (916 lines, multi-region/RBAC/pricing/dispatch), Supabase Postgres migrated + seeded, CI-ready scripts, `.env.example`, Docker Compose |
| **1 MVP booking** | ✅ Done (demo rails) | Search→quote(all categories)→booking→OTP login→payment order/confirm (mock Razorpay adapter, real keys drop-in)→confirmation→invoice; admin bookings/drivers/routes/fare-rules; SEO route pages (22); legal pages (templates) |
| **2 Ops & live trips** | ✅ Done | Driver PWA (`/driver`) with OTP login, trips, checklist, earnings, SOS, rest rule; live trip (`/trip`, pings/SOS/share/OTPs), auto-dispatch scoring + backup flow (`/admin/dispatch`), verified-only reviews, wallet, coupons, masked-call links, refunds calculator (tested) |
| **3 Differentiators & immersive UX** | ✅ Done (web) | Empty-Leg Deals, Live Road & Weather Board + Plan Your Stops + Rohtang permit help, Seat Sharing, Care Ride (PGIMER), Comfort/Snow/Wheelchair add-ons, cab-vs-bus-vs-self-drive Compare, Offline Trip Pass + PWA (manifest/SW), EN/HI/PA header i18n, dark mode, fleet showroom (accessible equivalent of 3D), R3F hero slot already present |
| **4 Growth** | 🟡 Partial | Coupons/referrals codes, support ticketing, B2B/corporate = RBAC roles + data model ready; CMS blog, WhatsApp bot, AI planner need provider accounts/content (see Gaps) |
| **5 Scale** | 🟡 Partial | Multi-region model + feature flags + city-launch data in DB; demand pricing caps in engine; warehouse/load-test/security audit are ops tasks post-launch |
| **6 Mobile apps** | 🟡 Scaffold | `apps/mobile` + `apps/driver-mobile` Expo apps wired to the same `/v1` API; store release needs EAS/store/FCM credentials (cannot be completed from a sandbox) |

## What was verified this session (2026-12-15, Phase 4 continuation)
- API unit tests: **76 passed** (pricing 18 + booking state machine 27 + platform engine 14 + growth engine 12: WhatsApp EN/HI/PA parsing incl. single-city Hindi defaulting to Chandigarh origin, trip-planner bounds/Spiti advice, deterministic flight delay + 60-min free-wait + payments signature suite 5: valid/tampered payment & webhook HMAC, empty inputs).
- API build (`nest build`) clean; web build (`next build`) clean — **68 pages** incl. new `/guides`, `/guides/[slug]`, `/whatsapp`, `/plan`, `/airport-transfers`, `/business`.
- Live smoke (in-memory API): `GET /v1/cms/guides` + slug + 404; WhatsApp EN (`Chandigarh to Shimla tomorrow sedan` → sedan estimate ₹2,102/115 km), Hindi single-city (`मुझे मनाली जाना है` → Chandigarh→Manali ₹5,013/310 km), help intent; planner Manali 3d/4 travellers + Spiti 6d; flight `6E-2134` ON_TIME with `freeWaitUntil` = start +60 min; demand logged (`dem_…`); Razorpay webhook for unknown order acks gracefully (no retry loop), signature-verified in prod mode.
- Supabase: +5 drivers (Devinder Singh, Anita Chauhan, Jai Chand Thakur, Kuldeep Rana, Sanjay Bhardwaj) each with User + vehicle → **Driver=8, Vehicle=7**. Vendor `85b36cec-…`. See `docs/supabase-seed-phase23.sql`.
- Production API (`himtravels.onrender.com`) redeployed from `main` (PR #2/#3) and **DB-connected**: Render `DATABASE_URL` = Supabase session pooler → `/v1/health/ready` reports `db: up` (24 cities/18 routes/8 drivers/20 fare rules verified). Render auto-deploys on merge to `main` (blueprint `render.yaml`).
- Admin Growth Ops (PR #4): `/admin/demand` (unserved-route requests + hottest-route stats) and `/admin/guides` (CMS publish/edit, ADMIN-gated + audited) — E2E verified (gating 401s, publish → public GET, `CMS_GUIDE_UPSERT` audit).
- SEO slice: `sitemap.xml` (**49 URLs** = 18 static + 22 route pages + 9 guides) + `robots.txt` (disallows admin/driver/trip/book); **4 new guides** — Kasol, Jibhi–Tirthan, Bir-Billing, Dalhousie (API seed + web fallback in sync). Web build **76 pages**; API tests still **76/76**.
- Paid providers intentionally parked (founder decision 2026-12-15): MSG91 OTP + Razorpay live keys are env-only additions when commercial launch begins; adapters ready.

## What was verified previously (2026-12-14)
- API unit tests: **59 passed** (pricing 18 + booking state machine 27 + platform engine 14: cancellation tiers, dispatch scoring, empty-leg/seat pricing, trip OTPs, review eligibility, compare).
- API build (`nest build`) clean; web build (`next build`) clean — **58 routes** incl. 22 SEO route pages.
- Live smoke (in-memory API, same code path as DB mode): quote-all → create booking (GC… ) → create-payment (mock Razorpay order) → confirm-payment → **CONFIRMED** → admin OTP (dev 123456) → assign-driver → **DRIVER_ASSIGNED** → GST invoice (INV-…) → audit log entry; trip START/END OTP verify, ping, SOS; review accepted only when COMPLETED (blocked otherwise); road-alert publish (admin); dispatch suggestions; payouts; coupon validate; seat booking; cancellation preview (driver-cancel = full + ₹200 wallet).
- Web preview: all new pages HTTP 200; `/v1/*` proxy to API works same-origin.
- Supabase (project `tambuiokohfiemaoefxl`, ap-northeast-1): schema migrated earlier; this session seeded **Jibhi, Kaza, Narkanda, Chail** cities (24 total), **5 new routes** (18 total incl. Spiti/intra-HP), coupons **STUDENT10/FESTIVE15/CARE200**, Jalori/Rohtang alerts. See `docs/supabase-seed-phase23.sql`.

## Run it
```bash
# Terminal 1 — API (in-memory demo mode; set DATABASE_URL for Supabase Postgres persistence)
cd apps/api && npm install --legacy-peer-deps && npm run build && NODE_ENV=development node dist/apps/api/src/main.js   # :4000/v1
# Terminal 2 — Web
cd apps/web && npm install --legacy-peer-deps && API_PROXY_TARGET=http://localhost:4000 npm run dev                      # :3000
# Tests
cd apps/api && npx vitest run
```
Demo logins: customer OTP any phone (dev code **123456** outside production); admin = phone in `ADMIN_PHONES` (default +919800000000) → `/admin/login`.

## Honest gaps — need founder/provider inputs (not code)
1. **Real provider keys**: Razorpay (live mode), MSG91 DLT sender/templates, WhatsApp BSP, Google/Mappls maps, Resend/SMTP, FCM, S3/R2. Adapters exist; without keys the app runs mock/dev rails exactly as designed (`docs/ASSUMPTIONS.md`, `.env.example`).
2. **Legal/compliance**: company/GST, aggregator licence, vehicle permits/insurance/PUC per car, driver police verification, DPDP officer — templates shipped, lawyer/CA review required.
3. **Real supply**: drivers/vehicles/KYC documents, support phone number (placeholder +91 98000 00000), hotel/B2B partnerships.
4. **Rates**: per-km/min-km/tolls/HP-tax/commission figures are documented placeholders — confirm in Admin → Fare rules before charging money.
5. **CMS/blog, WhatsApp bot, AI trip planner, flight tracking** (Phase 3/4): data model + endpoints designed; need content + provider accounts + flight-data API key.
6. **3D assets**: hero R3F scene + vehicle showroom specs exist; production glTF/KTX2 models need a designer pass (poster/spec fallbacks ship today).
7. **Mobile store release**: Expo scaffolds ready; EAS + store accounts + FCM/APNs needed.
8. **Supabase connection for API in prod**: set `DATABASE_URL` (pooler URL with `?pgbouncer=true`) on the API host (Render per existing Vercel `API_PROXY_TARGET=https://himtravels.onrender.com`), run `prisma migrate deploy` + seed — schema already live in Supabase.

## Recommended next steps
1. Confirm brand/rates/commission/support number (ASSUMPTIONS.md checklist) → update Admin fare rules.
2. Add Razorpay live + MSG91 DLT keys on Render API; point Vercel `API_PROXY_TARGET` at it (already set).
3. Onboard first 10 drivers/vehicles with documents; verify Hill-Certified badges.
4. Lawyer-review policy pages; register GST/aggregator as applicable.
5. Ship driver PWA to drivers; launch Chandigarh ↔ Shimla/Manali/Dharamshala; watch search logs for next-city demand (Phase 5 playbook in spec §16).
