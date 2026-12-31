import { launchHTML } from "./v6/launch.js";
// Build an isolated temporary simulation. Never deploy the workspace itself.
import { build } from "esbuild";
import {
  readFileSync,
  mkdirSync,
  writeFileSync,
  mkdtempSync,
  copyFileSync,
} from "node:fs";
import { join } from "node:path";

export async function stage(files, version = "v4") {
  mkdirSync(".private", { recursive: true });
  const dir = mkdtempSync(".private/vercel-");
  const out = join(dir, "public");
  mkdirSync(out);
  mkdirSync(join(dir, "api"));
  const assets =
    version === "v6"
      ? /^\/(v6[.-]|v5-car\d\.glb$|v4-.*\.webp$|district\.webp$|night\.webp$|type\.woff2$)/
      : version === "v5"
      ? /^\/(v5[.-]|v4-.*\.webp$|district\.webp$|night\.webp$|type\.woff2$)/
      : /^\/(v4[.-]|car\d\.glb$|town\.webp$)/;
  for (const [path, asset] of files) {
    if (assets.test(path)) writeFileSync(join(out, path), asset.body);
  }
  for (const f of ["dist/leaflet.js", "LICENSE"])
    copyFileSync(
      "node_modules/leaflet/" + f,
      join(out, f === "LICENSE" ? "leaflet-license.txt" : "leaflet.js"),
    );
  const html = launchHTML(readFileSync("public/index.html", "utf8"), version)
    .replaceAll("/main.", "/" + version + ".")
    .replace("</head>", version === "v6"
      ? '<link rel="icon" type="image/png" sizes="64x64" href="/v6-mark.png"></head>'
      : '<link rel="icon" href="/v4-service0.webp"></head>');
  writeFileSync(join(out, "index.html"), html);
  writeFileSync(
    join(dir, "package.json"),
    JSON.stringify({
      private: true,
      type: "module",
      engines: { node: "24.x" },
    }),
  );
  writeFileSync(
    join(dir, "vercel.json"),
    JSON.stringify({
      outputDirectory: "public",
      rewrites: [{ source: "/api/:action*", destination: "/api/handler" }],
      headers: [
        {
          source: "/(.*)",
          headers: [
            { key: "X-Content-Type-Options", value: "nosniff" },
            { key: "X-Frame-Options", value: "DENY" },
            { key: "X-Robots-Tag", value: "noindex" },
            {
              key: "Referrer-Policy",
              value: "strict-origin-when-cross-origin",
            },
          ],
        },
      ],
    }),
  );
  await build({
    entryPoints: [version === "v6" ? "lab/v6/hosted.js" : "lab/hosted-api.js"],
    bundle: true,
    platform: "node",
    format: "esm",
    target: "node24",
    outfile: join(dir, "api/handler.js"),
    plugins: [
      {
        name: "hosted-transport",
        setup(builder) {
          builder.onLoad({ filter: /\/api\.js$/ }, ({ path }) => {
            const local = readFileSync(path, "utf8");
            const origin =
              /req\.headers\.origin ===\s*"http:\/\/127\.0\.0\.1:"[^;]+?"Invalid origin"/;
            if (!origin.test(local) || !local.includes("Path=/; HttpOnly"))
              throw Error("Check hosted origin and cookie handling");
            return {
              contents: local
                .replace(
                  origin,
                  'req.headers.origin === "https://" + req.headers.host, "Invalid origin"',
                )
                .replace("Path=/; HttpOnly", "Path=/; Secure; HttpOnly"),
            };
          });
        },
      },
    ],
  });
  console.log(dir);
}
