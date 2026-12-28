# FuelSOS Android preview

The Expo client on mobile/android-expo rehearses a single request with sample locations. Use fictional details only. The emergency shortcut opens the device dialler for 112, a real number. It never dials automatically.

From this folder run `npm ci` then `npm start` to open Metro and scan its QR code using a compatible Android Expo Go client on the same network. For the local browser demo run `npm run bundle` followed by `npm run preview` and visit http://127.0.0.1:4206/. The Android export in dist contains Hermes bytecode, not an APK. The preview build profile in eas.json is for an authenticated Expo Build session.

The native client uses https://fuelsos-v6-demo.vercel.app/api/v6. The loopback browser preview runs the V6 simulation handler locally. Both use temporary state. The postinstall script stages the parent project's service list, area data, pricing, ranking, symptom rules and artwork for Metro. Keep this directory in the full repository.

Test with Model Town → Flat tyre → North Garage → approve → wait 30 seconds → complete. Fuel uses the V6 one-litre protected quote. Scheduling, login, durable history, device GPS and notifications remain outside this first mobile flow.
