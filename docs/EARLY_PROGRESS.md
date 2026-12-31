> Historical design and progress notes. See [current feature status](../FEATURES.md) for what shipped.

# Implementation record

1. Inspected empty main branch. Defined simulation scope, product requirements, data model, contracts, security, visual strategy and gates before implementation.
   Foundation built with React, esbuild and Node. Handler tests pass in-process. Local TCP listen denied by sandbox. Dependencies extracted from npm cache because registry DNS is blocked.

2. Implemented seven public scenes, motion controls, procedural Three.js map and vehicles, nine-service catalogue, local simulated estimates and provider profile. Build and three automated tests passed including static React rendering. Visual, keyboard, WebGL and mobile runtime verification pending because browser policy rejected file navigation and sandbox denied HTTP listening. Hero uses generated artwork. Live meshes are stylized. No production authentication or operational bookings yet.

Git metadata was read-only. Milestone commits are preserved in FuelSOS.bundle. Phases 3–10 remain planned.

## Subsequent implementation

- Optimized 168 building draws into one instanced mesh and adjusted the mobile camera. The hero is a generated still with environmental motion. Three.js vehicles are stylized.
- Added customer registration and login, salted scrypt, session cookies, garage, staff profiles, pricing, approval and availability. The screens share an account dialog.
- Implemented ranked matching, simulated booking, assignment, tracking, OTP, cancellation, refunds, invoice download and reviews. Demo providers support a single-account rehearsal. Account-backed businesses assign partners manually.
- Added admin verification, suspension, coverage, simulated payment summaries, dispute resolution and recent audit history.
- Ten tests pass in Node including isolated SQLite workflows, HTTP request adapter checks and static React rendering. The production build passes. The registry was unavailable, so pinned packages were extracted from the local cache. A clean online installation remains unverified.
- Local server startup failed with EPERM on 127.0.0.1:4173 for both start and dev. Browser inspection of desktop, mobile, keyboard behavior, frame rates and live requests is pending. The full-stack UI and hosted deployment are unverified. No deployment was attempted.
- Remaining differences include stylized models, simulated preset locations, manual staff dispatch, immediate refunds and polling. Full route navigation, road data, live GPS, production hardening and cross-browser testing are outstanding.

## Marketplace redesign

Replaced cinematic sections with pickup, service search, a nine-service catalogue, sample offers, price breakdown and emergency guidance. Reused the server ranking function for the sample cards. Authenticated quotes remain authoritative. Removed Three.js, the old scenes and highway image. Added a responsive bottom bar and booking sheets.

The existing local server was reachable on 127.0.0.1:4173. Inspected at desktop widths 1280 and 1366, tablet 768 and phone widths 320 and 390. Checked pickup repricing, a sample invoice breakdown, keyboard search, sign-in handoff and emergency dialog. No warnings or errors appeared in the final browser check. All ten Node tests and production build passed. Authenticated workflows were tested through the API with temporary databases. A signed-in browser checkout was not performed.

## V3 interactive marketplace

Added custom automotive artwork, service interactions, linked provider-map and list controls, six-step checkout, price review, confirmation and tracking. No API, database schema or server business logic changes. Inspected desktop, tablet and mobile in the local browser. Adjusted mobile headline wrapping, map label clearance and tablet price alignment. The existing local server accepted a temporary test registration and vehicle but returned an empty result at two pickups. Signed out and removed the isolated test records. Verified all six checkout screens and tracking separately with isolated SQLite response fixtures generated from the current implementation. Rebuilt to remove the test page. Eleven tests and the production build passed.

## Location and Google identity
- Added optional Google Maps selection and geocoding, GPS and manual points, Maps links and precise simulated pickup pricing.
- Added Google Identity Services with server verification and explicit account linking. No Google credentials in this workspace. Live Google testing is pending console sign-in and setup.
- Local build and 14 tests passed. Browser check on port 4174 confirmed a sample coordinate updated the Maps URL and nearest quote from ₹203 to ₹208. Password sign-in stays available without Google.

## OpenStreetMap migration
Replaced Google Maps with lazy-loaded Leaflet and attributed OSM tiles for pickup, provider discovery and simulated tracking. Google OAuth remains configured locally. Verified in browser that tapping and dragging change coordinates, quote and linked provider cards, and that an isolated trip displays its route, moving vehicle, ETA and arrival. The temporary browser fixture is excluded from the rebuilt distribution. GPS permission and Google account login were not exercised.
