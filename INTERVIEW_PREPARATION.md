# FuelSOS technical interview preparation

Start with the flat tyre demo. Open [matching.js](matching.js), [jobs.js](jobs.js) and [api.js](api.js) before the interview. For a follow-up, explain the input, the rule, the stored result and one failure case. Use only contribution statements you can personally support.

## 30-second introduction

FuelSOS is my academic roadside assistance project for Yamunanagar. A driver can select a problem, compare providers and follow a simulated booking. React powers the website, Node and SQLite handle accounts and job rules, and Expo packages the experience for Android. One example I can explain is how the server checks a quote again before booking. Fuel, dispatch, tracking and payments are all simulations.

## One-minute introduction

Imagine a driver with a flat tyre who has no mechanic’s number and no idea what a fair quote looks like. FuelSOS lets that driver choose a pickup, compare nearby options and see how the price was calculated. It supports nine service categories. There are two ways to try it. The account workflow connects customers, providers, partners and an administrator through a shared SQLite database. The shorter SOS Copilot demonstration uses temporary cases and can involve a family member in a simulated approval. On Android, the same React interface runs in a WebView with native location, alerts and protected history. The most useful technical distinction is between what the user sees and what the server enforces. The interface suggests a provider, but the server checks vehicle ownership, recalculates the price and enforces job transitions. Nobody is dispatched and no money changes hands.

## Three-minute technical explanation

I’ll walk through one request. The starting point is a motorist who needs a tyre repair in Model Town. The homepage offers a miniature city and a direct booking mode. The city is a visual way to discover services. The Leaflet map is the geographical view. The user can select a sample area, move a pin or permit location access. For a repeatable demonstration I use a sample area.

For an account booking, the driver signs in and chooses a saved car. React keeps the trip in the booking form. When the pickup is confirmed, the form generates a retry key and asks the server for offers. The Node HTTP layer checks the request, reads the session cookie and finds the enabled account. The server looks up the vehicle using both vehicle ID and owner. This matters because somebody could edit the request outside the interface.

The provider query combines profiles with previous completed and rejected jobs. The matching function filters ineligible profiles, estimates distance and arrival time and scores the options. It tries progressively wider radii until it has enough candidates. If no registered provider qualifies, the demo uses clearly labelled examples. For a flat tyre at the location of North Garage, the base is 150 rupees. The minimum distance is half a kilometre at 18 rupees per kilometre, so the quote is 159 rupees.

When the driver confirms, the server recalculates that quote. If it changed, the user needs a new search. A unique customer and request pair prevents two rows for the same retry. There is also a separate rule for staff. One partner cannot hold two active assignments. The application checks first, and a partial unique index protects the rule at the database level.

A registered provider accepts and assigns the job. The partner updates travel and arrival. A synthetic provider advances based on elapsed time when the customer refreshes. The moving marker is an interpolation between two points. At arrival a six-digit code is generated. Five incorrect guesses or ten minutes will block completion. After completion the customer can review the service and download a text invoice. No money moves.

V6 also has a separate temporary rescue flow for trying features like family approval or delay credit. It uses random case keys and revision checks. I would show the difference by opening the same case twice and explaining how stale updates are rejected. Android packages the web interface with native integrations. The biggest remaining limitation is persistence on Vercel. One warm instance can forget state when replaced. Before any real pilot I would address durable storage, safe retries across devices, privacy and actual device testing.

## Questions and answers

### Scope and technical choices

**1. What is the smallest useful demonstration?**

Choose a flat tyre in Copilot Rescue, compare the crew prices, approve one quote and observe arrival. This demonstrates a complete simulated case without setting up four users.

**2. What problem does the price breakdown solve?**

It shows how much comes from the service, travel and materials. A driver can compare two totals and see why the farther garage might cost more.

**3. Who are the four roles?**

The customer requests help. The provider operates the business. A partner performs the job. The administrator verifies staff and handles disputes. See operations.js and admin.js.

**4. What distinguishes V6 from V5?**

V5 supplies the city, fleet and lighting. V6 adds Copilot tools, protected cases, family access, passport records and branding hooks. See lab/v6/hooks.js.

**5. Is this a live logistics business?**

No. There is no supplier network, dispatch integration or money transfer. Real code validates requests and stores simulated state.

**6. Why limit the geography?**

Five areas make examples reproducible and allow a small-distance approximation. They cannot establish actual service coverage.

