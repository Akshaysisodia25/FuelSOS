import test from "node:test";
import assert from "node:assert/strict";
import { generateKeyPair, SignJWT } from "jose";
import { verifyGoogle, issueNonce } from "./google.js";
import { createAPI } from "./api.js";
import { randomUUID } from "node:crypto";
const identity = { email: "driver@example.test", subject: "simulated-id" };
test("Google proof binds a verified email to this client and a single browser challenge", async () => {
  const { privateKey, publicKey } = await generateKeyPair("RS256");
  const client = "test-client";
  for (const override of [
    {},
    { email_verified: false },
    { aud: "other" },
    { nonce: "other" },
    { iss: "other" },
    { exp: 1 },
  ]) {
    let cookie;
    const nonce = issueNonce({
      setHeader: (_, value) => (cookie = value.split(";")[0]),
    });
    const token = await new SignJWT({
      nonce,
      email: identity.email,
      email_verified: true,
      sub: identity.subject,
      iss: "https://accounts.google.com",
      aud: client,
      exp: Math.floor(Date.now() / 1000) + 60,
      ...override,
    })
      .setProtectedHeader({ alg: "RS256" })
      .setIssuedAt()
      .sign(privateKey);
    const proof = () => verifyGoogle(token, cookie, client, publicKey);
    if (Object.keys(override).length) await assert.rejects(proof());
    else assert.deepEqual(await proof(), identity);
    await assert.rejects(proof());
  }
});
test("Google registration, password collision, explicit link, rotation and role isolation", (t) => {
  const api = createAPI(":memory:");
  t.after(api.close);
  const call = api.execute;
  assert.throws(() => call("google", identity));
  assert.throws(() => call("google", { role: "admin" }, "", identity));
  const local = call("register", {
    email: identity.email,
    password: "simulation-only",
    role: "partner",
  }).session;
  assert.throws(() => call("google", {}, "", identity));
  assert.throws(() =>
    call("google", { link: true }, local, {
      ...identity,
      email: "other@example.test",
    }),
  );
  const linked = call("google", { link: true }, local, identity).session;
  assert.throws(() => call("state", {}, local));
  assert.equal(call("state", {}, linked).user.googleLinked, true);
  const session = call("google", { role: "admin" }, "", identity).session;
  assert.equal(call("state", {}, session).user.role, "partner");
  const email = "another@example.test";
  const fresh = call("google", {}, "", { subject: "second", email }).session;
  assert.equal(call("state", {}, fresh).user.role, "customer");
  assert.throws(
    () => call("login", { email, password: "simulation-only" }),
    /Invalid credentials/,
  );
});
test("custom pickup drives matching and simulation history within the pilot", (t) => {
  const api = createAPI(":memory:");
  t.after(api.close);
  const token = api.execute("google", {}, "", identity).session;
  const call = (a, d) => api.execute(a, d, token);
  call("vehicle", { name: "Car" });
  const trip = { service: 1, mode: "Standard", location: 0, vehicle: 1 };
  const point = ["Dropped pin", 30.14, 77.289];
  for (const invalid of [
    ["Remote", 20, 77],
    ["Bad", "30.14", 77.289],
    ["Wrong area", 30.168, 77.301],
  ])
    assert.throws(() => call("search", { ...trip, point: invalid }));
  const offer = call("search", { ...trip, point }).match.offers[0];
  assert.notEqual(
    offer.km,
    call("search", trip).match.offers.find((o) => o.id === offer.id).km,
  );
  const job = call("book", {
    ...trip,
    point,
    provider: offer.id,
    total: offer.total,
    key: randomUUID(),
  }).jobs[0];
  assert.deepEqual(job.point, point);
});
