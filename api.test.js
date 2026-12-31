import test from "node:test";
import assert from "node:assert/strict";
import { createAPI } from "./api.js";
const credentials = (name, role = "customer") => ({
  email: name + "@example.test",
  password: "sample-only-password",
  role,
});
test("identity and garage isolation", (t) => {
  const api = createAPI(":memory:");
  t.after(api.close);
  const call = api.execute;
  assert.throws(() => call("register", credentials("test", "admin")));
  const a = call("register", credentials("a")).session;
  const b = call("register", credentials("b")).session;
  const vehicle = call("vehicle", { name: "Scooter" }, a).vehicles[0];
  assert.deepEqual(call("remove", { id: vehicle.id }, b).vehicles, []);
  assert.equal(call("state", {}, a).vehicles.length, 1);
  call("logout", {}, a);
  assert.throws(() => call("state", {}, a));
  assert.throws(() =>
    call("login", { ...credentials("a"), password: "wrong-password" }),
  );
  assert.ok(call("login", credentials("a")).session);
});
test("staff approval cannot be self-granted", (t) => {
  const api = createAPI(":memory:");
  t.after(api.close);
  const token = api.execute(
    "register",
    credentials("shop", "provider"),
  ).session;
  const profile = {
    name: "Sample shop",
    location: 0,
    rate: 20,
    service: 0,
    available: true,
    approved: true,
  };
  assert.equal(api.execute("profile", profile, token).user.approved, 0);
  assert.throws(() => api.execute("profile", { ...profile, rate: -1 }, token));
});
import { rank } from "./matching.js";
test("progressive matching filters, expands and ranks", () => {
  const trip = { service: 1, location: 0 };
  const providers = [0, 1, 2, 3, 4].map((location, id) => ({
    id,
    approved: id !== 0,
    enabled: 1,
    rating: 4,
    reliability: 0.95,
    profile: { location, rate: 15, service: 1, available: id !== 4 },
  }));
  const result = rank(providers, trip);
  assert.equal(result.radius, 5);
  assert.equal(result.offers.length, 3);
  assert.equal(result.offers[0].id, 2);
  assert.equal(rank(providers, { ...trip, service: 2 }).offers.length, 0);
  assert.equal(
    rank(
      providers.map((p) => ({ ...p, roadKm: 30 })),
      trip,
    ).offers.length,
    0,
  );
});
import { DatabaseSync } from "node:sqlite";
import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { randomUUID } from "node:crypto";
test("dispatch through OTP, review and refund", (t) => {
  const dir = mkdtempSync(join(tmpdir(), "fuel-"));
  const file = join(dir, "test.sqlite");
  const api = createAPI(file);
  const db = new DatabaseSync(file);
  t.after(() => {
    db.close();
    api.close();
    rmSync(dir, { recursive: true });
  });
  function account(role) {
    const token = api.execute("register", credentials(role, role)).session;
    return (action = "state", data = {}) => api.execute(action, data, token);
  }
  const client = account("customer"),
    shop = account("provider"),
    driver = account("partner");
  client("vehicle", { name: "Car" });
  shop("profile", {
    name: "Garage",
    location: 0,
    service: 1,
    rate: 12,
    available: true,
  });
  driver("profile", {
    name: "Driver",
    location: 0,
    business: 2,
    available: true,
  });
  db.exec("UPDATE users SET approved=1");
  const trip = {
    vehicle: 1,
    location: 1,
    service: 1,
    mode: "Standard",
    key: randomUUID(),
    provider: 2,
  };
  trip.total = client("search", trip).match.offers[0].total;
  assert.throws(() => client("book", { ...trip, total: 0 }));
  client("book", trip);
  assert.equal(client("book", trip).jobs.length, 1);
  const move = (actor, next, extra = {}) =>
    actor("transition", { id: 1, next, ...extra });
  assert.throws(() => move(driver, "accepted"));
  move(shop, "accepted");
  move(shop, "assigned", { partner: 3 });
  assert.throws(() => move(shop, "assigned", { partner: 3 }));
  assert.ok(move(driver, "travelling").jobs[0].position);
  assert.equal(move(driver, "arrived").jobs[0].code, undefined);
  const code = client().jobs[0].code;
  assert.ok(move(driver, "completed", { code: "bad" }).notice);
  move(driver, "completed", { code });
  client("review", { id: 1, stars: 5, text: "Great" });
  assert.throws(() => client("review", { id: 1, stars: 4, text: "Again" }));
  client("book", { ...trip, key: randomUUID() });
  assert.equal(
    move(client, "cancelled", { id: 2 }).jobs[0].payment,
    "simulated refund",
  );
});
test("admin controls verification and session revocation", (t) => {
  const dir = mkdtempSync(join(tmpdir(), "fuel-"));
  const file = join(dir, "test.sqlite");
  const api = createAPI(file);
  const db = new DatabaseSync(file);
  t.after(() => {
    db.close();
    api.close();
    rmSync(dir, { recursive: true });
  });
  const admin = api.execute("register", credentials("ops")).session;
  const shop = api.execute("register", credentials("shop", "provider")).session;
  db.exec("UPDATE users SET role='admin' WHERE id=1");
  api.execute(
    "profile",
    { name: "Demo", rate: 15, location: 1, service: 2 },
    shop,
  );
  const data = { operation: "verify", id: 2 };
  assert.throws(() => api.execute("manage", data, shop));
  assert.equal(api.execute("manage", data, admin).accounts[1].approved, 1);
  assert.equal(
    api.execute("manage", { ...data, operation: "disable" }, admin).audit[0]
      .action,
    "disable",
  );
  assert.throws(() => api.execute("state", {}, shop));
});
test("isolated demo dispatch advances and validates customer simulation code", (t) => {
  t.mock.timers.enable({ apis: ["Date"], now: 100000 });
  const api = createAPI(":memory:");
  t.after(api.close);
  const session = api.execute("register", credentials("demo")).session;
  const call = (action, data = {}) => api.execute(action, data, session);
  call("vehicle", { name: "Bike" });
  const trip = {
    vehicle: 1,
    service: 0,
    mode: "Urgent",
    location: 1,
    amount: 2,
    fuel: "Petrol",
    unit: "L",
  };
  const offer = call("search", trip).match.offers[0];
  assert.ok(offer.id < 0);
  call("book", {
    ...trip,
    key: randomUUID(),
    provider: offer.id,
    total: offer.total,
  });
  assert.equal(call("state").jobs[0].state, "travelling");
  t.mock.timers.tick(61000);
  const code = call("state").jobs[0].code;
  assert.match(code, /^[0-9]{6}$/);
  const data = { id: 1, next: "completed", code };
  assert.equal(call("transition", data).jobs[0].state, "completed");
  assert.throws(() => call("transition", data));
});
import { serve } from "./api.js";
import { Readable } from "node:stream";
test("HTTP adapter sets private cookie, enforces origin and revokes access", async (t) => {
  const db = createAPI(":memory:");
  t.after(db.close);
  async function post(
    action,
    data,
    cookie = "",
    origin = "http://127.0.0.1:4173",
  ) {
    const req = Readable.from([JSON.stringify(data)]);
    req.method = "POST";
    req.socket = { remoteAddress: "test" };
    req.headers = {
      cookie,
      origin,
      "content-type": "application/json",
      "x-fuelsos": "simulation",
    };
    const res = {
      setHeader(key, value) {
        this[key] = value;
      },
      writeHead(status) {
        this.status = status;
        return this;
      },
      end(body) {
        this.body = JSON.parse(body);
      },
    };
    await serve(req, res, action, db);
    return res;
  }
  const first = await post("register", credentials("web"));
  assert.equal(first.status, 200);
  assert.match(first["Set-Cookie"], /HttpOnly; SameSite=Strict/);
  const cookie = first["Set-Cookie"].split(";")[0];
  assert.equal((await post("unknown", {}, cookie)).status, 404);
  assert.equal((await post("state", {}, cookie)).body.user.role, "customer");
  assert.equal(
    (await post("state", {}, cookie, "https://example.test")).status,
    403,
  );
  await post("logout", {}, cookie);
  assert.equal((await post("state", {}, cookie)).status, 401);
});