**7. Why use React?**

Account changes affect forms, orders and navigation. React renders those views from current state instead of requiring each handler to update several DOM nodes.

**8. Why Node HTTP rather than Express?**

The router has a small set of paths and a shared command handler. The trade-off is writing body parsing, response headers and error handling directly in app.js and api.js.

**9. Why SQLite?**

A file and transactions are sufficient for local demonstrations and disposable tests. A local file cannot by itself synchronize separate serverless instances.

**10. Why does the browser use both Three.js and Leaflet?**

Three.js renders a fictional place to explore. Leaflet handles actual map coordinates. Mixing the two would mislead the driver about provider locations.

### JavaScript and React

**11. Where does the modern page start?**

lab/v4/main.jsx calls createRoot, wraps App in Extras.Provider and supplies Experience. esbuild plugins select the V5 and V6 behavior.

**12. What is a prop here?**

Experience is passed into App as a component. The shared App can render a different discovery view without duplicating login or booking logic.

**13. What is React context doing?**

Extras supplies Garage and Meter to descendants. A shared form can consume the version-specific components without threading them through every intermediate prop.

**14. Where is state local to a component?**

Booking in src/Booking.jsx tracks step and trip choices. App in src/App.jsx controls higher-level navigation and the active panel.

**15. Why use a functional state update?**

Booking merges new fields into the previous trip. Computing from the latest previous value avoids dropping another field changed in the same batch.

**16. What is the difference between useRef and useState in Case?**

The visible record uses state. The highest revision seen lives in a ref so a late network reply can be compared immediately without scheduling a separate render.

**17. How does Case avoid going backwards?**

Case.receive ignores data whose revision is less than version.current. Otherwise it updates the stored revision and displayed record.

**18. Why clean up polling?**

An unmounted account panel should stop making requests. Account clears its interval and marks old work cancelled so a late result cannot overwrite the next view.

**19. Does fetch throw on HTTP 409?**

It resolves to a Response. src/Account.jsx request parses the JSON, checks response.ok and throws a readable error when the status indicates failure.

**20. Why use async functions for requests?**

An awaited fetch lets other JavaScript run while the network responds. Synchronous SQLite or scrypt work still occupies the server thread.

**21. What is a closure in this project?**

desk in lab/v6/server.js creates Maps and returns a function that keeps access to them after desk returns. A new desk produces independent state.

**22. How does nullish coalescing affect pickup?**

src/places.js pickupPlace uses trip.point when present and otherwise falls back to the indexed area. Only null or undefined trigger that fallback.

**23. Why check Number.isInteger on a service ID?**

It rejects fractions and string IDs. A second check that the catalogue entry exists prevents out-of-range indices.

**24. What does array spread do for chat?**

The server builds a new array from up to 19 prior messages and appends one new message. The visible history is limited to 20.

**25. How does the download work?**

src/Booking.jsx invoice constructs text, wraps it in a Blob, clicks a temporary download link and later revokes its object URL to release resources.

### API, errors and security

**26. Is the API strictly RESTful?**

It is mostly a command API over HTTP. For example POST /api/transition carries a next state and POST /api/v6 carries an op. A resource-oriented alternative would expose jobs by ID.

**27. Where does a core request go?**

app.js handle extracts the path. api.js serve validates transport and calls execute. command handles authentication and garage operations or delegates to operations.js.

**28. Why use POST for state?**

The code shares one command transport. Reading state can advance synthetic jobs. A pure read API would need to separate those changes.

**29. What is the simulation header for?**

X-FuelSOS marks an intentional JSON command. It is public and cannot identify a user. Session and role checks are still necessary.

**30. Why verify the request origin?**

The server expects the local browser origin or staged HTTPS host. This helps reject unintended cross-site requests using browser cookies.

**31. What is the difference between 401 and 403 here?**

Missing or expired account credentials return 401. An authenticated user trying an unauthorized role action can receive 403. Invalid transport also uses 403.

**32. When is 409 useful?**

If the price changed between search and booking, the server rejects the stale quote. The UI should request a fresh offer before confirmation.

**33. How is input size constrained?**

Core commands cap decoded text at 8192 characters. Local Copilot allows larger JPEG inputs. Hosted Copilot caps text at 8192 and returns 413 for oversized requests.

**34. What does a bad core command do?**

