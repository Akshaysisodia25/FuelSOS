> Historical design and progress notes. See [current feature status](../FEATURES.md) for what shipped.

# Technology choices and evidence

## Responsibility map

| Responsibility | Input → output | Choice, trade-off and replacement boundary |
| --- | --- | --- |
| Public experience | Search, pickup and service → illustrated options | React state and esbuild. Static HTML would reduce initial JavaScript but require manual synchronisation of map, list and modal. |
| Private screens | Session and role → garage, bookings or staff dashboard | Client rendering shares controls. SSR becomes valuable if public city pages need indexing. A native client needs a device-only requirement such as reliable background location. |
| Scene and geography | Interaction → camera or geographic markers | Three.js and local GLBs for the town, Leaflet for geography. Use the static fallback on constrained devices. No dependence on the scene for booking. |
| Transport | Same-origin JSON → status and result | Node HTTP handles a small command API. Express would add middleware conventions. Django could provide administration but would require porting the existing JavaScript rules. |
| Business logic | Trip and eligible providers → ranked quotes | Pure JavaScript scoring plus server revalidation. Straight-line distance is approximate. Pass roadKm only from a trusted routing source. |
| Storage | Validated commands → committed records | node:sqlite with prepared SQL exposes locks and partial indexes directly. An ORM could organise migrations at the cost of another schema and testing its transaction behaviour. Preserve the API contract when replacing storage. |
| Identity | Credentials or verified Google identity → opaque session | Password hashing and stored session digests plus optional jose verification. State is revocable but requires a lookup. Roles and ownership are separate checks. |
| Updates | Foreground account → latest job state | Three-second polling. Simpler recovery than an event stream, at the cost of repeated full reads. |
| Operations | Git revision and local assets → builds and previews | Node tests, esbuild and the lab launcher. Static assets ship locally. No user upload service. Use test diagnostics and anonymous errors until deployment needs central monitoring. |

A quote waits on HTTP and storage. Filtering and scoring consume CPU. Synchronous SQLite and password hashing can block other requests. Measure them separately before adding workers. For a failed request, inspect the action, HTTP status and response message, then trace the command in [architecture](ARCHITECTURE.md). Never log cookies, credentials or pickup coordinates.

## Frontend comparison

Both options can keep authorisation on the server and provide immediate assistance without WebGL. These are engineering estimates from 1 (weak) to 5 (strong), not benchmark results. [Existing builds](../lab/preview.js) support the reuse score. The migration and SEO benefits are assumptions.

| Criterion | Pilot weight | Public discovery weight | React and esbuild | Next.js |
| --- | ---: | ---: | ---: | ---: |
| Interactive booking | 40% | 25% | 5 | 5 |
| Reuse of the current build | 30% | 15% | 5 | 2 |
| Local operating simplicity | 20% | 10% | 5 | 3 |
| Public HTML before JavaScript | 10% | 50% | 1 | 5 |
| Weighted total out of 5 | 100% | 100% | 4.60 → 3.00 | 3.70 → 4.35 |

Multiply each score by its fractional weight and sum. If indexable public pages become the primary goal the recommendation reverses. Before migrating, compare the same service page as prebuilt HTML and SSR for initial content, bundle cost and maintenance. Current public discovery is interactive and the private history has little search value.

**Screen states for F05.** Empty offers prompt a pickup or service change. While waiting, disable repeat submission. A successful response displays alternatives and the recommended price. On failure, show the server error and keep the current step. After an ambiguous payment response, consult history. Draft persistence across closing the modal is not promised.

## Database investigation for F07

Three frequent questions are which jobs the customer owns, whether a partner is busy and which providers qualify. The local implementation uses equivalents of these parameterised queries. The last query narrows the candidates before further scoring.

```sql
SELECT id, state FROM jobs WHERE owner = ? ORDER BY id DESC;
SELECT id FROM jobs WHERE partner = ? AND state IN ('assigned','travelling','arrived');
SELECT id, profile FROM users WHERE role = 'provider' AND enabled = 1 AND approved = 1;
```

- **SQLite.** [Immediate transactions](https://sqlite.org/lang_transaction.html) reserve the writer before checking state. A [partial unique index](https://sqlite.org/partialindex.html) protects active partners. Easy local setup, but competing writes serialize. The current API also begins an immediate transaction for reads.
- **PostgreSQL.** [Row locks](https://www.postgresql.org/docs/current/explicit-locking.html#LOCKING-ROWS) could protect the job during a state check. Lock the relevant partner consistently or retain active-partner uniqueness across different jobs. This adds a server, credentials, migrations and restore operations. It is the candidate for shared durable hosting.
- **Document alternative.** Embedding bounded status history simplifies one job read. Enforcing one active job across documents and joining staff membership still needs explicit coordination. No demonstrated benefit for this pilot.

**Repeatable trial.** Run `node --test foundation.test.js`. Two worker threads with separate SQLite connections use the same provider session to assign two eligible partners to one accepted test job. Run together and with 10 ms delays in either direction. Reject the design if both win, neither wins, the saved partner differs from the winner, or the audit count differs from one. A second trial aborts the audit insert to check rollback.

**Observed on 28 December 2026.** All three trials had one success, one 409 conflict and one correct assignment event. The first run selected partner IDs 4, 4 and 3 respectively. Winner order is not a requirement. The injected failure preserved the accepted job. This tests the command layer, not concurrent HTTP clients. PostgreSQL remains untested. Repeat under a realistic workload before shared deployment. Profile history reads and test an owner/id index before adding one.

## When to add more tools

| Candidate | Simpler current option | Evidence that warrants a trial |
| --- | --- | --- |
| Redis | Measure SQL and indexes | Repeated reads miss Q01 and bounded staleness is acceptable. |
| WebSockets or SSE | Poll visible accounts | Q06 fails or a measured use case needs two-way updates. |
| Kafka | Transactional database history | Multiple independent consumers need replay after outages. |
| Elasticsearch | Local service aliases and filters | Measured search failures on a substantially larger catalogue. |
| Docker | Document Node and install steps | Repeated environment drift blocks clean setup. |
| Microservices | Separate modules in one process | A workload needs independent scaling or deployment. |
| Redux | Local state and context | Reproducible cross-screen state conflicts survive simpler fixes. |
| GraphQL | Focused JSON commands | Multiple clients consistently overfetch materially different data. |
| AI classifier or vector search | Nine explicit categories and deterministic ranking | A labelled, consented evaluation shows fewer misroutes without unacceptable privacy or latency costs. |
