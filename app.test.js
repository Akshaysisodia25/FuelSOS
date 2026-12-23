import test from "node:test";
import assert from "node:assert/strict";
import { handle } from "./app.js";
async function request(url, method = "GET") {
  const response = {
    setHeader() {},
    writeHead(status) {
      this.status = status;
      return this;
    },
    end(body) {
      this.body = body;
    },
  };
  await handle({ method, url }, response);
  return response;
}
test("simulation boundary", async () => {
  assert.deepEqual(JSON.parse((await request("/api/health")).body), {
    simulation: true,
  });
  assert.equal((await request("/api/dispatch", "POST")).status, 405);
  assert.equal((await request("/package.json")).status, 404);
  assert.equal((await request("/../server.js")).status, 404);
});
import { build } from "esbuild";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { services, estimate } from "./src/catalog.js";
import { unlinkSync } from "node:fs";
test("renders marketplace, catalogue, all service forms and provider entry", async (t) => {
  const outfile = "./.render-check.mjs";
  await build({
    entryPoints: ["src/App.jsx"],
    platform: "node",
    packages: "external",
    bundle: true,
    format: "esm",
    jsx: "automatic",
    outfile,
  });
  t.after(() => unlinkSync(outfile));
  const { default: App, Request, Provider, results } = await import(outfile);
  assert.deepEqual(results("puncture"), [2]);
  assert.deepEqual(results("EV assistance"), [6]);
  assert.deepEqual(results("jump start"), [3]);
  assert.deepEqual(results("unavailable service"), []);
  const html = renderToStaticMarkup(createElement(App));
  for (const label of [
    "Roadside help",
    "Search services",
    "Simulation only",
    "Nearby providers",
    "Emergency roadside assistance",
    "Partner with us",
    "My bookings",
    "How it works",
  ])
    assert.ok(html.includes(label), label);
  assert.match(renderToStaticMarkup(createElement(Provider)), /Business name/);
  for (const [initial, [name]] of services.entries()) {
    assert.ok(html.includes(name));
    const form = renderToStaticMarkup(createElement(Request, { initial }));
    assert.ok(form.includes("Estimate"));
    if (initial === 7) assert.ok(form.includes("112"));
  }
});
test("fuel budgets, litre presets, distance and invalid estimates", () => {
  assert.equal(estimate(0, 3, 2, "L", "Petrol").total, 334);
  assert.equal(estimate(0, 6, 5, "L", "Diesel").materials, 440);
  assert.equal(estimate(0, 9, 500, "₹", "Diesel").total, 734);
  for (let i = 1; i < services.length; i++)
    assert.equal(estimate(i, 3).total, services[i][2] + 45);
  for (const km of [-1, 21, NaN]) assert.throws(() => estimate(0, km));
});