On consolidated main the commands Set in api.js rejects unknown HTTP action names with 404. This avoids accidentally returning ordinary account state.

**35. What is the first defense against SQL injection?**

Values are bound to placeholders. Dynamic job scope comes from a fixed role-to-clause mapping in jobs.js, never raw user SQL.

**36. What if a route leaks an internal exception?**

serve returns a generic message for unexpected core failures. Operational logging should capture diagnostics privately while excluding passwords, session keys and personal details.

**37. What does the local CSP constrain?**

app.js limits script and network sources and blocks embedding through frame-ancestors. Hosted staging adds its own headers, so check each deployment separately.

### Authentication and authorization

**38. How is a password stored?**

api.js command generates 16 random bytes for the salt, converts it to hex and stores salt plus a 64-byte scrypt result encoded as hex, separated by a colon.

**39. Why does the salt differ for two users?**

It makes the stored digests differ even if their passwords match. The salt can be stored with the digest.

**40. How does login verify the password?**

It recomputes scrypt with the stored salt and compares equal-sized buffers using timingSafeEqual. The account must also be enabled.

**41. Why is synchronous scrypt a trade-off?**

It is straightforward for a low-volume demo but blocks the Node event loop, including during a write transaction. Move expensive work outside the critical section for higher load.

**42. What does the browser keep after login?**

An opaque random session token in an HttpOnly cookie. The database keeps its SHA-256 digest, account ID and absolute expiry.

**43. Is the session a JWT?**

No. The app looks up a random token on each request. A signed Google ID token is used only to establish identity during Google sign-in.

**44. What does HttpOnly protect?**

Page JavaScript cannot read the session cookie directly. A script injection could still trigger authenticated requests, so output safety remains important.

**45. What does SameSite Strict do?**

It limits cross-site transmission of the cookie. The hosted build also adds Secure for HTTPS. The local HTTP development cookie differs.

**46. How long is a session valid?**

signIn adds 86,400,000 milliseconds to the current time. The account query checks expiry each time. Logging out removes the matching row sooner.

**47. How can an administrator revoke access?**

admin.js manage updates enabled and deletes the user’s sessions. Simply hiding a navigation button would leave prior sessions usable.

**48. How is admin signup prevented?**

Registration accepts only customer, provider and partner. promote.js is a local operator command that requires an enabled customer without vehicles or jobs.

**49. Can a partner approve their own profile?**

No. Verification goes through the admin action. Profile changes such as switching businesses reset approval in operations.js.

**50. Why require a Google nonce?**

google.js issueNonce pairs a browser challenge cookie with a one-time value. verifyGoogle consumes the challenge and compares the nonce in the signed token.

**51. What does jose check?**

verifyGoogle calls jwtVerify with Google keys, RS256, issuer, audience and required claims. The code then checks verified email, nonce, subject, issue time and authorized party when present.

**52. Why avoid automatic email-based linking?**

An existing password account should require proof of control. The user signs in first and explicitly links a verified matching Google email.

**53. What happens without Google configuration?**

The local config returns an empty ID. A nonce request returns 503. Hosted config deliberately supplies no client ID. Password authentication remains available.

**54. How is login traffic limited?**

serve tracks recent attempts per socket address for four authentication actions. The sixteenth within a minute is rejected. Different instances have separate counters and a shared proxy can group users.

### SQL, transactions and booking scenarios

**55. Which six tables exist?**

users, google_identities, sessions, vehicles, jobs and audit. Look at the schema inside api.js createAPI. There are no separate payments or reviews tables.

**56. What is the difference between a primary and a foreign key?**

A primary key identifies a row. google_identities.owner references users.id, tying a Google identity to an account. Its UNIQUE constraint limits each owner to one link.

**57. Are all owner IDs foreign keys?**

No. Most relationships are enforced by queries in application code. Adding database constraints would require cleaning older data and handling negative fixture IDs.

**58. Why store details as JSON?**

A job can snapshot a quote, vehicle name and later review in one record. This simplifies reading a receipt but complicates indexing, validation and analytics.

**59. What happens when a vehicle is removed?**

The garage row is deleted for its owner. Existing jobs retain a copy of the vehicle name. This protects historical receipts.

**60. How does the provider query handle no job history?**

A LEFT JOIN keeps providers with no matching jobs. COALESCE defaults their rating to 3 and the smoothed reliability formula starts at 0.5.

