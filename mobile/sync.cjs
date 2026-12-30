/* global __dirname */
// Only allowlisted source and artwork enter Metro. Keep the web workspace private.
const fs = require("node:fs");
const path = require("node:path");
for (const file of [
  "matching.js",
  "src/catalog.js",
  "src/places.js",
  "lab/v6/logic.js",
  "lab/v5/district.webp",
  ...Array.from({ length: 9 }, (_, i) => "lab/v4/icons/service" + i + ".webp"),
]) {
  const dest = path.join(__dirname, "shared", file);
  fs.mkdirSync(path.dirname(dest), { recursive: true });
  fs.copyFileSync(path.join(__dirname, "..", file), dest);
}

fs.copyFileSync(
  path.join(__dirname, "../lab/v6/FuelSOS_logo_reveal.mp4"),
  path.join(__dirname, "shared/FuelSOS_logo_reveal.mp4"),
);
