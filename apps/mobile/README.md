# GiriCab — Customer Mobile App (Phase 6)

Expo (React Native) + TypeScript. No logic fork: every screen calls the
same `/v1` API as the website, with integer-paise money throughout.

## Screens (single-file `App.tsx`, tab bar)

- **Book** — live routes from `GET /pricing/routes`, fares for every
  category from `POST /pricing/quote/all`, booking via `POST /bookings`
  (public endpoint; cash-to-driver or the website payment flow).
- **My trips** — bookings created in-app, plus lookup by booking ID
  (`GET /bookings/:id`, live trip via `GET /trips/:id`).
- **Deals** — empty-leg return deals from `GET /empty-legs`.
- **Refer & earn** — personal `GC…` code (`POST /referrals/code`),
  reward stats (`GET /referrals/:phone`), join-with-code
  (`POST /referrals/apply`).

## Run

```bash
npm install            # or pnpm install from the repo root
EXPO_PUBLIC_API_URL=https://himtravels.onrender.com/v1 npx expo start
```

`npm run typecheck` runs `tsc --noEmit`. Metro bundling is verified
(`npx expo export --platform ios`); `metro.config.js` is monorepo-aware.

## Still needed to ship to stores

- EAS project + Play Console / App Store accounts, signing keys
- FCM/APNs push credentials
- OTP login goes live with MSG91 (parked paid provider; dev OTP is
  console-only outside production, same as web)
- Device QA pass: maps, push, background behaviour
