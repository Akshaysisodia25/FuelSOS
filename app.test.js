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
test("illustrated services, projected markers and tracking endpoints", async (t) => {
  const outfile = "./.discovery-check.mjs";
  await build({
    stdin: {
      contents:
        'export * from "./src/Discovery.jsx";export * from "./src/Booking.jsx"',
      resolveDir: process.cwd(),
    },
    bundle: true,
    platform: "node",
    format: "esm",
    jsx: "automatic",
    packages: "external",
    outfile,
  });
  t.after(() => unlinkSync(outfile));
  const { Booking, project, routePosition, LocalMap, Tracking } = await import(
    outfile
  );
  const { demoOffers } = await import("./matching.js");
  for (let pickup = 0; pickup < 5; pickup++) {
    const point = project(pickup);
    assert.ok(point.every((v) => v > 0 && v < 100));
    const { offers } = demoOffers({ location: pickup, service: 1 });
    const map = renderToStaticMarkup(
      createElement(LocalMap, { pickup, offers, active: offers[0].id }),
    );
    assert.equal(map.match(/aria-pressed="true"/g).length, 1);
    assert.equal(map.match(/class="pin"/g).length, offers.length);
  }
  assert.deepEqual(routePosition(-1), [12, 76]);
  assert.deepEqual(routePosition(0.5), [46, 70]);
  assert.deepEqual(routePosition(2), [87, 22]);
  const tracking = renderToStaticMarkup(
    createElement(Tracking, {
      job: { state: "arrived", origin: 1, location: 0 },
    }),
  );
  assert.match(tracking, /Arrived/);
  for (let initial = 0; initial < services.length; initial++) {
    const form = renderToStaticMarkup(
      createElement(Booking, {
        state: { vehicles: [] },
        initial,
        pickup: 0,
        timing: "Standard",
      }),
    );
    assert.match(form, /Step 1 of 6/);
    assert.ok(form.includes("service" + initial + ".webp"));
    if (initial === 0) assert.match(form, /Increase amount/);
    if (initial === 7) assert.match(form, /112/);
    if (initial === 8) assert.match(form, /datetime-local/);
  }
});

test("Maps use local Leaflet and OSM without a Google Maps key", async () => {
  const config = JSON.parse((await request("/api/google/config")).body);
  assert.deepEqual(Object.keys(config), ["clientId"]);
  const headers = {};
  await handle(
    { method: "GET", url: "/api/google/config" },
    {
      setHeader(name, value) {
        headers[name] = value;
      },
      writeHead() {
        return this;
      },
      end() {},
    },
  );
  const policy = headers["Content-Security-Policy"];
  assert.match(policy, /img-src [^;]*https:\/\/tile\.openstreetmap\.org/);
  assert.doesNotMatch(policy, /maps\.google/);
  assert.match(policy, /accounts\.google\.com\/gsi\/client/);
});
