import test from "node:test";
import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { copyFileSync, mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { DatabaseSync } from "node:sqlite";
import {
  Worker,
  isMainThread,
  workerData,
  parentPort,
} from "node:worker_threads";
import { once } from "node:events";
import { createAPI } from "./api.js";

if (!isMainThread) {
  const { file, token, partner, gate, delay } = workerData;
  const api = createAPI(file);
  parentPort.postMessage("ready");
  Atomics.wait(gate, 0, 0, 5000);
  if (delay) Atomics.wait(gate, 0, 1, delay);
  try {
    api.execute("transition", { id: 1, next: "assigned", partner }, token);
    parentPort.postMessage({ partner, status: 200 });
  } catch (error) {
    if (error.status !== 409) throw error;
    parentPort.postMessage({ partner, status: error.status });
  } finally {
    api.close();
  }
} else {
  test(
    "F07 assignment is atomic under competing writes and failed audit inserts",
    { timeout: 20000 },
    async (t) => {
      const dir = mkdtempSync(join(tmpdir(), "fuelsos-trial-"));
      const file = join(dir, "demo.sqlite");
      const api = createAPI(file),
        db = new DatabaseSync(file);
      t.after(() => {
        db.close();
        api.close();
        rmSync(dir, { recursive: true });
      });
      function register(role) {
        return api.execute("register", {
          role,
          email: randomUUID() + "@example.test",
          password: randomUUID(),
        }).session;
      }
      const owner = register("customer"),
        provider = register("provider");
      api.execute("vehicle", { name: "Test car" }, owner);
      api.execute(
        "profile",
        {
          name: "Simulated workshop",
          service: 1,
          location: 0,
          rate: 12,
          available: true,
        },
        provider,
      );
      for (const name of ["Demo A", "Demo B"])
        api.execute(
          "profile",
          { name, location: 0, business: 2, available: true },
          register("partner"),
        );
      db.exec("UPDATE users SET approved=1");
      const trip = { vehicle: 1, service: 1, location: 0, mode: "Standard" };
      const offer = api.execute("search", trip, owner).match.offers[0];
      api.execute(
        "book",
        { ...trip, key: randomUUID(), provider: offer.id, total: offer.total },
        owner,
      );
      api.execute("transition", { id: 1, next: "accepted" }, provider);
      const job = () =>
        db.prepare("SELECT state,partner,details FROM jobs WHERE id=1").get();
      const events = () =>
        db
          .prepare("SELECT actor,target FROM audit WHERE action='assigned'")
          .all();
      const before = job();
      db.exec(
        "CREATE TRIGGER fail_audit BEFORE INSERT ON audit BEGIN SELECT RAISE(ABORT,'trial failure'); END",
      );
      assert.throws(
        () =>
          api.execute(
            "transition",
            { id: 1, next: "assigned", partner: 3 },
            provider,
          ),
        /trial failure/,
      );
      assert.deepEqual(job(), before);
      assert.equal(events().length, 0);
      db.exec("DROP TRIGGER fail_audit");
      for (const delays of [
        [0, 0],
        [10, 0],
        [0, 10],
      ]) {
        // Reset only the synthetic job in this disposable test database.
        db.prepare(
          "UPDATE jobs SET state='accepted',partner=NULL,details=? WHERE id=1",
        ).run(before.details);
        db.exec("DELETE FROM audit WHERE action='assigned'");
        const gate = new Int32Array(new SharedArrayBuffer(4));
        const workers = delays.map(
          (delay, i) =>
            new Worker(new URL(import.meta.url), {
              workerData: {
                file,
                token: provider,
                partner: 3 + i,
                gate,
                delay,
              },
            }),
        );
        try {
          await Promise.all(workers.map((w) => once(w, "message")));
          const outcomes = workers.map((w) =>
            once(w, "message").then(([data]) => data),
          );
          Atomics.store(gate, 0, 1);
          Atomics.notify(gate, 0);
          const results = await Promise.all(outcomes);
          assert.deepEqual(results.map((x) => x.status).sort(), [200, 409]);
          assert.equal(job().state, "assigned");
          assert.equal(
            job().partner,
            results.find((x) => x.status === 200).partner,
          );
          assert.deepEqual(
            events().map((x) => [x.actor, x.target]),
            [[2, 1]],
          );
          t.diagnostic(
            JSON.stringify({
              delays,
              results,
              partner: job().partner,
              events: events().length,
            }),
          );
        } finally {
          await Promise.all(workers.map((w) => w.terminate()));
        }
      }
    },
  );
}

if (isMainThread) {
  test("F06 and Q05 retain scheduled jobs across restart, restore and replay", (t) => {
    const dir = mkdtempSync(join(tmpdir(), "fuel-restore-"));
    const original = join(dir, "original.sqlite");
    const backup = join(dir, "restored.sqlite");
    let api;
    t.after(() => {
      api?.close();
      rmSync(dir, { recursive: true });
    });
    api = createAPI(original);
    const token = api.execute("register", {
      email: "restore@example.test",
      password: randomUUID(),
      role: "customer",
    }).session;
    const call = (action, data = {}) => api.execute(action, data, token);
    call("vehicle", { name: "Test car" });
    const trip = {
      vehicle: 1,
      mode: "Scheduled",
      service: 1,
      location: 0,
      time: Date.now() + 3600000,
    };
    const offer = call("search", trip).match.offers[0];
    let request;
    for (let i = 0; i < 10; i++) {
      request = {
        ...trip,
        total: offer.total,
        provider: offer.id,
        key: randomUUID(),
      };
      call("book", request);
    }
    const expected = call("state").jobs;
    assert.equal(expected.length, 10);
    api.close();
    api = undefined;
    copyFileSync(original, backup);
    for (const path of [original, backup]) {
      api = createAPI(path);
      assert.deepEqual(call("state").jobs, expected);
      assert.deepEqual(call("book", request).jobs, expected);
      api.close();
      api = undefined;
    }
  });
}
