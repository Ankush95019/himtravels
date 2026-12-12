# Assumptions & Inputs to Confirm

The master spec (Section 15) lists inputs that must be filled before starting. Since this build was started from the spec alone, the following defaults were assumed. **Every item marked ⚠️ must be confirmed by the business before launch.**

## Brand & identity

| Item | Assumed value | Confirm? |
|---|---|---|
| Brand name | **GiriCab** | ⚠️ Confirm trademark/domain availability |
| Domain | `giricab.in` (placeholder) | ⚠️ Register |
| Tagline | "Hill rides, done right." | ⚠️ |
| Tone of voice | Warm, trustworthy, local, professional. Not slangy. | ⚠️ |
| Primary color | Deep mountain green `#1F5C45` | ⚠️ |
| Accent color | Saffron/amber `#E8A44A` (Himachal warmth) | ⚠️ |
| Logo | Wordmark placeholder (text "GiriCab") | ⚠️ Needs real logo |
| Support phone/WhatsApp | Placeholder `+91-98000-00000` | ⚠️ Real number |

## Launch scope

| Item | Assumed value | Confirm? |
|---|---|---|
| Launch corridor | Himachal Pradesh ↔ Chandigarh Tricity | ✅ per spec |
| Priority routes (Phase 1) | CHD↔Shimla, CHD↔Manali, CHD↔Dharamshala, CHD Airport transfers, CHD↔Kasauli | ⚠️ Confirm order |
| Service radius per hub | 25 km default (configurable in DB) | ⚠️ |
| Launch cities seeded | Chandigarh, Mohali, Panchkula, Zirakpur, Shimla, Kufri, Solan, Kasauli, Manali, Kullu, Kasol, Mandi, Bilaspur, Dharamshala, McLeodganj, Palampur, Dalhousie, Hamirpur, Una | ✅ matches spec |

## Pricing (PLACEHOLDER — admin-editable, must be confirmed)

All money in integer paise. Rates below are **illustrative placeholders** so the pricing engine and UI can be demonstrated.

| Category | Per-km (₹) | Min km/day | Driver allowance/night (₹) | Base fare (₹) |
|---|---:|---:|---:|---:|
| Hatchback | 12 | 250 | 300 | 0 |
| Sedan | 14 | 250 | 300 | 0 |
| SUV Ertiga | 17 | 250 | 350 | 0 |
| Innova Crysta | 20 | 250 | 400 | 0 |
| Tempo Traveller 12 | 28 | 300 | 500 | 0 |

Additional assumptions:
- **Hill terrain multiplier:** 1.0 default (flat/plains), 1.10 for hill routes (configurable per route). ⚠️
- **Night charge:** ₹250 flat when pickup or driving falls between 22:00–05:00 IST. ⚠️
- **GST:** 5% on (fare subtotal) where applicable for passenger transport (confirm with CA; SAC/RCM rules vary). ⚠️
- **Tolls/parking/state tax:** itemised per route in DB; seeded with approximate placeholders. ⚠️ Must verify actual amounts.
- **HP entry/state tax:** seeded as a per-trip placeholder per vehicle category. ⚠️ Confirm actual HP entry tax for outside-state commercial vehicles.
- **Airport parking:** ₹150 placeholder for airport pickups. ⚠️
- **Included km:** one-way = actual distance (min 130 km billing); round trip = min 250 km/day * days. ⚠️
- **Extra km rate:** same as per-km rate.
- **Waiting charge:** ₹100/hr after 45 min free (airport: 60 min after actual landing). ⚠️
- **Platform fee:** ₹0 at launch (can be added). ⚠️

## Cancellation & refund policy (PLACEHOLDER)

| Window before pickup | Customer refund |
|---|---|
| > 24 hours | 100% free cancellation |
| 12–24 hours | 75% refund (25% fee) |
| 4–12 hours | 50% refund |
| < 4 hours / no-show | No refund |

- Driver cancellation: full refund + automatic reassignment + ₹200 wallet credit if no replacement within 30 min. ⚠️
- Weather/official road closure: free reschedule or full refund. ⚠️
- Refunds processed to original payment method within 5–7 business days (Razorpay standard). ⚠️

## Commission & payouts

| Item | Assumed value | Confirm? |
|---|---|---|
| Platform commission | 12% of fare subtotal (excl. tolls/taxes pass-through) | ⚠️ |
| Payout cycle | Weekly (every Tuesday for previous Mon–Sun) | ⚠️ |
| Payout method | RazorpayX / bank transfer | ⚠️ |
| TDS handling | Not modeled in Phase 1; required before scale | ⚠️ |

## Operations

| Item | Assumed value | Confirm? |
|---|---|---|
| Drivers available at launch | 10 (seeded as sample data) | ⚠️ Real onboarding needed |
| Vehicles available at launch | 10 (seeded) | ⚠️ |
| 24x7 support | Assumed yes; number placeholder | ⚠️ |
| Dispatch mode Phase 1 | Manual (ops assigns driver) | ✅ per spec |
| Auto-dispatch | Phase 2 | ✅ per spec |

## Technical assumptions

- **Currency:** INR, stored as integer paise everywhere.
- **Timezone:** IST (`Asia/Kolkata`) for all business logic and display.
- **Distances:** stored in meters; displayed in km.
- **Duration:** stored in seconds; displayed in hours/min.
- **OTP:** 6-digit, 5-min TTL, max 5 attempts, 60s resend cooldown. DLT-registered templates required in production.
- **Payment:** Razorpay primary. Full/partial advance/cash-to-driver supported as modes; Phase 1 implements Razorpay order + webhook confirmation + cash-to-driver.
- **Maps:** Google Maps Platform adapter interface; can swap to Ola Maps/Mappls. Dev works with mock distance matrix.
- **Guest checkout:** allowed with OTP-verified phone number (no forced account).
- **Language:** English default; Hindi/Punjabi Phase 3. The data model and UI structure support i18n.
- **3D hero:** Phase 1 ships a premium CSS/SVG animated hero with a R3F-ready slot and static poster fallback. Full R3F 3D scene is Phase 3 per spec (needs design assets / glTF models).
- **Document storage:** S3-compatible; local dev uses filesystem/mock.
- **Email/SMS/WhatsApp:** behind notification adapters; dev mode logs to console.

## Compliance (must confirm with lawyer/CA before launch)

- Company/GST registration.
- Motor Vehicle Aggregator Guidelines (MoRTH) and HP/Chandigarh state rules.
- Commercial permits (tourist/AITP/yellow plate), commercial insurance per vehicle.
- Driver police verification, Aadhaar via DigiLocker.
- DPDP Act 2023 consent and data-rights flows.
- Consumer Protection (E-Commerce) Rules, grievance officer.
- Terms of Service, Privacy Policy, Cancellation/Refund Policy.
- DLT registration for SMS templates.

## Open questions for the founder

1. What is the final brand name, domain, and do you have a logo?
2. What are your actual per-km rates and minimum km per category?
3. What is your driver commission and payout cycle?
4. How many drivers/vehicles are committed for launch day?
5. Which 3-5 routes go live first?
6. Do you have Razorpay/MSG91/Google Maps accounts, or should we start in sandbox/mock mode?
7. What is the cancellation policy you want to publish?
8. Do you have the legal registrations in progress (company, GST, aggregator)?
9. Target launch date and team size?
10. Should we prioritize Chandigarh→Shimla as the single "golden path" for Phase 1 demo?
