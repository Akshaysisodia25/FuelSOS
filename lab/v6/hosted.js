import base from "../hosted-api.js";
import { desk } from "./server.js";
import { infer } from "./logic.js";

// A separate, temporary simulation per warm function. Never invoke host
// executables or forward user input to a local model from the public demo.
const act = desk();
export default async function handler(req, res) {
  if (new URL(req.url, "https://localhost").pathname !== "/api/v6")
    return base(req, res);
  const send = (status, body) => res.writeHead(status, {
    "Content-Type": "application/json", "Cache-Control": "no-store",
  }).end(JSON.stringify({ ...body, simulation: true, temporary: true }));
  if (req.method !== "POST" ||
      req.headers.origin !== "https://" + req.headers.host ||
      req.headers["x-fuelsos"] !== "simulation" ||
      req.headers["content-type"] !== "application/json")
    return send(403, { error: "Invalid request" });
  try {
    let raw = "";
    req.setEncoding("utf8");
    for await (const chunk of req) {
      raw += chunk;
      if (raw.length > 8192) return send(413, { error: "Request too large" });
    }
    const d = JSON.parse(raw);
    if (d?.op === "diagnose" && typeof d.text === "string" &&
        d.text.trim() && d.text.length <= 1500)
      return send(200, { service: infer(d.text), source: "Keyword check" });
    if (typeof d?.op !== "string" || ["vision", "diagnose"].includes(d.op))
      return send(400, { error: "Use a short symptom description" });
    return send(200, act(d));
  } catch (e) {
    return send(400, { error: e instanceof SyntaxError ? "Invalid data" : e.message });
  }
}
