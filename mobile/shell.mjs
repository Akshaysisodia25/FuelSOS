import { Buffer } from "node:buffer";
// Compile the same V6 entry point as Vercel. Only the packaged app gets these adapters.
import { readFileSync, writeFileSync } from "node:fs";
function replace(file, from, to) {
  if (!file.includes(from)) throw Error("Mobile integration changed: " + from);
  return file.replace(from, to);
}
export function configure(b) {
  function adapt(filter, transform) {
    b.onLoad({ filter }, ({ path }) => ({
      loader: "jsx",
      contents: transform(readFileSync(path, "utf8")),
    }));
  }
  adapt(/v6\/Intro\.jsx$/, (s) =>
    replace(s, s.slice(s.indexOf("export function Intro(")), "export function Intro() { return null; }"),
  );
  adapt(/src\/App\.jsx$/, (s) =>
    replace(
      s,
      '{panel === "estimate" && estimate ? (',
      `{(panel === "account" || panel === "orders") && <div style={{display:"flex", gap:12, paddingBlock:10}}>
      <button type="button" className="place" onClick={()=>window.deviceAction("history")}>Device history</button>
      <button type="button" className="place" onClick={()=>window.deviceAction("account")}>Android alerts</button>
    </div>}
    {panel === "estimate" && estimate ? (`,
    ),
  );
  adapt(/src\/Account\.jsx$/, (s) =>
    replace(
      s,
      "let result = await request(action, data);",
      "let result = await request(action, data); window.onAccountRide(action,data.id,result);",
    ),
  );
  adapt(/src\/Pickup\.jsx$/, (s) =>
    s.replaceAll("navigator.geolocation", "window.deviceGPS"),
  );
  adapt(/src\/StreetMap\.jsx$/, (s) =>
    replace(
      s,
      "if (!library)",
      "if (window.L) return Promise.resolve(window.L); if (!library)",
    ),
  );
  adapt(/v6\/client\.js$/, (s) =>
    replace(s, 'if ("serviceWorker" in navigator)', "if (false)"),
  );
  adapt(/v6\/Case\.jsx$/, (s) =>
    replace(
      replace(
        s,
        "      receive(r);\n      tick(Date.now());",
        "      receive(r);\n      window.onRide(op,r.record);\n      tick(Date.now());",
      ),
      'await api("leave", { key: active, rev: c.rev });',
      'await api("leave", { key: active, rev: c.rev }); if(c.state!=="Completed") window.onRide("leave",c);',
    ),
  );
  adapt(/v5\/loader\.js$/, (s) => {
    const code = s.replace(
      /await super\.loadAsync\([\s\S]+?\n    \);/,
      'await this.parseAsync(Uint8Array.from(atob(window.fleet[Number(url[4])]),x=>x.charCodeAt(0)).buffer,"");',
    );
    if (code.includes("super.loadAsync")) throw Error("Vehicle loader changed");
    return code;
  });
}
export function packageShell(files) {
  const data = (path) => files.get("/" + path).body.toString("base64");
  const css = Buffer.from(files.get("/v6.css").body)
    .toString()
    .replace(
      /\/(district|night)\.webp/g,
      (_, name) => "data:image/webp;base64," + data(name + ".webp"),
    );
  const cars = Array.from({ length: 6 }, (_, i) => data("v5-car" + i + ".glb"));
  const script = (s) =>
    "<script>" + s.replaceAll("</script", "<\\/script") + "</script>";
  const page =
    '<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><style>' +
    css +
    '</style></head><body><div id="root"></div>' +
    script("window.fleet=" + JSON.stringify(cars) + ";") +
    script(readFileSync("mobile/bridge.js", "utf8")) +
    script(readFileSync("node_modules/leaflet/dist/leaflet.js", "utf8")) +
    '<script type="module">' +
    Buffer.from(files.get("/v6.js").body)
      .toString()
      .replaceAll("</script", "<\\/script") +
    "</script></body></html>";
  writeFileSync(
    "mobile/shared/shell.js",
    "export default " + JSON.stringify(page),
  );
}
