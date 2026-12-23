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
    "default-src 'self'; object-src 'none'; frame-ancestors 'none'; base-uri 'none'",
  );
  res.setHeader("X-Content-Type-Options", "nosniff");
  const path = req.url.split("?")[0];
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
