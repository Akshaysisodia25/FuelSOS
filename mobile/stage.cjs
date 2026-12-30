// Stage a standalone Expo project with only the files needed by the APK.
const fs = require("node:fs"),
  path = require("node:path");
const dir = fs.mkdtempSync("../.private/android-");
for (const file of [
  "index.js",
  "branding",
  "App.js",
  "Website.js",
  "Intro.js",
  "origin.js",
  "launch.js",
  "device.js",
  "device.web.js",
  "records.js",
  "Profile.js",
  "app.json",
  "eas.json",
  "package-lock.json",
  "shared",
])
  fs.cpSync(file, path.join(dir, file), {
    recursive: true,
    filter: (src) => !src.endsWith(".mp4") && !src.endsWith("world.js"),
  });
const pkg = require("./package.json");
pkg.scripts = { start: "expo start" };
fs.writeFileSync(path.join(dir, "package.json"), JSON.stringify(pkg, null, 2));
console.log(dir);
