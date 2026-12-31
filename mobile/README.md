# FuelSOS Android 0.2

Uses React Native and Expo SDK 58. This is a simulation for Yamunanagar, Haryana. There is no real dispatch, fuel transaction or payment. The SOS dialler shortcut opens the real Indian emergency number and never places a call automatically. Use test details only.

## Android walkthrough

1. Install the [0.2.9 preview](https://github.com/Akshaysisodia25/FuelSOS/releases/tag/android-v0.2.9), version code 12, package in.fuelsos.demo. Use a phone with a screen lock and current Android System WebView.
2. Choose Book assistance for account bookings. Use a fictional email and a unique test password. Sessions on the hosted demo can disappear. For an account-free case choose SOS Copilot and Rescue.
3. Open Sign in or My bookings for device tools. Android alerts use scheduled local reminders. Device history requires unlock and keeps up to nine summaries, shared across test accounts on that installation.
4. Use a sample pickup. GPS is optional. The current WebView passes requested coordinates to the shared pickup form. A confirmed location may be stored with an account booking. The nearest-area helper tested in records.js is separate from this path.
5. Compare a flat tyre quote in Rescue, approve it and wait for simulated arrival. The protected case uses a 30-second trip. The standard workflow supports additional fuel quantities and scheduling.
6. The V6 shell replaces the earlier native home. A renderer failure offers a retry. The splash is limited to the JS runtime. Returning to the foreground should keep the current interface.

## Development

Install the repository dependencies first. In mobile run `npm ci`, then `npm start` for Expo Go. Run `npm run bundle` for Android Hermes and web exports, then `npm run preview` for http://127.0.0.1:4207/. The loopback browser preview uses an in-memory simulation and tab-only history. Device unlock and notifications require Android. Native requests use https://fuelsos-v6-demo.vercel.app. Run `TEST_LOCAL_AUTH=1 node checks.mjs` with the preview active and `npm run lint`. A fresh postinstall stages shared logic and assets via sync.cjs and city.mjs. The generated files are excluded from Git.

For a signed test build run `node stage.cjs` after bundling. Use only the printed staging directory with npm ci, exclude node_modules/ and .expo/ in .easignore and point EAS_PROJECT_ROOT there. Run `EAS_NO_VCS=1 eas build -p android --profile preview` from that directory with the authorized Expo account. Signing keys stay on Expo. Never upload the repository's private directory, local database or environment files.

### Launcher assets

The source outline in ../lab/v6/mark.svg comes from the supplied FuelSOS intro. The 1024 px PNGs under branding include a white legacy tile, a transparent adaptive foreground and a monochrome mask for themed icons. Keep branding in the standalone build allowlist. Launcher changes require installing a new APK.

## Historical release notes

Earlier behavior is recorded for comparison. Use the walkthrough above for the current app.

### 0.2.3 development preview

Run npm run bundle and npm run preview from mobile for the browser preview. The sync step copies the shared vector data. The launch animation uses system appearance and honors reduced motion. The existing header stays on its original white surface. Verify cold launch, dark and light appearance, reduced motion, Skip intro and Emergency help on an Android device before publishing build 6.

### Android 0.2.4 · Build 7

The default screen now uses the V6 responsive React UI compiled into the APK. The existing React Native WebView renders the bundled city and booking interface. Expo manages the animated launch screen, foreground location permission, local reminders and protected device history. Open My bookings or Sign in for Device history and Android alerts. The older native screen remains available automatically if the V6 renderer fails. Tap Return to FuelSOS to retry.

Install dependencies in the repository root and mobile. From mobile run `npm run bundle` then `npm run preview` to inspect the packaged page. The browser preview uses an iframe and temporary local simulation. The Android app uses the existing Vercel simulation origin for server calls. Map tiles, authentication and bookings need internet access. Use demo accounts only. Android WebView rendering, GPS permission, alerts and biometrics need device testing.

The phone UI begins with the same source entry as V6. Changes to the website need a fresh APK to update the bundled screens. The site itself is unaffected by the mobile build.

### 0.2.5 · Build 8

The mobile emergency icon belongs to the header beside My bookings. It scrolls away with that row. Return to the top to access the guidance dialog.

### 0.2.6 · Build 9

The native launch overlay uses explicit edges. Its animation waits for a nonzero layout and two animation frames. The WebView mounts after the reveal begins. Android foreground returns replay the logo unless a device tool is open. Reduced motion shows a short still image. Check cold and warm starts on a phone.

### 0.2.7 · Build 10

Logo-only startup. No splash buttons or interim emergency message. Emergency guidance remains in the mobile header after startup.

### 0.2.8 · Build 11

The V6 shell is the only app UI. Android WebView sends the V6 origin with or without the trailing slash. Both are accepted. The previous 15-second fallback was removed. A main document failure or stopped renderer now offers Retry FuelSOS, which reopens the packaged V6 screen. The prior native interface is preserved in the android-v0.2.7 tag.

### 0.2.9 · Build 12

The logo plays once per Android JS runtime. This supersedes the foreground replay in build 9. After opening a booking, switch apps, return, lock and unlock, then open and close device tools. The intro should stay dismissed. A full process restart should show it again. Expo web preview uses session storage to skip replays on same-tab reloads.
