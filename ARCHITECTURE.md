# How FuelSOS V6 works

## Two flows behind one homepage

The signed-in booking system is a modular Node application with SQLite. SOS Copilot also offers a short-lived rescue simulation using capability keys. They share service definitions and pricing helpers but have different storage, permissions, timing and completion rules.

~~~mermaid
flowchart TD
  W[Browser] --> UI[React V6]
  A[Expo Android] --> WV[Packaged V6 WebView]
  WV <--> N[Native device bridge]
  UI --> M[Leaflet and OSM tiles]
  UI --> H[HTTP command router]
  WV --> H
  H --> S[Session and role checks]
  S --> B[Jobs and matching]
  B --> D[(SQLite)]
  H --> C[Copilot desk]
  C --> K[(Cases, guests, stock and inbox in memory)]
  C --> R[Rules or optional local tools]
~~~

### Build and component hierarchy

- [lab/preview.js](lab/preview.js) builds earlier snapshots with git archive. For modern versions esbuild compiles [lab/v4/main.jsx](lab/v4/main.jsx). It mounts Extras.Provider and src/App.jsx. Garage and Meter are supplied via context. The App owns panel selection, pickup, preferred service and user state.
- Experience renders the exploration and booking controls. [V5 integration](lab/v5/integrate.js) supplies the city and theme. [V6 hooks](lab/v6/hooks.js) add Brand, Intro, Theme, emergency access, Copilot and booking trust information. These transformations depend on source strings. A changed anchor can break a build, so compile all versions after edits.
- Account delegates to Booking, Orders, Staff and Admin. Pickup and StreetMap handle geography. Copilot uses Case and Passport. A service worker caches selected public shell files, excludes API calls, external tiles and range requests, and tries the network first.
- The intro uses SVG paths, Framer Motion, a dialog and sessionStorage. Reduced motion bypasses it. A module flag prevents repeat mounts and a timeout dismisses it if animation completion is missed.

### Request boundary and identity

The lab routes /api/v6 to lab/v6/server.js and forwards shared paths to app.js. The hosted build stages static files and rewrites API requests to one function. lab/vercel.js substitutes the HTTPS origin check and Secure cookie attribute in the generated core handler. The app uses JSON commands, HTTP statuses and cookies, without Express or an ORM.

1. Registration checks role, email and password. Each password gets a random salt and scrypt digest. Login compares equal-length buffers using timingSafeEqual.
2. signIn generates a random token. Only its SHA-256 digest, owner and expiry are stored. serve sets an HttpOnly SameSite=Strict cookie. An authenticated request joins the token to an enabled user. Login rotates the presented token. Logout removes it.
3. Optional Google login uses a one-use challenge cookie. google.js verifies RS256 with Google public keys, issuer, audience, time, verified email and nonce. google_identities binds the subject. An existing password account must explicitly link while authenticated.
4. The server checks roles, ownership, approval and job state again on writes. Frontend visibility is only a convenience. A local operator can promote an unused customer account with promote.js. There is no admin registration endpoint.

### Account booking sequence

~~~mermaid
sequenceDiagram
  actor C as Customer
  participant UI as React
  participant API as Node
  participant DB as SQLite
  actor P as Provider and partner
  C->>UI: Pick car, service, location and mode
  UI->>API: POST /api/search
  API->>DB: Check owner and aggregate providers
  API-->>UI: Ranked offers within chosen radius
  UI->>API: POST /api/book with key and total
  API->>DB: Begin immediate and recompute quote
  alt Quote changed
    API->>DB: Roll back
    API-->>UI: 409 Search again
  else Valid
    API->>DB: Insert once and commit
    API-->>UI: Scoped jobs
  end
  P->>API: Accept, assign, travel and arrive
  API->>DB: Store expiring six-digit code
  UI->>API: POST /api/state
  API-->>UI: Owner sees code
  P->>API: Submit code
  API->>DB: Complete and audit or count wrong attempt
  C->>UI: Review and download text invoice
