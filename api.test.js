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
