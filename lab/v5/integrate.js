import { readFileSync } from "node:fs";
// Keep the archived V4 source byte-for-byte intact. Fail the lab build if
// the shared component or renderer stops providing the integration points.
function insert(source, anchor, addition) {
  if (source.split(anchor).length !== 2)
    throw Error("Check V5 integration at " + anchor);
  return source.replace(anchor, addition);
}
export function themeHooks(builder) {
  builder.onLoad({ filter: /v4\/Experience\.jsx$/ }, ({ path }) => ({
    loader: "jsx",
    contents:
      'import {Theme} from "../v5/Theme.jsx";\n' +
      insert(
        readFileSync(path, "utf8"),
        '<div className="vAccount">',
        '<div className="vAccount"><Theme/>',
      ),
  }));
  builder.onLoad({ filter: /v4\/render\.js$/ }, ({ path }) => {
    let source = readFileSync(path, "utf8");
    source = insert(
      source,
      "if (garage) {",
      "const removeNight = installNight(scene,queue,garage);\nif (garage) {",
    );
    source = insert(
      source,
      "sun.shadow.dispose();",
      "removeNight(); sun.shadow.dispose();",
    );
    return {
      loader: "js",
      contents: 'import {installNight} from "../v5/night.js";\n' + source,
    };
  });
}
