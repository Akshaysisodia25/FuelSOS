# FuelSOS API reference

Base URLs are http://127.0.0.1:4174 for a local V6 run and https://fuelsos-v6-demo.vercel.app for the temporary demo. Examples are synthetic response excerpts. IDs, amounts, keys and timestamps depend on state. Never use real passwords, location data or payment details in a demonstration.

## Transport

[app.js](app.js) delegates to [api.js → serve](api.js). [lab/preview.js](lab/preview.js) intercepts /api/v6. [lab/vercel.js](lab/vercel.js) stages a rewrite to a handler implemented by [hosted.js](lab/v6/hosted.js) and [hosted-api.js](lab/hosted-api.js). The internal handler is not a second business API.

- All commands use POST with an object body, exact Content-Type application/json, X-FuelSOS simulation and matching Origin. Local core accepts loopback or localhost with the server port. Local V6 also checks Host. Hosting uses the HTTPS host. No query parameters are needed.
- The cookie fuel is HttpOnly, SameSite=Strict and Secure in the staged HTTPS build. Sessions last 86,400 seconds. Browser fetch uses same-origin cookies. Registration, login and Google success set the cookie. Logout expires it. No token is returned in the JSON body.
- Core JSON includes simulation=true. Shared successful actions normally return user and vehicles. Actions routed through operations add jobs and role-specific fields. Authentication actions instead return the simulation flag. Error responses contain error, for example `{"error":"Offer changed. Search again.","simulation":true}`.
- Core input limit is 8,192 decoded characters. Login, register, google and google/nonce share a 15-attempt rolling minute per socket address per process. The cookie and action fields are handled in api.js. No real dispatch or payment endpoint exists.

## Discovery and identity

| Method and route | Authorization and body | Purpose and example success | Failure |
| --- | --- | --- | --- |
| GET /api/health | Public, no body | Local `{"simulation":true}`. Hosted also reports temporary=true | Local POST returns 405 |
| GET /api/google/config | Public | Local `{"clientId":""}` or configured public ID. Hosted returns the temporary simulation flags without an ID | Empty ID means disabled |
| POST /api/google/nonce | Public, {} | Sets fuel_google challenge cookie and returns `{"nonce":"<challenge>"}` | 503 when disabled |
| POST /api/google | Public for sign-in, session for linking. credential string, optional role and link boolean | Verify ID token and establish session, `{"simulation":true}` | 401 bad proof, 403 mismatched linking, 409 existing unlinked email |
| POST /api/register | Public. email, password, role | Create customer, provider or partner and sign in. `{"simulation":true}` | 400 invalid input, 409 duplicate email |
| POST /api/login | Public. email, password | Rotate session, `{"simulation":true}` | 401 invalid credentials or disabled account |
| POST /api/logout | Cookie if present, {} | Delete presented session, `{"simulation":true}` | Standard transport errors |
| POST /api/state | Signed in, {} | Refresh role-scoped state. `{"user":{"id":1,"role":"customer"},"vehicles":[],"jobs":[]}` | 401 missing, expired or revoked cookie |

Email is trimmed, lowercased, checked for basic format and limited to 80 characters. Password length is 12–128. There is no self-registration for admins. Google proof, expiry and nonce checks are in [google.js](google.js). Hosted configuration intentionally omits the web ID. The intended methods above are the public contract. The hosted health and Google config shortcut also responds without inspecting the method.

## Garage, operations and jobs

Fields shown are JSON properties. Integer IDs come from prior responses. Labels are nonblank strings up to 80 characters. A signed-in user needs the role shown. See [api.js](api.js), [operations.js](operations.js), [jobs.js](jobs.js) and [admin.js](admin.js).

| POST path | Role and body | Result excerpt | Specific failure |
| --- | --- | --- | --- |
| /api/vehicle | Customer. name | Add vehicle, `{"vehicles":[{"id":1,"name":"Test car"}]}` | 400 invalid label |
| /api/remove | Customer. id | Remove owned vehicle, `{"vehicles":[]}`. Unowned ID affects zero rows | 403 wrong role |
| /api/profile | Staff. name, available boolean, location index. Provider adds service and integer rate 1–100. Partner adds enabled provider ID business | Update profile, `{"user":{"approved":0},"team":[]}`. Identity, service or business changes reset approval | 400 invalid location, rate or business |
| /api/search | Customer. Trip below | Recompute offers, `{"match":{"radius":5,"offers":[{"id":-1,"total":159}]}}` | 400 invalid trip, vehicle or point |
| /api/book | Customer. Trip plus provider, total, key | Insert once, `{"jobs":[{"id":1,"state":"requested","payment":"simulated paid"}]}` | 409 changed quote, 400 invalid key |
| /api/transition | Participants below. id, next, optional partner or code | Change job, `{"jobs":[{"id":1,"state":"accepted"}]}` | 404 missing, 403 access, 409 sequence, lock or conflict |
| /api/review | Owner. id, integer stars 1–5, text label | One completed-job rating, `{"jobs":[{"stars":5,"review":"Helpful"}]}` | 400 duplicate, wrong state or invalid review |
| /api/dispute | Owner. id, text label | Flag once, `{"jobs":[{"dispute":"Check distance"}]}` | 400 missing or repeated |
| /api/manage | Admin. id of non-admin, operation verify, disable or enable | Approve staff profile or change access, `{"accounts":[{"id":2,"approved":1}],"audit":[{"action":"verify"}]}` | 400 unknown target or missing staff profile |
| /api/resolve | Admin. job id, text label | Record resolution, `{"jobs":[{"resolution":"Reviewed"}]}` | 400 no open dispute |

### Trip and matching

~~~json
{"location":0,"vehicle":1,"mode":"Standard","service":2}
~~~

