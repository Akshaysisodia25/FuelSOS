# How a booking moves through FuelSOS

The local application runs as a modular monolith. The [version switcher](../UI_VERSIONS.md) selects a frontend. In the lab, requests go to the parent workspace's server modules and SQLite file. Tests run against this checkout's modules and disposable databases. Do not assume an edited Lab server module is serving port 4174.

## F06 round trip

```mermaid
sequenceDiagram
  participant M as Motorist
  participant UI as Booking and Account
  participant H as Node HTTP and API
  participant J as Operations and jobs
  participant D as SQLite
  M->>UI: Choose vehicle, service and pickup
  UI->>H: POST /api/search with session
  H->>J: Validate identity and trip
  J->>D: Read owned vehicle and providers
  D-->>J: Candidates and history
  J-->>UI: Ranked offers via API
  M->>UI: Select offer and confirm
  UI->>H: POST /api/book with key, trip, provider and total
  H->>D: BEGIN IMMEDIATE
  H->>J: Resolve user and recheck quote
  alt Denied or stale
    H->>D: ROLLBACK
    H-->>UI: Error and status
  else Valid
    J->>D: Insert once per owner and request
    J->>D: Read scoped jobs
    H->>D: COMMIT
    H-->>UI: 200 with jobs and simulation flag
    UI-->>M: Confirmation and View booking
  end
```

1. [Booking](../src/Booking.jsx) creates a request UUID at search. [Account](../src/Account.jsx) posts JSON and displays errors. The server derives the owner from the session. A suggested price or hidden UI control grants no authority.
2. [HTTP routing](../app.js) forwards the action. [API](../api.js) checks method, JSON type, simulation header, loopback origin, body size and session. Invalid bodies normally return 400, missing sessions 401 and forbidden actions 403.
3. [Operations](../operations.js) routes the command. [Jobs](../jobs.js) checks the customer, vehicle, pickup, mode and fuel limits. [Matching](../matching.js) filters and ranks again inside the transaction. A changed quote returns 409.
4. On success, the response includes the customer's jobs, not a separate payment receipt from a gateway. The amount and payment label live in the job snapshot. A failed write rolls back. A dropped response after commit cannot roll back the job. Check history before retrying. The uniqueness rule prevents a second insert for the same owner and key, but validation runs before conflict handling. A changed quote can still reject a replay.
5. Visible authenticated accounts poll state every three seconds. Customer reads can advance synthetic jobs after the scheduled time. Manual transitions check expected state and actor, update the job and append an audit row together. A failed audit insert rolls both back. An incorrect OTP deliberately commits an attempt without completing the job.

### Sample request

For a fictional motorist who owns vehicle 1, send the following to `POST /api/search` with a valid same-origin session, `Content-Type: application/json` and `X-FuelSOS: simulation`.

```json
{"vehicle":1,"location":0,"service":1,"mode":"Standard"}
```

For booking, include the same fields plus the selected offer's provider ID, total and a fresh request UUID retained for this attempt. Example arithmetic for towing at 0.5 km with a ₹12/km rate is ₹550 + ₹6 = ₹556. Actual available offers depend on the database.

## Current schema

PK means primary key, U means unique and ? means optional in the workflow. Except for the explicit Google owner reference, the links below describe application rules. The SQL schema permits more nulls than the API. See [schema and transaction code](../api.js).

| Table | Keys and important fields | Relationship and access |
| --- | --- | --- |
| users | id PK, email U, secret?, role, enabled, approved, profile JSON | One account per identity. Provider service and partner business are profile fields. Admin can inspect accounts. |
| google_identities | subject PK, owner U references users.id | Zero or one link per user. Subject identifies repeat sign-ins. |
| sessions | token digest PK, owner, expires | Many per account. Sign-out removes the current token. Suspension revokes sessions. |
| vehicles | id PK, owner, name | Many per customer. A booking snapshots the name so deleting an owned vehicle does not erase history. |
| jobs | id PK, owner, provider, partner?, state, details JSON, code?, attempts, request, U(owner, request) | One customer, one provider and at most one assigned partner. Negative provider IDs denote demo businesses. The partial unique index prevents two active assignments per partner. |
| audit | id PK, actor, action, target, created | Many events per actor. Target is a job for transitions and resolutions, a user for account actions. Admin receives the latest 60 rows. |

**Example.** Job 1 belongs to customer 1, provider 2 and partner 3. An assignment audit row records actor 2, action assigned, target 1 and a millisecond timestamp. The partner is stored in the job. Current audit rows omit the full before/after payload, creation and some automatic changes. They cannot reconstruct every historical detail. Full event replay is future work.

**Privacy and deletion.** Customers see their own jobs, providers their business jobs and partners their assigned jobs. Admins oversee jobs. The code field is returned only to the customer. The database stores the active OTP and pickup in readable form. Restrict access to the file and backups. Disable accounts to preserve references. No automatic job purge or account erasure policy is implemented. Decide retention before hosting real user data.

## External boundaries

The miniature town is fictional. Leaflet requests OpenStreetMap tiles for the viewed area. Tile failure can fall back to a schematic. GPS requires browser permission and sample locations remain available. Google identity is optional. Password login remains available when unconfigured. Payment, refunds, routes, fuel and driver movement stay simulated. [Hosted demo](../lab/hosted-api.js) uses instance-local memory and cannot guarantee session or job continuity.

### V6 signature and startup

The outlines in lab/v6/brand.json are traced from the supplied reveal at 3 seconds. Both platforms use a 600 × 150 view box. The original clip remains source material only. The V6 integration hook leaves V1–V5 alone. Framer Motion with LazyMotion coordinates SVG transforms and a 350 ms fade over the mounted homepage. Session storage gates the first display per tab with an in-memory fallback when storage is unavailable. Reduced motion skips the overlay. The logo-only intro supports Escape and automatic dismissal. Emergency guidance remains available on the homepage.

Expo uses react-native-svg for the same paths, expo-system-ui for Android appearance and React Native Animated for native opacity and transforms. Keep both native packages aligned with the Expo SDK when upgrading. This removes the decoder and clip from new builds and avoids storing separate bitmap wordmarks. New native libraries require a fresh Android build.
