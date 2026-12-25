import { createAPI, serve } from "../api.js";

// The public demo is intentionally isolated from the local SQLite file.
const demo = createAPI(":memory:");
export default async function handler(req, res) {
  const path = new URL(req.url, "https://localhost").pathname;
  const action = path.slice("/api/".length);
  if (action === "google/config" || action === "health") {
    return res
      .writeHead(200, {
        "Content-Type": "application/json",
        "Cache-Control": "no-store",
      })
      .end(JSON.stringify({ simulation: true, temporary: true }));
  }
  return serve(req, res, action, demo);
}