Location is 0–4 in [places.js](src/places.js). Vehicle is the saved ID, not a name. Service is 0–8 in [catalog.js](src/catalog.js). Optional point is an array such as ["Model Town",30.133,77.287] with label up to 48 characters within 18 km of the pilot center, matching the nearest location. Mode is Urgent, Standard or Scheduled. Scheduled requires a future integer time in epoch milliseconds. Service 8 requires Scheduled. Fuel requires Petrol or Diesel in fuel, unit L or ₹, integer amount 1–20 L or 1–2000 rupees.

For book add the selected offer ID as provider, quoted integer total and a stable key generated with crypto.randomUUID(). The validator accepts 36 lowercase hex or hyphen characters. Reuse the key for retries. The server recomputes total before applying uniqueness. The ₹159 example assumes the local demo fixtures. Match entries include name, km, eta, base, distance, materials, total, score, rating and reliability.

### Allowed transitions

| Actor | Current state | next and additional input |
| --- | --- | --- |
| Approved selected provider | requested | accepted or rejected |
| Same provider | accepted and due | assigned, plus partner ID of an available approved business member without another active job |
| Assigned approved partner | assigned | travelling |
| Assigned approved partner | travelling | arrived |
| Assigned approved partner or owner of synthetic job | arrived | completed with six-digit string code |
| Owner | requested through arrived | cancelled |

Wrong code returns **200** with `{"notice":"Incorrect code"}` so the attempt counter commits. After five misses or ten minutes, completion returns 409. Rejected or cancelled jobs carry simulated refund. Only the customer sees the code. For synthetic jobs /api/state advances travel and arrival. Staff team, administrator accounts and the latest 60 audit entries are added by operations and manage.

## POST /api/v6

[server.js → desk, diagnose and v6](lab/v6/server.js) and [hosted.js](lab/v6/hosted.js). No account cookie is required. Send op and the fields below in one JSON object. Local requests must be shorter than 360,000 decoded characters. Hosted requests allow 8,192 and add simulation=true and temporary=true. Local responses need not include these flags.

~~~json
{"op":"create","location":0,"service":2,"side":0,"vehicle":"Car","part":0,"provider":-1}
~~~

| op | Access and other fields | Outcome excerpt |
| --- | --- | --- |
| diagnose | Public, text 1–1500 nonblank | `{"service":2,"source":"Keyword check"}` on hosted flat tyre. Unknown can return -1 |
| vision | Local only, image base64 JPEG beginning /9j/ shorter than 350000 chars | `{"text":""}` on failed recognition, up to 240 chars otherwise |
| stock | Public | `{"stock":[[0,2,1,0,1,0]]}` excerpt of crew rows |
| restock | Public simulation, row 0–2 and supported nonzero part index | Increment one up to fixture maximum, returns stock |
| sync | Public, unique 36-character key, location, service, landmark string up to 65 chars | `{"ticket":"abcd0123","status":"Received by local simulator"}`. First submission wins |
| create | Public, fields above. side 0–2, part 0–5, vehicle Car, Motorcycle, SUV, Electric or Truck, eligible negative provider ID | `{"key":"<owner>","record":{"state":"Quote","rev":0}}` |

The case key is a bearer capability. Do not log it. Use the latest **record.rev** with every mutation. Read takes only op and key. Case operations return record with an updated revision on successful changes unless otherwise indicated. Only the owner response can include the optional guest key.

| op | Access and additional fields | Result or condition |
| --- | --- | --- |
| read | Either key | `{"record":{"state":"En route","rev":1}}`. A due trip becomes Arrived |
| invite | Owner, consent true | Issue or replace guest, `{"guest":"<guest>","record":{"rev":1}}` |
| revoke | Owner | Invalidate guest and return record |
| message | Either, text 1–200 nonblank | Append Driver or Family message, retaining last 20 |
| approve | Either, Quote | Reserve stock if needed, set payer and En route, 30 seconds |
| late | Owner, En route, once | Add ₹50 credit and 15 seconds |
| cancelProvider | Owner, En route or Arrived | Release reservation and mark refunded. New Quote or Refunded |
| extra | Owner, Arrived, positive integer amount and reason up to 80 nonblank chars | Approval needed. Cumulative approved extras capped at ₹100000 |
| accept / decline | Either, Approval needed | Add or discard pending cost and return to Arrived |
| tow | Owner, Arrived, non-towing | Quote towing separately, record previous cost and credit up to ₹200 |
| finish | Owner, Arrived | Completed, return reusable equipment |
| revisit | Owner, Completed, once | New 30-second En route trip |
| dispute | Either, Completed | Dispute opened |
| leave | Owner | Release reservation, invalidate case and guest, `{"closed":true}` |

The desk holds at most 200 cases and 500 distinct inbox items, expiring after one hour on activity. Bad keys, invalid input, unavailable stock, unknown op and stale revisions return 400 with error. A revision conflict is 400 here, unlike a 409 SQL quote conflict. Hosted oversized input is 413. Bad request headers or origin are 403. Local vision and diagnosis share two concurrent slots. Hosted vision returns 400.

## Boundaries

Unknown core action with valid transport returns 404 on consolidated main. Invalid method or media headers for commands return 403. Unexpected core errors use a generic 400. The local app explicitly rejects POST /api/dispatch with 405. Admin promotion is a CLI operation. Map tiles, receipts, scheduled device alerts and offline draft creation have no dedicated HTTP endpoint here.

[Expo preview](mobile/preview.mjs) proxies a subset to its own in-memory handlers. It supports login, register, logout, state, vehicle, remove, search, book, transition, dispute, review and POST v6 except vision and diagnose. Its V6 body cap is 8,192 bytes. Use the full V6 server for staff workflows and local Copilot tools.
