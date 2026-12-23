# FuelSOS

A local simulation of roadside assistance in Yamunanagar. All providers, pickup coordinates, vehicle movement, prices, dispatches, codes and payment records are illustrative. No external dispatch, SMS, fuel sale or payment gateway is connected.

## Run on macOS

Use Node 24+ with npm. Dependencies are already installed in the current workspace. On a fresh checkout run npm install.

- npm run dev builds the application, serves http://127.0.0.1:4173 and rebuilds after changes in src or public. Refresh after changes and restart for backend edits.
- npm test runs isolated SQLite, pricing, HTTP and React markup tests.
- npm run build creates dist. npm start serves the existing build.
- Open dist/preview.html directly for the service catalogue and local estimates. Accounts and shared jobs require the HTTP server.

## Try the simulation

Choose a service and register a Motorist account with fictional details and a unique password of 12–128 characters. Add a vehicle and compare offers. When no matching business is available the server supplies three clearly marked Demo businesses. Select one to simulate payment. Keep My account open and check Service history. The simulated driver travels for one minute from the requested start time. Enter the displayed OTP to simulate handover, save the text invoice and leave a review. A separate request can be cancelled to test an immediate simulated refund.

## Run all four roles

Use separate browser profiles for simultaneous roles. Register a dedicated motorist account without vehicles or orders. From the project directory run node promote.js followed by that account's email as a single argument. Sign back in for admin access. Anyone with write access to the local database is trusted.

Register a provider, enter a name, choose one service and enable availability. Verify the provider in admin. Register a partner, select the verified business and enable availability. Verify the partner. A motorist can now select that business. Accept the order, assign a partner when due, start the simulated route and mark arrival. Only the customer sees the completion code for the partner to enter. Five incorrect guesses or ten minutes lock the code. Cancel and rebook if locked. The admin can monitor activity, suspend users and resolve customer disputes.

## Local operations

Keep fuel.sqlite private. Stop the server before copying the database for backup or restoring it alongside the matching source revision. The local HTTP app enforces loopback origins. A hosted rollout requires HTTPS session settings, explicit hosted origins, validated migrations and restore tests, persistent throttling and browser QA. No hosted release has been made.

The marketplace uses a compact pickup selector, service search, nine categories and sample provider estimates. The authenticated comparison uses the current server response. The truck illustration and three simulated provider images were generated for FuelSOS with ImageGen and compressed as WebP. Lucide React provides the icons (ISC and MIT). The standalone preview embeds the images and scripts.

See PROJECT_PLAN.md and PROGRESS.md for contracts and verification.
