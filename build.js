import { build } from "esbuild";
import { cpSync, rmSync } from "node:fs";
rmSync("dist", { recursive: true, force: true });
cpSync("public", "dist", { recursive: true });
await build({
  entryPoints: ["src/main.jsx"],
  bundle: true,
  external: ["/road.webp"],
  format: "esm",
  splitting: true,
  outdir: "dist",
  minify: true,
  jsx: "automatic",
  logLevel: "info",
});
import { readFileSync, writeFileSync } from "node:fs";
const result = await build({
  entryPoints: ["src/main.jsx"],
  bundle: true,
  external: ["/road.webp"],
  write: false,
  outdir: "dist",
  minify: true,
  jsx: "automatic",
});
const [script, style] = result.outputFiles;
const photo =
  "data:image/webp;base64," + readFileSync("public/road.webp", "base64");
const html = readFileSync("public/index.html", "utf8")
  .replace(
    /<link .*?>/,
    "<style>" + style.text.replaceAll("/road.webp", photo) + "</style>",
  )
  .replace(/<script .*?<\/script>/, "")
  .replace(
    "</body>",
    () =>
      "<script>" +
      script.text.replaceAll("</script", "<\\/script") +
      "</script></body>",
  );
writeFileSync("dist/preview.html", html);
