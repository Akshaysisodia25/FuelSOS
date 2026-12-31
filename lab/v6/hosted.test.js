import { test } from "node:test";
import assert from "node:assert/strict";
import { Readable } from "node:stream";
import handler from "./hosted.js";
import { launchHTML } from "./launch.js";
import { readFileSync } from "node:fs";

test("hosted Copilot limits simulation commands and never runs local OCR", async () => {
  async function call(data, origin = "https://demo.invalid") {
    const req = Object.assign(Readable.from([JSON.stringify(data)]), {
      url: "/api/v6", method: "POST",
      headers: { host: "demo.invalid", origin, "content-type": "application/json", "x-fuelsos": "simulation" },
    });
    const res = {
      writeHead(status) { this.status = status; return this; },
      end(body) { this.body = JSON.parse(body); },
    };
    await handler(req, res);
    return res;
  }
  assert.equal((await call({ op: "stock" }, "https://other.invalid")).status, 403);
  assert.equal((await call({ op: "vision" })).status, 400);
  assert.equal((await call({ op: "message", text: "x".repeat(8200) })).status, 413);
  const result = await call({ op: "diagnose", text: "flat tyre" });
  assert.equal(result.status, 200);
  assert.deepEqual(result.body, { service: 2, source: "Keyword check", temporary: true, simulation: true });
});

test("V6 alone suppresses interim loading copy before its logo mounts", () => {
  const html = readFileSync("public/index.html", "utf8");
  assert.match(launchHTML(html, "v6"), /<div id="root"><\/div><noscript>/);
  assert.equal(launchHTML(html, "v5"), html);
});
