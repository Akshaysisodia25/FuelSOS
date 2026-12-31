# FuelSOS progress

## 28 December 2026 · Project foundation review

**Goal.** Apply the 21-step Project Foundation Guide to the existing simulation. Starting revision `22e7293` on `experiment/immersive-v4`. No changes to running UI, application logic, schemas or local account data.

| Work | Evidence and outcome |
| --- | --- |
| Steps 1–4 | [Problem and uncertainty](../README.md#the-problem), [15 functional and seven quality criteria](REQUIREMENTS.md), [release priorities and demo](ROADMAP.md). |
| Steps 5–11 | [Layer map, evidence, alternatives, weighted comparison and sensitivity](TECH_STACK.md). Engineering estimates are identified. |
| Steps 12–14 | [Request, storage, failure boundaries](ARCHITECTURE.md) and [acceptance walkthrough](REQUIREMENTS.md#acceptance-walkthrough). |
| Steps 15–20 | [Document index](../README.md#start-here), [brief](../AI_CONTEXT.md), [working rules](../AGENTS.md), [engineering conventions](BEST_PRACTICES.md) and [decision records](DECISIONS.md). This file owns current progress. |
| Step 21 | Review the ten-document snapshot with `git log -1 --oneline -- docs/PROGRESS.md` and `git show --stat` followed by that revision. Earlier revisions and the [original progress log](../PROGRESS.md) remain available. |

### Verification

- Node 26.13.1. The local build and all version builds passed with `npm run build` and `node lab/preview.js --check`. The full suite passed 22 tests with `npm test`.
- [Foundation tests](../foundation.test.js) run with `node --test foundation.test.js`. Revision `12c4598` covers F07 and Q02. In three trials one assignment won, one returned a 409 conflict and one audit entry matched. Forced audit failure left the job unchanged.
- Revision `1c2f3ff` covers F06 and Q05. Ten scheduled jobs were identical after reopening the file and restoring its copy. Replaying the last request with its original key preserved all ten in both databases. This does not simulate browser state loss.
- Existing [API tests](../api.test.js) cover garage ownership, assignment, OTP, review, refund, session revocation and demo progression. [UI tests](../app.test.js) cover form markup and map behaviour. [V4 checks](../lab/verify.test.js) cover media, scene and bundle integrity. These checks are narrower than full release acceptance.

### Handover

**Next action — maintainer.** Trace F06 when a customer closes the dialog after a dropped response. Verify what the browser retains, check history before a second submission and record the outcome in [requirements](REQUIREMENTS.md). A saved key survives in SQLite but a new search creates another key.

**Open — product owner.** Interview five motorists about the workaround and run Q04. Ask a second reader to explain the user, the assignment conflict, D02 and the next task using only these files. No independent reader or interview results are claimed.

**Pending — engineering.** Run Q01 load tests, complete Q03 negative checks, measure Q06 polling and time Q07 clean setup. Browser accessibility and network-loss testing remain open for this review. Durable hosting is unresolved. Vercel login previously blocked deployment. No public release or Git push is part of this milestone.

## V5 city preview · 28 December 2026

Added an opt-in detailed neighbourhood, atmospheric lighting, a textured boulevard and a matching offline-rendered fallback. Verified the build, all lab bundles and 23 tests. Browser checks at 1280 × 800, 751 × 854 and 390 × 844 included camera rotation, reset and Workshop opening Mechanical breakdown in simulation. Local experiment only. No backend or production target changes.

## V5 vehicles · 28 December 2026

Updated all six vehicles, preserving V4 and the city layout. Checked fleet bounds, indexed geometry, materials and total bytes. All 24 tests and the build passed. All six served models matched local assets. Inspected the street fleet and five garage models. During a browser viewport override the old garage frame briefly persisted after switching to Truck. The truck rendered correctly at native size and on a fresh mobile load.

## V5 night mode · 28 December 2026

Added opt-in local theme persistence, an animated moonlight transition, baked street lighting sampled by buildings and moving vehicles, vehicle-mounted beams, illuminated windows, dark booking panels and a Blender night fallback. No changes to V4 files, APIs or storage schema. Build and 25 tests passed. Checked desktop, tablet and mobile browser layouts, fuel dialog, garage, daylight restoration and reload persistence. The night mode test covers six vehicle types, event cleanup and reduced-motion switching.

## Isolated V5 deployment build

Run `node lab/preview.js --vercel-v5` from FuelSOS-Lab. Deploy only the generated directory printed on stdout. The hosted root loads V5 without the lab switcher. It uses the temporary in-memory simulation handler, with Google sign-in disabled and no local database or environment files. Data can reset between requests. The original --vercel build still produces V4.

### 2026-12-28 · V6 local preview

Added F16–F20 under lab/v6 on experiment/connected-v6. The lab switch and preview server opt into the V6 bundle and simulation endpoints. V5 files, database schema and production build entry remain unchanged.

Passed npm run build, npm test (30 tests) and node lab/preview.js --check. Browser checks covered responsive Copilot navigation, Hinglish triage, parts filtering, virtual approval and delay credit, passport, trip planning, price checking and queue acknowledgement. Local HTTP checks included English OCR on a sample warning, Llama service classification and rejection of a foreign origin.

Limits include illustrative routes, inventory and guarantees, local-only family links, manually entered vehicle readings and no carrier integration. Live microphone, full audio/video upload flows and an actual network outage were not tested end to end. No real booking, payment or dispatch.

### 2026-12-28 · V6 standalone hosting

Run `node lab/preview.js --vercel-v6` to prepare an isolated V6 project. Upload only the generated directory contents to a new Vercel project. This manual release does not track future branch pushes. V5 remains at 4c3253e. Tested the packaged function with a simulated flat tyre and a cross-origin rejection. All 30 tests and the version compiler passed.

### 2026-12-28 · V6 live check and Android first pass

Verified https://fuelsos-v6-demo.vercel.app/ serves the V6 bundle and Copilot. Hosted keyword diagnosis, temporary quote creation and closing returned 200. V5 remains separate. Added an Android-first Expo SDK 58 project in mobile on mobile/android-expo for F16–F18 symptom suggestions, provider comparison and a simulated quote through completion. Checked all nine icons at 390 px and completed a simulated flat tyre request in the local web preview. The Android export compiles. No APK or physical device verification yet. See mobile/README.md for setup and boundaries.

### 2026-12-28 · Android 0.2

The mobile branch now uses a self-contained 3D WebView with V5 lighting, vehicles and hit testing. Added opt-in foreground positioning, V6 password sessions, Android local booking reminders and device-authenticated, encrypted history. Production web projects are unchanged. Expo exports, mobile lint, local HTTP login tests, area matching and 12 simulated histories passed. Browser checks covered city lighting, service pin selection and cancellation history. Use Android version code 3 for the canvas sizing fix. Physical device permission prompts, notification timing, biometrics, rendering and cookie retention still need actual device testing.

### 2026-12-30 · Opening animation

V6 and Android 0.2.1 (code 4) play the supplied silent FuelSOS_logo_reveal.mp4 on full load or cold launch. expo-video uses a bundled copy. Skip, emergency access, reduced motion and a timeout keep assistance available. The website preview passed playback, automatic dismissal and emergency checks. The Expo browser preview passed playback and skip checks. All versions compiled and 30 tests, mobile lint and mobile checks passed. Native playback needs device testing.

### 2026-12-30 · V6 launcher and tab icons

Traced the lightning mark from the supplied intro at 3 seconds. Added the V6 favicon and Expo Android 0.2.2 (5) launcher assets. Android and web exports, UI compilation and 30 tests passed. Device launcher check pending.

### 2026-12-30 · Vector branding preview

Replaced the V6 and Expo video intros and header logos with shared artwork from the project clip. Checked desktop and phone layouts, night mode, same-tab reload and reduced motion in the browser. All 30 tests and UI compilation passed. Expo lint and Android/web export passed. Typecheck skipped this JS project. The automated Android smoke command timed out starting its detached server. No adb or emulator available for device tests. This revision is local only.
Manual Metro startup and Android bundle request succeeded on port 8094.

### 2026-12-30 · Android V6 responsive preview

Android build 7 uses the V6 React entry, mobile styles, service images, Leaflet and six city models in the existing WebView. A narrow message interface connects pickup GPS, device history and reminders. Expo still owns the vector splash. Build 6 was superseded before release. Android and web export, lint, 32 tests and the phone-sized browser preview passed. The Android emulator and physical device were unavailable.

### 2026-12-30 · Android build 8

Moved the V6 phone emergency action into the account row. The desktop panel is unchanged. The mobile preview showed one accessible emergency action with a consistent 10 px top offset from its header before and after an 832 px scroll. Checked the 112 guidance and 320 and 393 px widths. No dispatch. The release targets 0.2.5 and supersedes build 7.

### 2026-12-30 · Android launch visibility

Replaced the unavailable native absoluteFillObject helper, gated the animation on layout and deferred the first WebView mount. Verified Expo preview frames at 390 × 844, Android and web exports, lint and 32 tests. Physical Android verification pending.

### 2026-12-30 · Logo-only startup

Removed the launch controls, intermediate 112 label and redundant embedded intro in Android. Verified initial mark, full wordmark and post-launch emergency header in the mobile preview. Build 10 supersedes the unpublished build 9.

### 2026-12-30 · Android V6 navigation

Removed the legacy UI from build 11, accepted both WebView origin forms and added a V6 retry action for load errors. Verified mobile preview navigation beyond 15 seconds, Android/web exports, lint and 33 tests. No physical phone available.

## 30 December 2026 · Android 0.2.9

Removed the foreground listener that reopened the intro. A remount in the same runtime now mounts V6 immediately. Expo preview also remembers startup per tab. Mobile lint, Android and web exports and all 35 tests passed. Verified preview refresh and Book assistance, plus live V6 refresh and My bookings without intro replay. Physical Android resume checks remain pending.
### 2026-12-30 · V6 website opening animation

Added the supplied five-second MP4 to V6 only. Skip intro, emergency help, automatic dismissal, reduced motion and media failure handling keep booking accessible. Browser-checked playback, emergency access and dismissal.

### 2026-12-30 · V6 favicon

The new 64 px V6 favicon comes from the lightning mark traced from the supplied video. Previous versions retain their icons. All UI versions compiled and 30 tests passed.

### 2026-12-30 · V6 vector branding

Use shared vector paths and Framer Motion for the V6 signature and session intro. Preserve the original clip outside the public bundle. Verified browser layouts, reduced motion and same-tab reload locally.

### 2026-12-30 · V6 logo-only web startup

The 1.75-second intro opens once per tab session with no buttons or interim loading copy. Emergency guidance stays in the mobile header and desktop service panel. Verified the mobile opening and emergency dialog at 390 px. All 30 tests passed.

## 31 December 2026 · Main integration

Joined web 633cd0f and Android 58b7adc at 3da7676, retaining the web intro and mobile packaging hook. Backup branch backup/main-before-v6-20261231 points to 7d05482. At b57275a the lab stopped depending on a sibling server, the switcher default became V6 and unknown HTTP commands began returning 404. Added reproducible installs and dependency overrides. See [verification](VERIFICATION.md) and the [interview guide](../INTERVIEW_PREPARATION.md). Existing hosted deployments and APK tags remain separate release snapshots.
