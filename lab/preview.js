import { launchHTML } from "./v6/launch.js";
import { hooks } from "./v6/hooks.js";
import { v6 } from "./v6/server.js";
import { themeHooks } from "./v5/integrate.js";
import { serviceIcons, providerImages } from "./v4/serviceIcons.js";
import { gzipSync } from "node:zlib";
import { createServer } from "node:http";
import { execFileSync } from "node:child_process";
import { readFileSync, existsSync, mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { build } from "esbuild";
const root = fileURLToPath(new URL("../", import.meta.url));
process.chdir(root);
const android = process.argv.includes("--android-v6") ? await import("../mobile/shell.mjs") : null;
const hosted = android || process.argv.includes("--vercel-v6") ? "v6" : process.argv.includes("--vercel-v5")
  ? "v5"
  : process.argv.includes("--vercel")
    ? "v4"
    : null;
const versions = {
  v1: "3e5cd04",
  v2: "5a4f05c",
  early: "7468ede",
  google: "e7f11f4",
  v3: "7d05482",
  v4: null,
  v5: null,
  v6: null,
};
const files = new Map();
const mime = {
  js: "text/javascript",
  css: "text/css",
  webp: "image/webp",
  glb: "model/gltf-binary",
  woff2: "font/woff2",
  png: "image/png",
  mp4: "video/mp4",
};
function add(name, buffer) {
  files.set("/" + name, {
    body: buffer,
    gzip: gzipSync(buffer),
    type: mime[name.split(".").pop()],
  });
}
// Embed the small, finite V4 catalogue for late-opened dialogs and lazy cards.
// Retain standalone routes for existing tabs and direct asset checks.
const embedded = {};
function registerImage(key, directory, { file, url }) {
  const bytes = readFileSync(join(directory, file));
  if (bytes.toString("ascii", 8, 12) !== "WEBP" || !url.endsWith(".webp"))
    throw Error("Invalid V4 image: " + file);
  add(url.slice(1), bytes);
  embedded[key] = "data:image/webp;base64," + bytes.toString("base64");
}
serviceIcons.forEach((icon, i) =>
  registerImage("service" + i, "lab/v4/icons", icon),
);
for (const [key, image] of Object.entries(providerImages))
  registerImage(key, "public", image);

for (const [name, commit] of Object.entries(versions)) {
  if (hosted && name !== hosted) continue;
  const dir = commit ? mkdtempSync(join(tmpdir(), "fs-ui-")) : root;
  try {
    if (commit) {
      const data = execFileSync(
        "git",
        ["archive", commit, "src", "public", "matching.js"],
        { maxBuffer: 12000000 },
      );
      execFileSync("tar", ["-xf", "-", "-C", dir], { input: data });
    }
    const output = await build({
      entryPoints: [join(dir, commit ? "src/main.jsx" : "lab/v4/main.jsx")],
      bundle: true,
      define: !commit ? { __V6_HOSTED__: String(hosted === "v6"), __V4_IMAGES__: JSON.stringify(embedded) } : {},
      // Resolve the shared booking form's artwork only in the experimental build.
      plugins: !commit
        ? [
            {
              name: "v4-artwork",
              setup(builder) {
                if (name === "v5" || name === "v6") {
                  android?.configure(builder);
                  if (name === "v6") hooks(builder);
                  themeHooks(builder);
                  builder.onResolve(
                    { filter: /\/GLTFLoader\.js$/ },
                    ({ importer }) => {
                      if (importer === join(root, "lab/v4/render.js"))
                        return { path: join(root, "lab/v5/loader.js") };
                    },
                  );
                  builder.onResolve({ filter: /^\.\/town\.js$/ }, () => ({
                    path: join(root, "lab/v5/town.js"),
                  }));
                  builder.onResolve({ filter: /^\/town\.webp$/ }, () => ({
                    path: "/district.webp",
                    external: true,
                  }));
                }
                if (hosted)
                  builder.onLoad({ filter: /Account\.jsx$/ }, ({ path }) => ({
                    loader: "jsx",
                    contents: readFileSync(path, "utf8").replace(
                      '<div className="account" aria-busy={busy}>',
                      '<div className="account" aria-busy={busy}><p>Temporary simulation · Use test details only. Accounts and bookings may reset.</p>',
                    ),
                  }));
                builder.onResolve({ filter: /^\.\/Artwork\.jsx$/ }, () => ({
                  path: join(root, "lab/v4/Artwork.jsx"),
                }));
              },
            },
          ]
        : [],
      write: false,
      outdir: "dist",
      nodePaths: [resolve("node_modules"), resolve("../node_modules")],
      minify: true,
      jsx: "automatic",
      external: ["/night.webp", "/road.webp", "/town.webp"],
      loader: { ".png": "dataurl" },
      format: "esm",
      splitting: !android,
      chunkNames: name + "-[hash]",
    });
    for (const file of output.outputFiles)
      add(
        file.path
          .split("/")
          .pop()
          .replace("main.", name + "."),
        file.contents,
      );
    for (const asset of ["road", "rescue"]) {
      const p = join(dir, "public", asset + ".webp");
      if (existsSync(p)) add(asset + ".webp", readFileSync(p));
    }
  } finally {
    if (commit) rmSync(dir, { recursive: true, force: true });
  }
}
for (let i = 0; i < 6; i++)
  add("car" + i + ".glb", readFileSync("lab/models/car" + i + ".glb"));
if (hosted !== "v4") {
  add("district.webp", readFileSync("lab/v5/district.webp"));
  add("night.webp", readFileSync("lab/v5/night.webp"));
  for (let i = 0; i < 6; i++)
    add("v5-car" + i + ".glb", readFileSync("lab/v5/models/car" + i + ".glb"));
}
for (const name of ["switch.js", "switch.css", "v4/town.webp", "v4/type.woff2"])
  if (existsSync("lab/" + name))
    add(name.split("/").pop(), readFileSync("lab/" + name));
if (!hosted || hosted === "v6") {
  add("v6-mark.png", readFileSync("lab/v6/v6-mark.png"));
  const worker = readFileSync("lab/v6/worker.js", "utf8");
  add("v6-worker.js", Buffer.from(worker.replaceAll("__HOSTED__", String(!!hosted))));
}
if (android) {
  android.packageShell(files);
  process.exit(0);
}
if (hosted) {
  await (await import("./vercel.js")).stage(files, hosted);
  process.exit(0);
}
if (process.argv.includes("--check")) {
  console.log("Compiled all UI versions");
  process.exit(0);
}
// Run from the stable workspace so all UIs share its original env, assets and SQLite file.
process.chdir(resolve(".."));
const { handle } = await import("../../app.js");
const port = Number(process.env.FUELSOS_PORT || 4174);
createServer((req, res) => {
  const url = new URL(req.url, "http://localhost");
  if (url.pathname === "/api/v6") return v6(req, res, port);
  const asset = files.get(url.pathname);
  if (
    asset &&
    (req.method === "GET" ||
      (req.method === "HEAD" && /^\/v[456]-/.test(url.pathname)))
  ) {
    const gzip = /\bgzip\b/.test(req.headers["accept-encoding"]);
    if (gzip) res.setHeader("Content-Encoding", "gzip");
    return res
      .writeHead(200, {
        "Content-Type": asset.type,
        "Cache-Control": "no-cache",
        Vary: "Accept-Encoding",
      })
      .end(gzip ? asset.gzip : asset.body);
  }
  if (url.pathname === "/" && req.method === "GET") {
    const version = url.searchParams.get("ui");
    const ui = Object.hasOwn(versions, version) ? version : "v3";
    const end = res.end.bind(res);
    res.end = (data) =>
      end(
        launchHTML(String(data), ui)
          .replace(
            "</head>",
            ui === "v6" ? '<link rel="icon" type="image/png" sizes="64x64" href="/v6-mark.png"></head>'
            : ui === "v4" || ui === "v5"
              ? '<link rel="icon" type="image/webp" href="' +
                  serviceIcons[0].url +
                  '"></head>'
              : "</head>",
          )
          .replaceAll("/main.", "/" + ui + ".")
          .replace(
            "</body>",
            '<link rel="stylesheet" href="/switch.css"><script type="module" src="/switch.js"></script></body>',
          ),
      );
    if (ui === "v6") {
      const set = res.setHeader.bind(res);
      res.setHeader = (name, value) =>
        set(
          name,
          name === "Content-Security-Policy"
            ? value + "; media-src 'self' blob:"
            : value,
        );
    }
    req.url = "/";
  }
  return handle(req, res);
}).listen(port, "127.0.0.1", () =>
  console.log("Preview http://127.0.0.1:" + port + "/?ui=v4"),
);
