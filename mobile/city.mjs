import { execFileSync } from "node:child_process";
import { build } from "esbuild";
import { readFileSync, writeFileSync } from "node:fs";
import { resolve } from "node:path";
import { themeHooks } from "../lab/v5/integrate.js";
process.chdir(resolve(import.meta.dirname, ".."));
const models = Array.from({ length: 6 }, (_, i) =>
  readFileSync("lab/v5/models/car" + i + ".glb").toString("base64"),
);
const output = await build({
  absWorkingDir:process.cwd(),
  entryPoints: ["mobile/world.js"],
  write: false,
  bundle: true,
  minify: true,
  legalComments: "none",
  plugins: [
    {
      name: "android-city",
      setup(b) {
        themeHooks(b);
        b.onResolve({ filter: /^\.\/town\.js$/ }, () => ({
          path: resolve("lab/v5/town.js"),
        }));
        b.onResolve({ filter: /GLTFLoader\.js$/ }, (args) =>
          args.importer.endsWith("/v4/render.js")
            ? { path: resolve("lab/v5/loader.js") }
            : undefined,
        );
        b.onLoad({ filter: /v5\/loader\.js$/ }, ({ path }) => {
          const src = readFileSync(path, "utf8").replace(
            /await super\.loadAsync\([\s\S]+?\n    \);/,
            'await this.parseAsync(Uint8Array.from(atob(models[Number(url[4])]),x=>x.charCodeAt(0)).buffer,"");',
          );
          if (src.includes("super.loadAsync"))
            throw Error("Model loader changed");
          return {
            contents: "const models=" + JSON.stringify(models) + ";" + src,
          };
        });
      },
    },
  ],
});
const page = `<!doctype html><meta name="viewport" content="width=device-width,initial-scale=1"><style>
*{box-sizing:border-box}main{position:relative}html,body,canvas,main{display:block;width:100%;height:100%;margin:0;overflow:hidden}canvas{touch-action:none}body{background:#f4efdf}button{background:#fff;border:0;border-radius:12px;color:#202123;font:bold 14px sans-serif;padding:10px;box-shadow:0 3px 9px #22180528}
.stopPin{position:absolute;transform:translate(-50%,-100%);border-radius:9px;padding:7px;font-size:11px;border-bottom:3px solid #fa620d}
nav{position:absolute;bottom:10px;right:10px;display:flex;gap:5px}nav button{min-width:38px}
[data-night] body{background:#131823}[data-night] button{background:#242c36;color:#fff}
</style><body><main><canvas></canvas></main><div class="vPanel"></div><nav><button id="light">Night</button><button id="minus" aria-label="Zoom out">−</button><button id="plus" aria-label="Zoom in">+</button><button id="reset">Reset</button></nav><script>${output.outputFiles[0].text.replaceAll("</script", "<\\/script")}</script></body>`;
writeFileSync(
  "mobile/shared/world.js",
  "export default " + JSON.stringify(page),
);

execFileSync(process.execPath, ["lab/preview.js", "--android-v6"], {stdio:"inherit"});
