# GiriCab — Driver Mobile App (Phase 6)

Expo (React Native) + TypeScript, sibling of the driver PWA at `/driver`.
Same `/v1` API, no logic fork.

## Screens (single-file `App.tsx`, tab bar)

- **Return trips** — `GET /driver/return-trips?currentCity=&homeCity=`
  suggestions with one-tap claim
  (`POST /driver/return-trips/:id/claim`).
- **Live trip** — load trip (`GET /trips/:id`), send location ping
  (`POST /trips/:id/ping`), verify customer start/end OTPs
  (`POST /trips/:id/verify-otp`).
- **My documents (KYC)** — six-document checklist
  (`GET /driver/kyc/:driverId`), submit for ops verification
  (`POST /driver/kyc/:driverId/documents`), expiry warnings and the
  can-go-live gate.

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
- Background-location permission review — Play requires a demo video
  justifying always-on location for ride-hailing
- Device QA pass on real hill-network conditions
