# Feature status · V6

**Working** means an implemented interaction or rule. **Simulated** means code changes sample state without a real service. **Conditional** means availability depends on credentials, hardware, storage or a local program. **Planned** describes future work. Implementation is different from physical device verification. See [checks](docs/VERIFICATION.md).

## What the driver can request

All nine services are simulations. IDs and base rupees come from [src/catalog.js](src/catalog.js). Descriptions describe the request a user can model, not equipment or services available for purchase.

| ID | Request | Base ₹ | Interaction or constraint |
| --- | --- | ---: | --- |
| 0 | Emergency fuel | 99 | Petrol ₹95/L or diesel ₹88/L. Choose litres or rupees for an account booking |
| 1 | Vehicle towing | 550 | Choose a provider or switch from a failed Copilot inspection |
| 2 | Flat tyre | 150 | Simulate puncture help. Copilot can filter for a motorcycle tube |
| 3 | Battery | 249 | Jump-start or optional compatible battery stock in Rescue |
| 4 | Mechanical breakdown | 350 | Inspection and optional compatible scanner |
| 5 | Lockout | 399 | Model a request for access. Ownership proof is not verified by software |
| 6 | EV assistance | 450 | EV recovery and simulated flatbed availability |
| 7 | Accident recovery | 650 | For danger, contact 112 first. FuelSOS cannot dispatch responders |
| 8 | Servicing | 500 | Future appointment required by the account booking API |

## What works and where

| Area | Status and behavior | Implementation |
| --- | --- | --- |
| Explore and quick booking | Working. Service search, keyboard-accessible buttons, interactive service stops, garage selection, illustrated catalogue and direct booking. The miniature district is fictional | lab/v4/Experience.jsx, src/App.jsx |
| City and branding | Working with fallback. Day/night, fleet movement, lamps, headlights, dark theme, WebP fallback and reduced motion. Logo-only web intro once per tab and Android animation once per runtime | lab/v5, lab/v6/Intro.jsx, mobile/Intro.js |
| Location | Conditional GPS, manual areas, coordinates and movable map pin. Labelled pickup coordinates can persist in job details. OpenStreetMap tiles require a network | src/Pickup.jsx, StreetMap.jsx, places.js |
| Identity | Working local password sessions and role checks. Optional Google ID verification requires setup. Public demo accounts are temporary | api.js, google.js, src/Google.jsx |
| Garage and history | Working. Add or remove vehicles, inspect orders, download text invoice, submit one completed-job review or flag a dispute | src/Account.jsx, Booking.jsx |
| Matching | Working calculation with simulated quotes. Select manually after radius expansion and ranking. Registered profiles take priority. Only an empty result triggers demo offers | matching.js, jobs.js |
| Pricing | Working calculation. Catalogue estimate uses ₹15/km. Ranked offers substitute the provider rate. Standard, Urgent and Scheduled do not introduce surge pricing. Server recomputes before booking | src/catalog.js, jobs.js |
| Fulfillment | Simulated. Provider can accept, reject and assign. Partner advances through travel, arrival and OTP. Demo crew advances on customer requests. No streaming GPS | operations.js, jobs.js |
| Settlement | Simulated paid label on booking, simulated refund on cancellation or rejection. Completed-job staff totals allocate distance to partner and the remainder to provider. No payment SDK | jobs.js, src/Booking.jsx |
| Admin | Working local approval, enable/disable and session revocation, job visibility, payment summary, dispute resolution and recent audit list. No standalone production admin console | admin.js, src/Admin.jsx |
| Android | Implemented WebView, native splash, location, scheduled local alerts, SecureStore history and device authentication. Device permissions and delivery require hardware verification | mobile/Website.js, device.js, Profile.js |

### Four-role walkthrough

Use the local server with separate browser profiles and synthetic accounts. Never promote a real account. The hosted function has no persistent admin bootstrap.

1. Register a dedicated customer with no vehicles or jobs. From the same repository root run `node promote.js operator@example.invalid` using that account's actual test address. Promotion invalidates its session. Sign in again.
2. Register a provider and save a name, area, service, per-km rate and availability. Verify it as admin. Register a partner, choose the provider, set availability and verify the partner.
3. Register a separate customer, add a car, select that service nearby and book. If only a negative-ID provider appears, verify the staff profile, radius, service and availability.
4. Provider accepts and assigns when due. Partner starts travel and marks arrival. Customer retrieves the six-digit simulation code. Partner completes with that code. Review, download the invoice and try dispute resolution. Use a separate request for cancellation.

## SOS Copilot

[Copilot.jsx](lab/v6/Copilot.jsx) and [logic.js](lab/v6/logic.js) add eight tools. These work independently from the standard order history.

- **Diagnose** applies keyword rules across English, Hindi and Hinglish with a safety override. Optional local Ollama classification and Tesseract dashboard text recognition are conditional. Voice input and readout depend on browser support. Audio analysis counts sound peaks. There is no trained fault detector or cloud vision service.
- **Rescue** compares demo crews by travel side, fees, trust, equipment and stock. It uses area centers and a fixed one-litre petrol assumption for fuel. A protected case can reserve a part and simulate a 30-second journey. A stock replenishment action is available to simulate inventory, without staff authentication.
- **Family** lets the driver consent to sharing a case link, revoke it, chat and allow quote or extra-cost decisions. Possession of the guest key grants these rights. No identity verification or actual charge occurs.
- **Journey** compares four predefined routes, support gaps and the first interval beyond the entered range. It does not query highway coverage.
- **Offline** keeps a browser draft and can retry submission for a simulated ticket. The worker caches selected shell assets. Drafts do not send SMS, trigger dispatch or guarantee background delivery.
- **Passport** stores manual service, tyre, battery, insurance and PUC records per browser vehicle key, with sample records, reminders, repeat warnings and a simple two-reading voltage projection. No telemetry connection.
- **Prices** compares whole-rupee line items against illustrative bands. Local evidence preview, saving a photo and demo estimate approval do not establish market prices.
- **Guarantee and case actions** simulate delay credit, cancellation and replacement, approval of extras, towing credit, completion, text receipts, a single revisit and dispute. Consent and revisions constrain writes. No enforceable guarantee exists.

## Planned

Durable distributed account and case storage, verified partner onboarding, live routing, server-managed notifications, robust offline conflict handling, formal accessibility assessment and load testing remain future work. Real fuel transport and payments are outside this academic deployment.
