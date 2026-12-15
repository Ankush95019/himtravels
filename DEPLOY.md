# GiriCab – Deploy / Go-Live Runbook (Phase 1)

## Current status (2026-12-14) — Phases 2-3 shipped; see docs/PHASE_REPORT.md
- **Web (Next.js)**: `apps/web` builds cleanly. Vercel project `giricab-web` (`prj_H5R0isHRGWb67RqTOa7zaZdyUxAb`, team `team_CfOK4czuV4pczaZ3MsRiJPUI`) is linked to GitHub `Ankush95019/himtravels` (branch `main`, root `apps/web`, `sourceFilesOutsideRootDirectory=true`). **No deployments yet.**
- **API (NestJS)**: `apps/api` runs (`/v1`). Dual-mode: uses Postgres via Prisma when `DATABASE_URL` is set; falls back to in-memory (no persistence) when not.
- **Blockers to production**: no `DATABASE_URL` wired, no real MSG91/Razorpay keys, no deployed API URL set as `API_PROXY_TARGET` on Vercel, workspace not pushed to the linked GitHub repo.

## 1) Database (required for persistence)
Provision Postgres (PostGIS optional) and set:
```bash
export DATABASE_URL="postgresql://USER:PASSWORD@HOST:5432/giricab?schema=public"
```
Then from `apps/api`:
```bash
npx prisma generate
npx prisma migrate deploy          # applies prisma/migrations/0001_init
npm run db:seed                   # or: npx tsx prisma/seed.ts
```
Verify: `GET /v1/health/ready` should report `db: "up"`.

## 2) API (deploy separately from web) — Render via Docker
Run the API as a long-lived Node process/container (not on Vercel serverless).

**Production (Render):** service `himtravels` → https://himtravels.onrender.com/v1
- Definition: repo-root `render.yaml` (Blueprint) + `apps/api/Dockerfile` (build context = repo root, so `packages/*` file: deps resolve).
- Auto-deploys on push/merge to `main`. Manual redeploy: Dashboard → `himtravels` → **Manual Deploy → Deploy latest commit**.
- First time / drift-fix: Dashboard → New → **Blueprint** → this repo (adopts/creates the `himtravels` service), then paste secret env values.
- Container CMD runs `prisma migrate deploy` only when `DATABASE_URL` is set, then `node dist/apps/api/src/main.js` on `$PORT`.
- Verify after deploy: `GET /v1/health` + `GET /v1/cms/guides` (Phase 4 routes) return 200.

**Local equivalent:**
```bash
cd apps/api
npm install --legacy-peer-deps
npx prisma generate
npm run build
node dist/apps/api/src/main.js    # listens on PORT (default 4000), serves /v1
```
Required env (minimum): `DATABASE_URL`, `JWT_ACCESS_SECRET` (>=32 chars), `NODE_ENV=production`.
Recommended: `RAZORPAY_KEY_ID/SECRET/WEBHOOK_SECRET`, `MSG91_AUTH_KEY`, `MSG91_OTP_TEMPLATE_ID`, `MSG91_TEMPLATE_ID`, `ADMIN_PHONES`, `CORS_ORIGIN` (your web origin).

## 3) Web (Vercel)
1. Push this workspace to `Ankush95019/himtravels` (main). The Vercel project is already linked with root `apps/web`.
2. In Vercel project env vars set:
   - `API_PROXY_TARGET` = `https://<your-api-host>` (no trailing slash) — Next.js rewrites `/v1/*` to this.
   - `NEXT_PUBLIC_API_BASE_URL` = `/v1` (default)
   - `NEXT_PUBLIC_RAZORPAY_KEY_ID` = your Razorpay key (optional; mock fallback exists)
3. Deploy (push triggers build, or redeploy from dashboard).

## 4) Smoke (Phase 1 acceptance)
- Customer: search Chandigarh → Shimla, get quote, book, pay (Razorpay) → booking CONFIRMED, invoice generated.
- Ops: login `/admin/login` (admin phone + OTP) → see booking → Assign driver → status DRIVER_ASSIGNED, customer sees driver details, audit entry recorded.
- Verify: `/v1/health/ready` = db up; admin actions audited (`GET /v1/admin/audit`).

## Notes
- Money is integer paise everywhere; fare snapshots are immutable.
- Dev OTP master code `123456` works only when `NODE_ENV != production`.
- In-memory mode is for demo/dev only (no persistence, resets on restart).
