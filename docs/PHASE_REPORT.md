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
| **6 Mobile apps** | 🟡 Functional screens | `apps/mobile` (Book/My trips/Deals/Refer) + `apps/driver-mobile` (Return trips/Live trip/KYC) Expo apps on the same `/v1` API; both typecheck (`tsc --noEmit` clean) and Metro-bundle (`expo export` ios OK). Store release still needs EAS/store/FCM credentials + device QA (cannot be completed from a sandbox) |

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

## Post-launch product slices (2026-12-15, stacked on PR #5 — merge pending)

1. **SEO content** — sitemap.xml (49 URLs), robots.txt, guides expanded to 9 (added Kasol, Jibhi-Tirthan, Bir-Billing, Dalhousie).
2. **Driver return trips** — `GET /v1/driver/return-trips` + one-tap claim (`DRIVER_RETURN_CLAIM` audit) with HOME/TOWARD_HOME/ON_THE_WAY matching; Driver PWA section with current-city/home selectors.
3. **Admin analytics** — `GET /v1/admin/analytics/overview` (ADMIN-only): bookings by status, earned vs pipeline gross, flat 12% commission, cancellation rate, top unserved routes, supply/support/payout totals. Page at `/admin/analytics`.
4. **Route landing upgrades** — destination-guide cross-links, reverse-route links, matching empty-leg deal banner, WhatsApp fare CTA, FAQPage + BreadcrumbList JSON-LD on all 22 route pages.
5. **Driver KYC onboarding** — six-document checklist (driving licence, RC book, permit, insurance, PUC, police verification): driver submits from the PWA, ops verifies/rejects in `/admin/driver-kyc` (audited), expiry warnings at 30 days, and a can-go-live gate (all verified + none expired).
6. **Audit persistence** — AuditService now dual-writes to the `AuditLog` table when `DATABASE_URL` is configured (fire-and-forget; in-memory log kept as fallback). Resolves the last code TODO in the repo.
7. **Referral programme (Phase 4)** — personal `GC…` codes per phone; friend applies before first trip; on trip COMPLETED both sides get ₹250 wallet credit exactly once (hooked into the booking transition chokepoint). Public code/apply/stats endpoints + `/refer` page (share, join, rewards) + `/admin/referrals` view.
8. **City-launch readiness (Phase 5)** — candidates tracked in `/admin/city-launches` with a six-signal checklist (demand ≥10 searches, live route, published guide auto-computed from platform data; fare rules, driver onboarding, support staffing toggled by ops). A city cannot go LIVE until 100% green; transitions audited.
9. **Feature flags (Phase 5)** — master switch + audience (ALL/ADMINS/DRIVERS/CUSTOMERS) + percentage rollout with stable FNV-1a bucketing per phone. Public `GET /v1/flags` evaluation map; admin CRUD at `/v1/admin/flags` (audited). Wired consumers: website header hides nav entries for off flags (fail-open on fetch error), and the `referrals` flag pauses code applies/rewards instantly (kill switch). Seeds: empty_leg_deals, seat_sharing, care_ride, referrals, whatsapp_booking on; trip_planner_ai at 0% until an Anthropic key lands.
10. **Mobile apps — functional screens (Phase 6)** — Customer app: route picker + live categoryQuote fares, public booking create, trip lookup/live-trip, empty-leg deals, referral code/apply/stats tabs. Driver app: return-trip suggestions + claim, trip load/ping/start+end OTP verify, KYC checklist + submit. Added babel/metro/tsconfig scaffolding (monorepo-aware Metro), `typecheck` scripts, fixed app name. Verified: deps install (834 pkgs), `tsc --noEmit` clean in both, `expo export --platform ios` bundles both, and every endpoint the apps call smoke-tested live. Remaining: EAS/store/FCM credentials, background-location review, device QA.
