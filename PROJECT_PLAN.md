> Historical design and progress notes. See [current feature status](FEATURES.md) for what shipped.

# FuelSOS | Product requirements and architecture

## Scope and acceptance

The Yamunanagar pilot lets a stranded motorist rehearse a request through completion. All inventory, GPS traces, estimates, payments and orders are simulated. Every operational screen and invoice must say so. No gateway, SMS, routing to a real responder or live-mode switch. Serious injury or danger takes priority with instructions to call 112 (https://www.india.gov.in/directory/helpline). The site never calls automatically.

* Public visitors can bypass motion immediately, explore nine services, compare indicative prices and start a simulated partner profile. Render the story and actions even without WebGL.
* Customers register, save multiple two-wheelers, cars, commercial or other vehicles, choose a pickup and request urgent, standard or future assistance in India time. Launch with petrol/diesel by litres or rupees, towing, tyre repair, battery jump/replacement and breakdown. Include lockouts, EV help, post-accident recovery and planned servicing. Display base, distance and material charges before confirmation. Show alternatives and preserve manual choice.
* Verified businesses and independent operators manage offerings, rates, availability, requests, rejection reasons, staffing and earnings. Approved partners see only assigned destinations, simulated navigation, availability, position, earnings and progress controls. Require customer OTP at handover.
* Customers can track ETA and status, cancel, view refund progress and receipts, dispute charges and review completed jobs once. Admins verify businesses and staff, suspend accounts, inspect coverage, monitor jobs and simulated money, resolve disputes and audit interventions.
* Measure successful completions, time to match, cancellation and empty searches. Report simulated aggregates separately from account activity.

## Decisions

Use a modular monolith. React and esbuild support small reusable views and lazy chunks. Native scrolling keeps navigation predictable. Three.js owns only the visible scene. Node HTTP serves static builds and JSON on one origin. Use SQLite for single-process local persistence and transactions. Move to PostgreSQL with PostGIS GiST geography indexes before horizontal scaling. Keep matching and money in pure modules. Use integer paise and UTC timestamps. Server-sent events suit one-way tracking with authenticated POST commands for changes. Persist events with the order so reconnects can replay by ID.

### Relational design (target)

Each table has an ID and creation time unless keyed by its parent.

- users(email unique, password_hash, role, disabled), sessions(token_digest unique, user_id, expires), vehicles(owner_id, class, description)
- providers(owner_id, business, kind, approved, available, latitude, longitude), offerings(provider_id, service, base, per_km, enabled, unique provider/service), partners(user_id unique, provider_id, approved, available)
- quotes(customer_id, vehicle_id, provider_id, service, pickup, mode, scheduled_at, quantity_ml, distance_m, fee, materials, expires)
- bookings(quote_id unique, customer_id, request_key, partner_id, status, version, otp_digest, attempts, expires, unique customer/request_key), events(booking_id, sequence, state, lat, lon, unique booking/sequence)
- payments(booking_id unique, amount, state, refund_time), invoices(booking_id unique, snapshot), reviews(booking_id unique, stars 1..5, comment), disputes(booking_id, reason, resolution), audit(actor_id, action, target_id, time), coverage(city, enabled, radius_limit)

Index bookings by customer/time and provider via quotes. Foreign keys enforce ownership links. Partial unique index on active partner assignment. In one transaction revalidate quote, availability and expected state, reserve partner and append event. Reject stale writes with 409. Replays return original booking. Scheduled jobs become eligible at due time. Requested → accepted → assigned → travelling → arrived → completed. Rejection releases the quote for a new search. Cancellation before completion releases capacity and moves captured funds through refund pending to refunded exactly once.

### Matching

Filter by coverage, approval, vehicle compatibility, open offering and available capacity. Expand 2, 5, 10, 20 km until three matches or configured cap. Use road metres from local route data when present, otherwise label geodesic estimates. Rank normalized ETA (35%), total (25%), reliability (20%), rating (15%) and distance (5%). Break ties by provider ID. Expose distance source and itemized costs. Empty searches offer rescheduling.

### Routes and JSON contracts

Public / with #services and #how. Planned /account, /customer, /provider, /partner, /admin and /jobs/:id. API below uses /api prefix. Errors use {error} with 400 validation, 401 session, 403 role, 404 missing, 409 conflict and 429 throttle.

|Method and path|Input → result|
|---|---|
|GET /health|→ {simulation:true}|
|POST /register, /login|email, password, allowed role on registration → user and session cookie|
|POST /logout|→ revoke session|
|GET, POST /vehicles|owned vehicle fields → list or created record|
|POST /quotes|vehicle, service, pickup, mode, time, quantity and unit → ranked expiring estimates|
|POST /jobs|quote ID and request key → booking|
|GET /jobs, /jobs/:id/events|scoped history or SSE position and state|
|POST /jobs/:id/actions|version, action, optional partner, coordinates or OTP → updated state|
|PUT /profile|business, offerings or availability → owned profile|
|POST /jobs/:id/payment, /review or /dispute under same job|simulated capture, stars and comment or reason → record|
|GET /admin|→ scoped metrics and audit|
|POST /admin/actions|target, action, reason → audited decision|

### Threat model

Hash passwords with salted scrypt, rotate opaque HttpOnly SameSite sessions, require HTTPS and Secure cookies in hosted environments. Enforce origin, payload limits, parameterized queries, per-object permissions and role checks on every command and stream. Provision admins offline. Rate limit login and OTP, expire codes, never log secrets or exact coordinates. Purge traces after completion. Reject client totals and expired quotes. Constrain browser resources to self. Test duplicate writes, unauthorized reads, invalid transitions and suspension.

## Roadmap and release gates

1. Document requirements, contracts and asset provenance. Build and test simulation boundary.
2. Ship seven scenes, responsive catalogue, interactive assistance and provider entry. Check keyboard, mobile, fallback and rendered motion.
3. Add identity, garage and pickup. Test session expiry and isolation.
4. Add business and partner consoles. Verify approval gates and rates.
5. Rank eligible offers. Test distance boundaries, empty coverage and rounding.
6. Dispatch and stream positions. Race two assignments and replay after reconnect.
7. Add simulated capture, cancellation, refunds, OTP, receipts and reviews. Test retries and lockout.
8. Add admin controls, analytics and immutable audit. Test privilege escalation.
9. Run accessibility, security, performance and cross-role browser suites.
10. Prepare HTTPS deployment, migrations, backup restore, smoke tests and rollback runbook.

Run tests and production build at every gate. See PROGRESS.md for actual status.

## Implemented local architecture

The current pilot uses a single React entry and role-specific views in the account dialog. The server handles GET /api/health and JSON POST /api/{action}. Requests require an allowed loopback Origin and X-FuelSOS set to simulation. Register and login set a one-day HttpOnly cookie. Logout revokes the session. State returns the authenticated user and role-scoped vehicles, jobs, staff or admin data.

|Action|Fields|
|---|---|
|register, login|email, password, registration role|
|vehicle, remove|name to add or id to remove|
|profile|name, location index, available, provider service index and rate or partner business ID|
|search, book|vehicle ID, location index, service index, mode, optional time in epoch ms and fuel amount/unit/type. Book adds provider ID, total and UUID key|
|transition|id, next, optional partner or code|
|review, dispute, resolve|id, text, stars on review|
|manage|id and verify, disable or enable operation|

SQLite stores users, sessions, vehicles, jobs and audit. Job details hold the quote snapshot, payment state, timestamps and review. Immediate transactions serialize changes. Booking keys and a partial unique index protect against duplicate bookings and assignments. The local model uses whole rupees and recomputes quotes at confirmation. Three-second state polling supports a one-minute interpolated simulated journey. Demo records advance on customer refresh. Account-backed providers use manual acceptance and partner assignment. Dispatch uses approximate distances between five simulated points. Routing integration, SSE and the normalized schema above remain future targets.

## Marketplace revision

The current design replaces the earlier cinematic direction. Prioritize immediate access to location, service categories, search and price information. The public page uses the same demo pricing logic as the fallback search. Sign-in and vehicle selection precede server-confirmed offers. Provider ratings are omitted from the interface. Movement is limited to interaction feedback, dialog entry and tracking progress. No WebGL is required.

## Interactive marketplace V3

Use compressed original illustrations and short interaction-triggered animations. Respect reduced motion and expose the pickup marker as a keyboard control. Keep the server authoritative for eligibility and prices. Public discovery plots the existing demo locations with schematic streets, linked cards and sorting. The customer wizard keeps the current vehicle, appointment and selection in component state. A fresh search creates the booking key. The final review submits the server offer and retains that key for retries. Tracking interpolates a schematic route over the simulated journey, with server status, ETA and coordinates in the expandable route details.

### Google integration decision
Keep existing SQLite sessions and add a subject-to-user identity table. Use browser Google Identity Services with server verification and no delegated Google API permissions. Preserve numeric areas and store optional validated pickup coordinates in job details. Complete live validation after Google Cloud provisioning.

### Map provider update
Use Leaflet and public OpenStreetMap raster tiles for low-volume interactive demos with visible attribution. Retain GPS, local area search, coordinate input and schematic fallback. No remote geocoder or route engine. Google Identity Services stays separate.
