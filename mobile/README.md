# FuelSOS Android 0.2

Uses React Native and Expo SDK 58. This is a simulation for Yamunanagar, Haryana. There is no real dispatch, fuel transaction or payment. The SOS dialler shortcut opens the real Indian emergency number and never places a call automatically. Use test details only.

## Android walkthrough

1. Install the preview APK for version code 3. The app ID is in.fuelsos.demo. Use a phone with a screen lock and an up-to-date Android System WebView.
2. Open Account to register a temporary V6 test email with a unique 12–128 character demo password. The Vercel function uses in-memory sessions and accounts that can disappear between requests. Access uses V6 session cookies. A booking does not require login.
3. Enable Booking alerts in Account. Allow notifications when prompted. These are scheduled on the phone, not remote push. Android can delay reminders. Demo arrival alerts indicate the expected time only.
4. Tap the pickup row and choose Use current location. The app requests foreground permission only, converts one fix to the nearest of five demo areas and discards the coordinates. Outside 10 km or with poor accuracy, choose an area manually.
5. Drag the 3D city, use the night and zoom controls or select a pin. The city is fictional. The original browser renderer runs inside a bundled WebView with the original six GLBs, lighting and geometry. On render failure a still district image and the service list remain available.
6. Choose Flat tyre, Model Town, Car and Local road. North Garage offers a simulated ₹159 quote. Approve, wait 30 seconds and complete the simulation. Check History after unlocking. The most recent nine records are device-wide across test accounts, encrypted with SecureStore and gated by Android device authentication. History has no exact GPS, password or booking token. The app records the last observed status. Closing the app does not resume an active session.
7. Fuel quotes include one litre of simulated petrol. Scheduling stays in the website. All availability, travel, pricing and trust values are illustrative.

## Development

Install the repository dependencies first. In mobile run `npm ci`, then `npm start` for Expo Go. Run `npm run bundle` for Android Hermes and web exports, then `npm run preview` for http://127.0.0.1:4207/. The loopback browser preview uses an in-memory simulation and tab-only history. Device unlock and notifications require Android. Native requests use https://fuelsos-v6-demo.vercel.app. Run `TEST_LOCAL_AUTH=1 node checks.mjs` with the preview active and `npm run lint`. A fresh postinstall stages shared logic and assets via sync.cjs and city.mjs. The generated files are excluded from Git.

For a signed test build run `node stage.cjs` after bundling. Use only the printed staging directory with npm ci, exclude node_modules/ and .expo/ in .easignore and point EAS_PROJECT_ROOT there. Run `EAS_NO_VCS=1 eas build -p android --profile preview` from that directory with the authorized Expo account. Signing keys stay on Expo. Never upload the repository's private directory, local database or environment files.

### Launcher assets

The source outline in ../lab/v6/mark.svg comes from the supplied FuelSOS intro. The 1024 px PNGs under branding include a white legacy tile, a transparent adaptive foreground and a monochrome mask for themed icons. Keep branding in the standalone build allowlist. Launcher changes require installing a new APK.

### 0.2.3 development preview

Run npm run bundle and npm run preview from mobile for the browser preview. The sync step copies the shared vector data. The launch animation uses system appearance and honors reduced motion. The existing header stays on its original white surface. Verify cold launch, dark and light appearance, reduced motion, Skip intro and Emergency help on an Android device before publishing build 6.