**61. Why put completed and rejected filters in the JOIN?**

Putting them in a WHERE condition could drop providers whose joined rows are null. The JOIN limits past jobs while retaining new providers.

**62. What does BEGIN IMMEDIATE protect?**

execute starts a write transaction before reading and changing job state. Concurrent writers must wait or fail. This narrows the gap between checking a rule and committing it.

**63. What happens if an audit insert fails?**

A thrown error reaches execute, which rolls back the entire transaction. foundation.test.js tests a failed audit write during assignment.

**64. How does a repeated booking avoid a duplicate?**

The unique pair owner and request makes the insert ignore a conflict for the same customer and key. Two different customers can use the same key.

**65. What if the user closes the modal after a lost response?**

The form may lose the key and create another on a new search. Check history first. A durable client request log would improve ambiguous retries.

**66. Are booking retries fully idempotent?**

Only the insert has that guarantee for a retained key. The quote and time are revalidated first. A later retry can return a conflict instead of the original response.

**67. What if two providers try assigning one partner?**

Business membership already restricts eligible providers. Even two concurrent assignments by the same business must pass availability checks and a partial unique partner index.

**68. What does partial mean in this index?**

Only assigned, travelling and arrived jobs participate. A completed job leaves the index, making that partner available for another job.

**69. Why does a wrong OTP return 200?**

jobs.js increments attempts and sets result.notice. Throwing inside the transaction would roll back the failed-attempt count. The UI must display notice instead of assuming completion.

**70. When does the code lock?**

Completion requires fewer than five prior failed attempts and a future expiry. Arrival sets a ten-minute window. There is no general resend flow.

**71. Who can see the OTP?**

Job serialization exposes code only to the customer. An assigned partner enters it. For a negative provider the customer can rehearse both sides.

**72. How is cancellation represented?**

The customer can cancel an owned active job. A provider can reject a requested job. Both change the payment label to simulated refund. No bank is involved.

**73. How does a scheduled service work?**

src/Booking.jsx parses the appointment with +05:30. jobs.js requires a future safe integer timestamp. Service 8 forces Scheduled. Staff assignment must wait until due.

**74. How would you improve a slow order-history query?**

Inspect the query plan for owner filtering and descending ID order, measure it on synthetic history, then try an owner/id index and cursor pagination. Those changes are proposals.

### Matching, pricing and complexity

**75. Why can a nearby garage disappear from results?**

matching.js rank excludes disabled, unapproved, unavailable and wrong-service profiles before scoring. It also excludes offers beyond the largest radius.

**76. How is distance estimated?**

Convert latitude differences to kilometres using 111.2 and adjust longitude by cosine of latitude. Math.hypot gives the straight-line approximation. It does not inspect roads.

**77. Does roadKm mean road routing is implemented?**

No. rank accepts that optional value, but the current SQL query does not supply it. Copilot adds fixture-based detours separately.

**78. Why is the shortest billed distance 0.5 km?**

The algorithm applies a floor after rounding to a tenth. It models a minimum trip, even if pickup and provider coordinates match.

**79. How is ETA calculated?**

Math.ceil(km × 2.5) + 5. At 2 km the estimate is 10 minutes. The five-minute component acts as fixed preparation time.

**80. When does the radius expand?**

Try 2, 5, 10 and 20 km in that order until three offers fit. If only one candidate exists, the selected radius is 20 and that one is returned.

**81. Why are there sometimes fewer than three results?**

The code only falls back to demoOffers when zero registered offers qualify. It never fills a partially populated real-profile list with demo rows.

**82. What does the score reward?**

Lower ETA, cost and distance reduce the score. Higher rating and reliability subtract from it. The smallest score wins, with smaller ID breaking ties.

**83. Why normalize price as total divided by total plus 500?**

For nonnegative totals this fraction stays below one and grows more slowly at high prices. Rupee magnitude cannot dominate merely because it uses larger numbers.

**84. How is reliability smoothed?**

Add one to completed jobs and two to all counted outcomes. Three completed and one rejected give 4/6, avoiding a perfect score after a single success.

**85. What is the running time of rank?**

For P providers, R radii and K final offers, filtering and radius scans cost O(P + RP). Typical comparison sorting adds O(K log K). Four radii make the scans linear in P.

**86. What is its auxiliary memory?**

The options list and filtered arrays can contain up to P entries. Peak extra space is O(P), excluding database rows already passed in.

