# Decision log

Recorded 28 December 2026. Owner for D01–D06 is the FuelSOS maintainer. Accepted means reflected in the current implementation. Proposed changes still need evaluation. Preserve earlier records and link any superseding ID.

## D01 · Accepted · Simulation only

Motorists need to rehearse an entire request. Restricting the app to price estimates would omit handover, while connecting real dispatch or payments contradicts the project boundary. Simulate the lifecycle and give emergency guidance priority. The trade-off is that completion cannot demonstrate real response times. Recheck labelling whenever another entry point is added. No deployment setting enables real transactions.

## D02 · Accepted · SQLite for local persistence

Choose a local relational file over a managed server or embedded job documents. [F07 trials](TECH_STACK.md#database-investigation-for-f07) support atomic assignment and rollback. Serialised writes limit concurrency. Reopen before multiple writers need to scale independently or Q01 fails.

## D03 · Accepted · One client-rendered application

Interactive filters, garage and booking forms share state. Keep React with esbuild over vanilla DOM or a server-rendered migration. Public HTML is sparse without JavaScript. Reconsider if acquisition depends on indexable local pages. See the [weighted comparison](TECH_STACK.md#frontend-comparison).

## D04 · Accepted · Poll visible accounts

Manual refresh can miss handover updates. Polling every three seconds uses existing state requests and avoids maintaining a streaming connection. Full reads repeat work and hidden tabs pause. Revisit SSE or WebSockets when Q06 measurements or two-way coordination justify operating them.

## D05 · Accepted · Separate fictional and geographic views

Keep the Three.js town optional. Use Leaflet with OpenStreetMap for coordinates rather than requiring a Google Maps billing configuration. This preserves discovery without a Maps key. External tiles reveal the viewed area and can be unavailable. Keep the schematic fallback and reassess tile hosting before higher traffic. Google sign-in remains independent.

## D06 · Proposed · Durable shared hosting

A Vercel function with in-memory storage can demonstrate the API but loses state across instances. Options include a single server with a persistent volume or managed PostgreSQL with PostGIS. Prefer a managed database if multiple instances must share jobs. Budget, migration effort and restore tests are unresolved. Revisit D02 when a durable hosted release is requested. No migration or live release is authorised by this note.
