# Verification · 31 December 2026

## What was checked

A full, independent Git clone of b57275a was installed in a temporary folder with Node 26.13.1. These checks used synthetic accounts and disposable SQLite only. The original application's database and environment were excluded.

| Check | Evidence |
| --- | --- |
| Root npm ci, npm test | 37 passed, no skips. Includes identity, role checks, pricing, assignment contention, rollback, restart, OTP, review, refund, map markup, version compilation, models, artwork, Copilot, hosted guards and intro tests |
| npm run build and npm run build:v6 | Shared dist build and isolated Vercel stage succeeded. No deployment was requested by the build |
| Fresh clone HTTP run | All eight UI query variants served the intended entry. 27 nonempty staged asset paths served by the local lab. Register, logout, denied state, login, vehicle, search, ₹159 sample quote, altered-total rejection, duplicate-key replay, tracking position, arrival, OTP, review and logout passed |
| Copilot HTTP run | Created a flat tyre case, approved it, read arrival and finished it. No dispatch or payment |
| Browser | Observed initial logo, night theme, map, four markers, six loaded tiles and zero failed images among 15 in that view. Same-tab reload did not reopen the intro. Quick booking and Expo preview controls rendered. [Hosted V6 screenshot](v6-home.jpg) |
| Android project | npm ci in mobile, npm run lint, node checks.mjs, Expo dependency check, Android and web exports and standalone staging succeeded. Browser preview authentication passed with TEST_LOCAL_AUTH=1 and port 4207 |
| Dependency audit | npm audit reported zero known findings for both updated lockfiles. Expo fingerprint uses an overridden minimatch and react-native-svg uses an overridden css-select for patched dependencies. Review these overrides during SDK upgrades |
| Repository audit | Fetched remote branches and tags. Gitleaks 8.30.1 with redaction scanned history and a separate export of text objects. Additional name, credential-pattern and database signature checks covered reachable objects. All six local release APK copies matched GitHub SHA-256 metadata and were scanned for sensitive filenames and common credential patterns. No committed real credentials were identified |

## Repeatable checks

~~~sh
npm ci
npm test
npm run build
node lab/preview.js --check
npm run build:v6
npm audit
cd mobile
npm ci
npm run lint
node checks.mjs
npx expo install --check
npm run bundle
npm audit
~~~

For the optional authentication check, run npm run preview in mobile, then TEST_LOCAL_AUTH=1 node checks.mjs in another mobile terminal. For an interactive run use npm run v6 at the repository root. The [feature walkthrough](../FEATURES.md) covers the four-role flow.

## Limits of the evidence

No root lint or TypeScript check script is configured. Expo lint covers mobile. Offline export and compilation cannot verify a physical Android device. No new signed APK was produced for this integration. The previous signed release is a separate historical artifact and predates the dependency overrides. Live Google account consent, local optional model and OCR quality, GPS permissions, secure device unlock, notifications, physical resume behavior, load, cross-instance durability and a full accessibility audit were not verified here. Google tests use controlled token inputs. A static scan does not guarantee absence of every secret.

Do not store genuine account credentials, identity documents or sensitive trip data in the demo. Keep local configuration, generated signing files and databases outside Git. If an actual key is discovered, restrict access and obtain owner approval for rotation and any history repair.