**87. Could you get only the top three more cheaply?**

A bounded heap could retain three best scores as candidates arrive. The UI also allows manual choice from every qualifying result, so dropping the rest would change behavior.

**88. Calculate a Flat tyre quote at Model Town.**

North Garage has a ₹150 base and ₹18/km rate. The minimum 0.5 km adds ₹9. There are no fuel materials, so total is ₹159.

**89. Calculate two litres of petrol over two kilometres at ₹15/km.**

src/catalog.js estimate uses ₹99 base, ₹30 distance and 2 × ₹95 materials. The simulated result is ₹319.

**90. Does ₹500 in fuel mode mean ₹500 total?**

No. For unit ₹ the amount is the materials budget. Base and distance are added separately. The core caps the fuel budget at ₹2000.

**91. Can a user lower total in the browser?**

The server rebuilds the offers for the trip and compares the supplied total against the chosen ID. A mismatch returns 409.

**92. How does Copilot compare differ from rank?**

lab/v6/logic.js compare adjusts for carriageway, inventory and toll. It sorts available offers first, then ETA + 0.012 × price − 0.38 × trust. These are fixed scenario assumptions.

**93. What is the trust value based on?**

The demo weights fix rate by 40%, punctuality by 25%, fairness by 20% and 100 minus repeats by 15%. These inputs are simulated, not measured customer reviews.

### Maps, time and Copilot

**94. How is a map pin validated?**

src/places.js validPoint checks a three-item array, label, finite coordinates and distance from Model Town. jobs.js also requires nearest to agree with the selected area.

**95. What if GPS is denied?**

The driver can still choose a predefined area or confirm a manual pickup in src/Pickup.jsx. No background GPS stream is required.

**96. What does Leaflet do and what does OpenStreetMap do?**

Leaflet controls the map, markers and interactions. OpenStreetMap supplies map tiles. Neither is used to send a rescue vehicle.

**97. How does a moving SQL job marker work?**

jobs.js computes elapsed time divided by 60,000, caps it at one and interpolates each coordinate from origin to pickup. The response includes position and estimated minutes.

**98. Why can the ETA say several minutes but the demo end in one minute?**

The displayed estimate comes from distance. The animation uses a compressed timeline. They serve different purposes and should both be labelled simulated.

**99. What happens when an account tab is hidden?**

Account skips its three-second poll. On a later refresh, synthetic jobs catch up from absolute timestamps. Manual staff jobs still require a transition.

**100. Does Copilot use a large language model on Vercel?**

No. hosted.js uses infer. The local diagnose function optionally asks Ollama for a service index and falls back to keyword rules on uncertainty or failure.

**101. What if someone types both accident and flat tyre?**

infer checks emergency terms before normal service patterns. diagnose returns a safety result before contacting a local model for that case.

**102. Can it identify engine faults from a sound clip?**

No. lab/v6/client.js counts changes in audio energy and offers a prompt. Tesseract can read dashboard text locally. Neither proves a mechanical diagnosis.

**103. How are family permissions different from login?**

A random guest key authorizes a subset of one case. It can approve a simulated quote or extra, send messages and open a dispute. It cannot finish or revoke the owner’s case.

**104. What if two family members approve simultaneously?**

Both may read the same revision. The first update increments it. The next command with the old number fails. This works inside one desk instance.

**105. Why recheck stock at approval?**

Viewing a quote does not reserve a scarce part. Another case can consume the last unit before approval. desk checks stock again and rejects an unavailable part.

**106. How long do protected cases survive?**

At most about an hour from creation, with cleanup on access. A restarted serverless instance may lose a case earlier.

**107. What happens when a repair fails?**

An arrived case can switch to a tow quote. It records prior costs and credits at most ₹200 of the original base. The replacement still needs approval.

**108. What does the offline queue guarantee?**

It saves a draft locally if storage succeeds. Repeating the same sync key returns the same ticket during inbox retention. It offers no guarantee of real rescue or delivery.

**109. What is the battery forecast actually doing?**

forecast uses the last two valid readings separated by 1–180 days. It extends the observed slope for at most 14 days. Conditions and measurement noise can make that estimate unreliable.

### Android, animation and UI regressions

**110. Is the Android UI entirely native?**

No. mobile/App.js supplies a React Native shell and device tools. Website.js renders a packaged React web document in WebView. This preserves the web interaction model.

