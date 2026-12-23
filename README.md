# FuelSOS

A local simulation of roadside assistance in Yamunanagar. All providers, pickup coordinates, vehicle movement, prices, dispatches, codes and payment records are illustrative. No external dispatch, SMS, fuel sale or payment gateway is connected.

## Run on macOS

Use Node 24+ with npm. Dependencies are already installed in the current workspace. On a fresh checkout run npm install.

- npm run dev builds the application, serves http://127.0.0.1:4173 and rebuilds after changes in src or public. Refresh after changes and restart for backend edits.
- npm test runs isolated SQLite, pricing, HTTP and React markup tests.
- npm run build creates dist. npm start serves the existing build.
- Open dist/preview.html directly for the service catalogue and local estimates. Accounts and shared jobs require the HTTP server.

## Try the simulation

Choose a service and register a Motorist account with fictional details and a unique password of 12–128 characters. Select service, timing and quantity, then add or select a vehicle, confirm pickup and compare offers. Review the price and confirm the simulated payment. Select View booking to open tracking. When no matching business is available the server supplies three clearly marked Demo businesses. Select one to simulate payment. Keep the Bookings tab open and check Service history. The moving icon follows an illustrative route based on simulated departure time, with status and ETA refreshed during polling. The simulated driver travels for one minute from the requested start time. Enter the displayed OTP to simulate handover, save the text invoice and leave a review. A separate request can be cancelled to test an immediate simulated refund.

## Run all four roles

Use separate browser profiles for simultaneous roles. Register a dedicated motorist account without vehicles or orders. From the project directory run node promote.js followed by that account's email as a single argument. Sign back in for admin access. Anyone with write access to the local database is trusted.

Register a provider, enter a name, choose one service and enable availability. Verify the provider in admin. Register a partner, select the verified business and enable availability. Verify the partner. A motorist can now select that business. Accept the order, assign a partner when due, start the simulated route and mark arrival. Only the customer sees the completion code for the partner to enter. Five incorrect guesses or ten minutes lock the code. Cancel and rebook if locked. The admin can monitor activity, suspend users and resolve customer disputes.

## Local operations

Keep fuel.sqlite private. Stop the server before copying the database for backup or restoring it alongside the matching source revision. The local HTTP app enforces loopback origins. A hosted rollout requires HTTPS session settings, explicit hosted origins, validated migrations and restore tests, persistent throttling and browser QA. No hosted release has been made.

The marketplace uses a compact pickup selector, service search, nine illustrated categories and linked map/list views. The public markers use simulated coordinates on a schematic street map. Select a provider to see a sample estimate. The authenticated comparison uses the current server response. The roadside scene, nine service illustrations and three simulated provider images were generated for FuelSOS with ImageGen and compressed as WebP. Lucide React provides the icons (ISC and MIT). The standalone preview embeds the images and scripts.

See PROJECT_PLAN.md and PROGRESS.md for contracts and verification.

## Google integrations for local development

Run npm run build and FUELSOS_PORT=4174 npm start. Open http://127.0.0.1:4174. The standalone file preview cannot authenticate.

In Google Auth Platform configure a web client with the exact JavaScript origin http://127.0.0.1:4174 and add http://localhost:4174 if used. Configure branding and test users as needed. Enable Maps JavaScript API and Geocoding API for address lookup in a billing-enabled Maps project. Restrict the browser key to these APIs and the local website origins with /* paths. Set quotas before use. Use separate credentials for deployment.

Set GOOGLE_CLIENT_ID and GOOGLE_MAPS_API_KEY in the ignored project .env and reload. Both are browser-visible identifiers. Never add an OAuth secret. GET /api/google/config exposes only these values. POST /api/google/nonce creates a short-lived browser challenge. POST /api/google accepts credential, role and link. Google Identity Services returns an ID token for sign-in only. The server verifies the Google signature, issuer, audience, expiration, verified email and single-use nonce. Existing password users must sign in first and link the matching account. Google subject identifies returning users. Challenges live in one server process.

GPS requires permission. The pickup selector also accepts decimal coordinates within 18 km of Model Town. Maps links send the coordinates to Google when opened. Embedded maps and geocoding use Google when configured. Confirmed points are shared with the simulator for matching and retained in booking details visible to participating roles. Use sample coordinates when testing. Provider discovery and tracking remain schematic simulations. Neither Google routing nor actual dispatch is used.
