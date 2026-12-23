import { build } from "esbuild";
import { cpSync, rmSync, readFileSync, writeFileSync } from "node:fs";
rmSync("dist", { recursive: true, force: true });
cpSync("public", "dist", { recursive: true });
cpSync("node_modules/leaflet/dist/leaflet.js", "dist/leaflet.js");
cpSync("node_modules/leaflet/LICENSE", "dist/leaflet-license.txt");
await build({
  loader: { ".png": "dataurl" },
  entryPoints: ["src/main.jsx"],
  bundle: true,
  format: "iife",
  outdir: "dist",
  minify: true,
  jsx: "automatic",
  logLevel: "info",
});
const css = readFileSync("dist/main.css", "utf8");
const script = readFileSync("dist/main.js", "utf8");
const assets = Object.fromEntries(
  [
    "roadside",
    ...Array.from({ length: 9 }, (_, i) => "service" + i),
    "shop1",
    "shop2",
    "shop3",
  ].map((name) => [
    name,
    "data:image/webp;base64," +
      readFileSync("public/" + name + ".webp", "base64"),
  ]),
);
const html = readFileSync("public/index.html", "utf8")
  .replace(/<link .*?>/, () => "<style>" + css + "</style>")
  .replace(/<script .*?<\/script>/, "")
  .replace(
    "</body>",
    () =>
      "<script>globalThis.previewAssets=" +
      JSON.stringify(assets) +
      ";" +
      script.replaceAll("</script", "<\\/script") +
      "</script></body>",
  );
writeFileSync("dist/preview.html", html);