**111. What does Expo contribute?**

The app uses Expo modules for location, notifications, secure storage and local authentication. Expo export prepares bundles. EAS produced the signed preview APK.

**112. Does a Vercel deploy update the Android homepage?**

The UI is bundled by mobile/shell.mjs, so a new APK is needed for packaged changes. Hosted API behavior can change independently.

**113. How does native GPS reach the map?**

The bridge requests gps. Website.receive calls device.position and sends coordinates back to the packaged page. Raw coordinates are separate from the summarized device history.

**114. How does the bridge limit messages?**

Website checks accepted document URLs, requires a bounded JSON string, switches on known event types and validates receipt fields. Native file access and mixed content are disabled.

**115. How is device history protected?**

Profile calls local authentication before displaying SecureStore history. records.js retains nine summary rows and excludes case tokens. This is device-level history and can span demo accounts.

**116. Are alerts push notifications?**

They are local reminders. Permission and Android scheduling affect delivery. No remote courier event service is connected.

**117. Why did the logo repeat on return?**

An older foreground listener set opening true again. mobile/launch.js now remembers the current runtime, and Website initializes the WebView immediately if the intro was already shown.

**118. How does the website avoid replay?**

lab/v6/Intro.jsx shouldOpen checks a module flag, reduced motion and sessionStorage. A fresh tab can show the animation. A same-tab refresh normally skips it.

**119. Why replace a video with SVG paths?**

The vector logo can scale with the viewport. React and Framer Motion animate its groups while the page mounts. The original video is retained as source material.

**120. How does a failed renderer recover?**

Website.js exposes Retry FuelSOS for a failed main document or stopped renderer. The attempt counter changes the WebView key. The earlier native fallback screen is no longer the navigation target.

**121. What is the cost of sharing code through build-time hooks?**

It minimizes duplicate UI and keeps earlier snapshots available. Text substitutions can fail after refactoring. Explicit component interfaces would be easier to maintain.

### Testing, Git, deployment and difficult follow-ups

**122. Which tests would you run before demonstrating?**

Run npm test, npm run build:v6 and npm run v6 from root. In mobile run npm run lint, node checks.mjs and npm run bundle. See docs/VERIFICATION.md.

**123. Where is concurrency tested?**

foundation.test.js exercises competing writes and failure of an audit insert using disposable SQLite. This checks the stored outcome rather than trusting disabled UI buttons.

**124. How can Google sign-in be tested without a real account?**

google.test.js supplies a controlled verification key and signed test claims. That checks nonce, audience and account logic. It does not prove the live consent screen works.

**125. What does a successful Expo export prove?**

JavaScript and assets can be bundled for the selected platform. It cannot prove notification delivery, WebView performance or an Android installation.

**126. How would you investigate missing service art?**

Start with lab/v4/serviceIcons.js and the registerImage call in lab/preview.js. Check WebP headers and filenames, then inspect rendered images and the selected modal service.

**127. What was wrong with testing only from the original folder?**

The preview previously imported the server outside the repository. A fresh clone lacked that parent. Running the server from an independent clone exposed the hidden dependency.

**128. Why does a shallow clone affect version switching?**

lab/preview.js calls git archive for earlier commits. Missing history prevents those snapshots from compiling. A full clone includes them.

**129. How was main protected?**

The prior main at 7d05482 was backed up. Mobile and web histories were joined with a merge. A fast-forward preserves ancestors without rewriting their IDs.

**130. How is a tag different from a branch?**

A branch advances with new commits. android-v0.2.9 identifies the source for that release. Newer main can contain additional changes without changing the APK.

**131. What exactly is deployed to Vercel?**

lab/vercel.js builds a separate directory of selected static assets, an API handler and rewrite configuration. The repository root, local database and ignored configuration are excluded.

**132. Why might a hosted login disappear?**

A different function instance may not have the account or session in its in-memory SQLite database. The cookie alone cannot restore it.

**133. How would you support many drivers?**

Start by measuring database time, password CPU and polling volume. Introduce shared transactional storage and indexed location queries, then consider event streams for active jobs.

**134. What is the cost of desk reads?**

Map lookup is typically constant time, but each command also scans cases and inbox items for expiry. The current total is O(cases + inbox), bounded by the simulator limits.

**135. Can retries be guaranteed exactly once across servers?**

