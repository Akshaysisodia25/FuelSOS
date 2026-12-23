import { googleConfig } from "./google.js";
import { serve } from "./api.js";
import { readFile } from "node:fs/promises";
const types = {
  html: "text/html",
  css: "text/css",
  js: "text/javascript",
  webp: "image/webp",
};
export async function handle(req, res) {
  res.setHeader(
    "Content-Security-Policy",
    "default-src 'self'; script-src 'self' https://accounts.google.com/gsi/client https://maps.googleapis.com https://maps.gstatic.com; frame-src https://accounts.google.com https://www.google.com https://maps.google.com; connect-src 'self' https://accounts.google.com https://*.googleapis.com https://*.gstatic.com https://*.google.com; style-src 'self' 'unsafe-inline' https://accounts.google.com https://fonts.googleapis.com; font-src 'self' https://fonts.gstatic.com; img-src 'self' data: blob: https://*.googleapis.com https://*.gstatic.com https://*.google.com https://*.googleusercontent.com; worker-src 'self' blob:; object-src 'none'; frame-ancestors 'none'; base-uri 'none'",
  );
  res.setHeader("X-Content-Type-Options", "nosniff");
  res.setHeader("Cross-Origin-Opener-Policy", "same-origin-allow-popups");
  const path = req.url.split("?")[0];
  if (path === "/api/google/config" && req.method === "GET")
    return res
      .writeHead(200, {
        "Content-Type": "application/json",
        "Cache-Control": "no-store",
      })
      .end(JSON.stringify(googleConfig()));
  if (
    path.startsWith("/api/") &&
    path !== "/api/health" &&
    path !== "/api/dispatch"
  )
    return serve(req, res, path.slice(5));
  if (req.method !== "GET") return res.writeHead(405).end();
  if (path === "/api/health")
    return res
      .writeHead(200, { "Content-Type": "application/json" })
      .end(JSON.stringify({ simulation: true }));
  const file = path === "/" || path === "/preview.html" ? "/index.html" : path;
  const type = types[file.split(".").pop()];
  if (!type || !/^\/[\w-]+\.(html|css|js|webp)$/.test(file))
    return res.writeHead(404).end();
  try {
    const data = await readFile("dist" + file);
    res.writeHead(200, { "Content-Type": type }).end(data);
  } catch {
    res.writeHead(404).end();
  }
}
