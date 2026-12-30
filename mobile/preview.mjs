import { Buffer } from "node:buffer";
// Browser-only development preview. Never expose the repository or proxy user requests.
import { createServer } from "node:http";
import { readFile } from "node:fs/promises";
import { resolve, sep, extname } from "node:path";
import { v6 } from "../lab/v6/server.js";
import { createAPI, serve } from "../api.js";
const db = createAPI(":memory:");
const root = resolve("web-build"),
  port = Number(process.env.PORT || 4207);
createServer(async (req, res) => {
  try {
    if (/^\/api\/(login|register|logout|state|vehicle|remove|search|book|transition|dispute|review)$/.test(req.url))
      return serve(req, res, req.url.slice(5), db);
    if (req.url === "/api/v6" && req.method === "POST") {
      const chunks = [];
      for await (const chunk of req) {
        chunks.push(chunk);
        if (Buffer.concat(chunks).length > 8192)
          return res.writeHead(413).end();
      }
      const data = JSON.parse(Buffer.concat(chunks));
      if (["vision","diagnose"].includes(data.op))
        return res.writeHead(400).end();
      const { Readable } = await import("node:stream");
      return v6(
        Object.assign(Readable.from(chunks), {
          method: "POST",
          headers: req.headers,
        }),
        res,
        port,
      );
    }
    const file = resolve(
      root,
      "." +
        (req.url === "/"
          ? "/index.html"
          : new URL(req.url, "http://localhost").pathname),
    );
    if (!file.startsWith(root + sep) || req.method !== "GET") throw Error();
    const bytes = await readFile(file);
    res.setHeader(
      "Content-Type",
      {
        ".html": "text/html",
        ".js": "text/javascript",
        ".css": "text/css",
        ".mp4": "video/mp4",
        ".webp": "image/webp",
        ".png": "image/png",
      }[extname(file)] || "application/octet-stream",
    );
    res.end(bytes);
  } catch {
    res.writeHead(404).end();
  }
}).listen(port, "127.0.0.1", () => console.log("http://127.0.0.1:" + port));
