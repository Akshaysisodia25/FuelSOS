# FuelSOS

A local simulation of roadside assistance in Yamunanagar. Service offers, vehicle movement, prices, dispatches, codes and payment records are simulated. Users may supply actual coordinates, so use sample locations. No external dispatch, SMS, fuel sale or payment gateway is connected.

## The problem

A motorist in Yamunanagar ran out of fuel and used another bike to fetch it. That is the project owner's account of one incident. We do not know how often it happens or whether another vehicle is usually available. When motorists arrange help through separate calls, they may have to repeat a pickup location and still lack a confirmed price or a named helper. That second observation is a hypothesis to test.

FuelSOS lets a motorist rehearse finding help, checking the total and following one request to handover. In a first study, ask five motorists to recount their last breakdown, then try a simulated booking. Record how many can identify the provider, total and current status without help. The proposed threshold is four of five.

## Start here

This checkout holds the experimental V4 interface. The default preview remains stable V3. With the existing parent FuelSOS workspace and its built server assets in place, run `npm run lab` here and open [V4](http://127.0.0.1:4174/?ui=v4). Restart the lab after changes. It serves the parent backend and database. A separate local run with `npm run dev` uses this checkout's own database. See [UI versions and recovery](UI_VERSIONS.md).

| Question | Read |
| --- | --- |
| What should a motorist or operator be able to do? | [Acceptance criteria](docs/REQUIREMENTS.md) |
| Where does the booking go? | [Request flow and data model](docs/ARCHITECTURE.md) |
| Why these tools? | [Evidence and trade-offs](docs/TECH_STACK.md) |
| How do I implement and test a change? | [Engineering practices](docs/BEST_PRACTICES.md) |
| What belongs in the first release? | [Scope and demo](docs/ROADMAP.md) |
| Which decisions are settled? | [Decision log](docs/DECISIONS.md) |
| What passed and what is still open? | [Current progress](docs/PROGRESS.md) |
| How can an assistant resume safely? | [Project brief](AI_CONTEXT.md) and [working rules](AGENTS.md) |

[Original plan](PROJECT_PLAN.md) and [earlier progress](PROGRESS.md) preserve history. The plan's PostGIS schema and event stream are future designs. The current implementation uses local SQLite and polling.

## Run on macOS

Use Node 24+ with npm. Dependencies are already installed in the current workspace. On a fresh checkout run npm install.

- npm run dev builds the application, serves http://127.0.0.1:4173 and rebuilds after changes in src or public. Refresh after changes and restart for backend edits.
- npm test runs isolated SQLite, pricing, HTTP and React markup tests.
- npm run build creates dist. npm start serves the existing build.
- Open dist/preview.html directly for the service catalogue and local estimates. Accounts and shared jobs require the HTTP server.

## Try the simulation

Choose a service and register a Motorist account with fictional details and a unique password of 12–128 characters. Select service, timing and quantity, then add or select a vehicle, confirm pickup and compare offers. Review the price and confirm the simulated payment. Select View booking to open tracking. When no matching business is available the server supplies three clearly marked Demo businesses. Select one to simulate payment. Keep the Bookings tab open and check Service history. The moving icon follows an illustrative route based on simulated departure time, with status and ETA refreshed during polling. The simulated driver travels for one minute from the requested start time. Enter the displayed OTP to simulate handover, save the text invoice and leave a review. A separate request can be cancelled to test an immediate simulated refund.

## Run all four roles

Use separate browser profiles for simultaneous roles. Register a dedicated motorist account without vehicles or orders. From the directory containing the active database run node promote.js followed by that account's email as a single argument. Sign back in for admin access. Anyone with write access to the local database is trusted.

Register a provider, enter a name, choose one service and enable availability. Verify the provider in admin. Register a partner, select the verified business and enable availability. Verify the partner. A motorist can now select that business. Accept the order, assign a partner when due, start the simulated route and mark arrival. Only the customer sees the completion code for the partner to enter. Five incorrect guesses or ten minutes lock the code. Cancel and rebook if locked. The admin can monitor activity, suspend users and resolve customer disputes.

## Local operations

Keep fuel.sqlite private. Stop the server before copying the database for backup or restoring it alongside the matching source revision. The local HTTP app enforces loopback origins. A hosted rollout requires HTTPS session settings, explicit hosted origins, validated migrations and restore tests, persistent throttling and browser QA. No hosted release has been made.

The marketplace uses a compact pickup selector, service search, nine illustrated categories and linked map/list views. The public markers use simulated coordinates on OpenStreetMap with a schematic fallback. Select a provider to see a sample estimate. The authenticated comparison uses the current server response. The roadside scene, nine service illustrations and three simulated provider images were generated for FuelSOS with ImageGen and compressed as WebP. Lucide React provides the icons (ISC and MIT). The standalone preview embeds the images and scripts.

See PROJECT_PLAN.md and PROGRESS.md for contracts and verification.

## Google sign-in for local development

Run npm run build and FUELSOS_PORT=4174 npm start. Open http://127.0.0.1:4174. The standalone file preview cannot authenticate.

In Google Auth Platform configure a web client with the exact JavaScript origin http://127.0.0.1:4174 and add http://localhost:4174 if used. Configure branding and test users as needed.

Set GOOGLE_CLIENT_ID in the ignored local .env and reload. This public browser ID is the only value returned by GET /api/google/config. Never add an OAuth secret. POST /api/google/nonce creates a short-lived browser challenge. POST /api/google accepts credential, role and link. Google Identity Services returns an ID token for sign-in only. The server verifies the Google signature, issuer, audience, expiration, verified email and single-use nonce. Existing password users must sign in first and link the matching account. Google subject identifies returning users. Challenges live in one server process.

## Maps and location

Leaflet 1.9.4 (BSD-2-Clause, license copied to dist/leaflet-license.txt) loads locally on demand. Street imagery is © OpenStreetMap contributors, https://www.openstreetmap.org/copyright. Public raster tiles are for light interactive use under https://operations.osmfoundation.org/policies/tiles/. Do not prefetch or bulk download. Move to hosted or self-managed tiles for production and update app.js CSP. No Maps key or billing is needed.

GPS requires permission. Use the pin, one of five local areas, or decimal coordinates within 18 km of Model Town. Search is local, without street-address geocoding. Tile requests reveal the viewed area to the tile host. Confirmed coordinates are retained in simulated booking details. Use sample locations for demos. Tracking connects the origin and pickup with a straight line and uses simulated updates. No road routing, real dispatch or payments. The offline preview uses schematic maps.

### Local V6 preview

Run `FUELSOS_PORT=4196 npm run lab` and open http://127.0.0.1:4196/?ui=v6. Choose SOS Copilot → Diagnose → Tik tik, start nahi ho rahi → Check symptoms. Compare providers and try a protected simulation. My garage also opens the vehicle passport.

Optional local tools are Ollama with llama3.2:3b for symptom classification and Tesseract with English data for dashboard text. Manual input and rule-based suggestions remain available. Speech recognition depends on browser support and may use online services. Use fictional data only. Protected cases live in memory for up to an hour. Test family invitations in another tab on this machine. Passport records and queued drafts use browser storage. All service actions are simulations.
