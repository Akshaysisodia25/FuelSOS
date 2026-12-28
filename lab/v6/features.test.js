import { test } from "node:test";
import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { desk, diagnose } from "./server.js";
import {
  checkPrice,
  infer,
  forecast,
  health,
  compare,
  trust,
  crews,
  itinerary,
  draft,
} from "./logic.js";
const start = {
  op: "create",
  location: 0,
  service: 3,
  vehicle: "Car",
  side: 1,
  part: 2,
  provider: -1,
};
test("V6 triage recognises bilingual issues and prioritises emergency guidance", async (t) => {
  assert.equal(infer("bike ka tyre puncture"), 2);
  assert.equal(infer("टायर पंक्चर"), 2);
  assert.equal(infer("चाबी खो गई"), 5);
  assert.equal(infer("engine noise"), 4);
  assert.equal(infer("no information"), -1);
  const original = global.fetch;
  t.after(() => (global.fetch = original));
  global.fetch = async () => ({ json: async () => ({ response: '{"id":2}' }) });
  assert.equal((await diagnose("start nahi ho rahi")).service, 3);
  assert.equal((await diagnose("flat tyre and injury")).service, 7);
  assert.equal((await diagnose("what is that rumbling?")).service, 2);
  global.fetch = async () => {
    throw Error();
  };
  assert.equal((await diagnose("clicking battery")).service, 3);
  await assert.rejects(diagnose(" "));
});
test("V6 highway routing, compatibility, inventory, and trust", () => {
  assert.equal(trust(crews[0]), 94);
  assert.equal(compare({ side: 0 })[0].id, -1);
  assert.equal(compare({ side: 2 })[0].id, -3);
  assert.equal(compare({ side: 1 }).find((o) => o.id === -2).toll, 35);
  assert.equal(compare(start).filter((o) => o.available).length, 2);
  assert.ok(compare({ ...start, vehicle: "SUV" }).every((o) => !o.available));
  assert.ok(compare({ ...start, service: 2 }).every((o) => !o.available));
});
test("V6 protection requires consent, isolates family permissions and rejects stale actions", () => {
  const run = desk(),
    { key } = run(start, 0);
  assert.throws(() => run({ key, op: "invite", rev: 0 }, 0));
  const { guest } = run({ key, op: "invite", rev: 0, consent: true }, 0);
  assert.ok(guest && guest !== key);
  assert.throws(() =>
    run({ key: guest, op: "invite", rev: 1, consent: true }, 0),
  );
  const paid = run({ key: guest, op: "approve", rev: 1 }, 0);
  assert.equal(paid.record.payer, "Family");
  assert.throws(() => run({ key, op: "approve", rev: 1 }, 0));
  run({ key: guest, op: "message", text: "Here", rev: 2 }, 2);
  assert.equal(run({ key, op: "read" }, 3).record.messages[0].text, "Here");
  assert.equal(run({ key, op: "late", rev: 3 }, 100).record.credit, 50);
  assert.equal(run({ key, op: "read" }, 46000).record.state, "Arrived");
  assert.throws(() => run({ key: guest, op: "finish", rev: 5 }, 46001));
  run({ key, op: "extra", reason: "valve", amount: 80, rev: 5 }, 46002);
  assert.throws(() => run({ key, op: "finish", rev: 6 }, 46002));
  assert.equal(
    run({ key: guest, op: "accept", rev: 6 }, 46003).record.extra,
    80,
  );
  run({ key, op: "revoke", rev: 7 }, 46004);
  assert.throws(() => run({ key: guest, op: "read" }, 46005));
  const tow = run({ key, op: "tow", rev: 8 }, 46006).record;
  assert.equal(tow.service, 1);
  assert.equal(tow.credit, 250);
  run({ key, op: "approve", rev: 9 }, 46007);
  run({ key, op: "read" }, 77000);
  assert.equal(
    run({ key, op: "finish", rev: 11 }, 77001).record.state,
    "Completed",
  );
  run({ key, op: "revisit", rev: 12 }, 77002);
  run({ key, op: "read" }, 108000);
  run({ key, op: "finish", rev: 14 }, 108001);
  assert.throws(() => run({ key, op: "revisit", rev: 15 }, 108001));
  assert.equal(
    run({ key, op: "dispute", rev: 15 }, 108001).record.state,
    "Dispute opened",
  );
  assert.throws(() => run({ key, op: "read" }, 3601000));
});
test("V6 last unit only reserved once, recovered after cancellation, expiry or exit", () => {
  const run = desk(),
    a = run(start, 0),
    b = run(start, 0);
  const reserve = (key) => run({ op: "approve", key, rev: 0 }, 1);
  reserve(a.key);
  assert.throws(() => reserve(b.key));
  const r = run({ op: "cancelProvider", key: a.key, rev: 1 }, 5);
  assert.equal(r.record.offer.id, -3);
  assert.equal(r.record.refunded, true);
  reserve(b.key);
  run({ op: "leave", key: b.key, rev: 1 }, 9);
  assert.equal(run({ op: "stock" }, 10).stock[0][2], 1);
  run({ op: "approve", key: a.key, rev: 2 }, 11);
  assert.equal(run({ op: "stock" }, 3600001).stock[2][2], 2);
});
test("V6 offline receipt retries, price validation, journey gaps and passport trends", () => {
  const run = desk(),
    msg = {
      op: "sync",
      key: randomUUID(),
      service: 1,
      location: 0,
      landmark: "station",
    };
  assert.deepEqual(run(msg), run(msg));
  assert.throws(() => run({ ...msg, location: 99 }));
  assert.match(draft(0, 1, "station"), /SIMULATION ONLY/);
  assert.equal(checkPrice(2, [500, 7500, 0]).flag, "Above range");
  assert.throws(() => checkPrice(1, [-1, 0, 0]));
  assert.equal(
    itinerary(2, 100).segments.find((s) => s.refuel).name,
    "Chandigarh",
  );
  assert.equal(itinerary(2, 100).gaps, 2);
  const log = [
    { type: "Battery", volts: 12.6, date: "2026-01-01" },
    { type: "Battery", volts: 12.2, date: "2026-01-20", due: "2026-02-01" },
  ];
  assert.match(forecast(log), /11.91/);
  assert.equal(health(log, new Date("2026-02-02")).length, 3);
});