~~~

Normal path is requested → accepted → assigned → travelling → arrived → completed. Rejection or customer cancellation records a simulated refund. Negative provider IDs represent fixtures. Instead of staff commands, a customer refresh advances these jobs based on scheduled time and the customer can submit the code. There is no background dispatch daemon. Details and examples are in [the API contract](API_DOCUMENTATION.md).

### Matching and quote calculation

[jobs.js](jobs.js) joins providers to completed and rejected jobs. Mean stars default to 3. Reliability is (1 + completed) / (2 + completed + rejected). [rank](matching.js) filters disabled, unapproved, unavailable and incompatible profiles. It uses supplied roadKm when present, otherwise a local latitude/longitude approximation. The current database query supplies no road distances. Distance is rounded to tenths with a 0.5 km floor. ETA is ceil(2.5 × km) + 5 minutes.

Take the first radius among 2, 5, 10 and 20 km containing three eligible options, otherwise use 20. Rank ascending by the following score, then provider ID.

~~~text
0.35 × ETA/55 + 0.25 × total/(total+500) − 0.15 × rating/5
+ 0.05 × km/20 − 0.20 × reliability
~~~

Total is catalogue base + rounded km × provider rate (round the product) + fuel materials. If no registered option qualifies, demoOffers ranks three synthetic providers. For P profiles, R radii and K offers in the chosen radius, expected comparison-sort work is O(P + RP + K log K), with O(P) temporary space. This excludes the database aggregation and history query.

[compare](lab/v6/logic.js) is a second scoring model for Copilot. It adjusts demo distance for carriageway detours, adds a possible toll and checks vehicle fit and stock. Available offers come first, then lower ETA + 0.012 × total − 0.38 × trust. Trust weights first fixes, punctuality, fairness and inverse repeats at 40%, 25%, 20% and 15%. All metrics are fixtures.

### Location and time

Five areas are defined in src/places.js. A point must be within about 18 km of Model Town and match the nearest area. Leaflet displays the pickup and offer positions. Latitude and longitude are interpolated on a line over 60 seconds for travelling jobs. Account polls every three seconds when visible and idle. Staff still need to mark arrival. The fictional WebGL town is independent of GPS.

### Protected case sequence

~~~mermaid
sequenceDiagram
  participant D as Driver
  participant S as V6 desk
  participant F as Family
  D->>S: create with service and crew
  S-->>D: Owner key, Quote, revision 0
  D->>S: invite with consent and revision
  S-->>D: Guest key
  D-->>F: Share fragment link
  F->>S: read then approve current revision
  S-->>D: read returns En route
  D->>S: read after simulated arrival
  S-->>D: Arrived with new revision
  D->>S: finish
  S-->>D: Completed
~~~

Case polls every two seconds. The server checks revision before mutations and moves a due trip to Arrived on access. A stale mutation must refresh. Guest keys can approve simulated costs. Revocation removes future access. Cases expire after one hour and are cleaned on the next command. There is no SQL job, real transfer or OTP in this flow.

### Android and deployment boundaries

[mobile/App.js](mobile/App.js) wraps Website in safe-area components. [shell.mjs](mobile/shell.mjs) inlines V6 assets, Leaflet and bridge code and suppresses the browser intro. Website gates the native intro once per JS runtime, validates allowed document URLs and parses bounded messages. Profile provides device tools. GPS permission is requested on demand. A receipt summary is stored through SecureStore and a local unlock gates history. Alerts are scheduled locally. React Native Web uses an iframe for preview.

Local account data persists in fuel.sqlite. Hosting creates a new in-memory database per warm instance. Separate instances cannot coordinate sessions, stock or cases. Production would require durable shared data, explicit migrations, bounded rate limiting, asynchronous password work, verified routing and cross-device tests. See [Database](DATABASE.md).