No. Shared durable keys, payload checks and atomic state transitions would be needed. Third-party side effects would also require reconciliation.

**136. What would you change before collecting real locations?**

Define consent, retention and deletion rules, restrict which actors see coordinates, review logs and tile sharing, then test access and cleanup. Use synthetic points in the demo.

**137. Which part did you personally implement?**

Name only work you actually performed. Separate defining the requirements, choosing the simulation boundary, reporting bugs, reviewing behavior and writing code. Cite a file you can explain and avoid estimating authorship from Git.

**138. How did AI assistance contribute?**

A truthful answer can state that AI helped implement changes, troubleshoot, write tests and prepare documentation. Explain one request you made, the proposed change, and what you personally verified. Distinguish automated checks run by the assistant.

**139. Can you give a concrete example of reviewing AI output?**

Use the reported splash replay. Explain the observed behavior and why replaying on every foreground event was wrong. Describe the new guard and identify physical phone retesting as pending unless you have done it.

**140. What would you say if asked for real-world success metrics?**

There are no measured dispatch times, provider reliability statistics or commercial users established by this repository. Demonstrate repeatable test cases instead.

### Code walkthroughs

These excerpts are copied from the implementation. Read a block aloud, then trace the next call.

#### A. From a form to an HTTP command

[src/Account.jsx → request](src/Account.jsx)

~~~js
  const response = await fetch("/api/" + action, {
    method: "POST",
    headers: { "Content-Type": "application/json", "X-FuelSOS": "simulation" },
    body: JSON.stringify(data),
  });
  const result = await response.json();
  if (!response.ok) throw Error(result.error);
  return result;
~~~

1. Build a same-origin URL from the action and await the HTTP response.
2. Select POST, including for the state command.
3. Declare JSON and send the simulation header required by serve.
4. Serialize the input object to text.
5. Close the fetch options and call.
6. Decode the response body, including errors.
7. Turn non-success statuses into exceptions for Account.act.
8. Return the decoded object. A successful HTTP response can still contain an OTP notice.

#### B. Radius selection

[matching.js → rank](matching.js)

~~~js
  const radius =
    radii.find((r) => options.filter((o) => o.km <= r).length >= 3) ??
    radii.at(-1);
~~~

1. Store the chosen radius once for the final filter.
2. For each candidate radius, count qualifying offers. Stop at the first with at least three.
3. If find returned undefined, use the last radius. With distances 1, 3 and 6 the answer is 10. With only distances 1 and 3 it is 20.

#### C. Atomic commands

[api.js → createAPI.execute](api.js)

~~~js
    db.exec("BEGIN IMMEDIATE");
    try {
      const output = command(action, data, token, identity);
      db.exec("COMMIT");
      return output;
    } catch (error) {
      db.exec("ROLLBACK");
      throw error;
    }
~~~

1. Start a SQLite write transaction.
2. Enter the protected block.
3. Execute validation, state changes and associated audit writes.
4. Commit as a unit.
5. Only return the result after commit succeeds.
6. Catch errors from the command or commit.
7. Undo the transaction.
8. Propagate the error to the HTTP layer.

#### D. Two different kinds of duplicates

[jobs.js → jobs](jobs.js)

~~~sql
INSERT INTO jobs(owner,provider,state,details,request) VALUES(?,?,'requested',?,?) ON CONFLICT(owner,request) DO NOTHING
~~~

A repeated request by one owner is ignored on this insert. A different problem is handled by [api.js → createAPI](api.js).

~~~sql
CREATE UNIQUE INDEX IF NOT EXISTS active_partner ON jobs(partner) WHERE state IN ('assigned','travelling','arrived');
~~~

The first statement protects the customer against retry duplicates. The second protects a partner against two active jobs. Neither substitutes for role and ownership checks.

#### E. Out-of-order replies

[lab/v6/Case.jsx → receive](lab/v6/Case.jsx)

~~~js
    if (data.record.rev < version.current) return;
    version.current = data.record.rev;
    set(data.record);
~~~

1. Ignore an old poll that arrives after a newer response.
2. Save the newest revision immediately.
3. Ask React to render the record. The separate server check prevents stale writes.

### Final rehearsal

Show the ₹159 calculation without reading the screen. Explain exactly why one duplicate booking is prevented and a new key is different. Point to one failing test scenario, show the local versus hosted storage choice, and finish with an honest limitation.
