import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { town } from "./v4/town.js";
import { stops, types } from "./v4/layout.js";
import { services } from "../src/catalog.js";
import { execFileSync } from "node:child_process";
test("all six GLBs have valid headers and mesh data", () => {
  for (let i = 0; i <= types.length; i++) {
    const buffer = readFileSync(
      new URL("./models/car" + i + ".glb", import.meta.url),
    );
    assert.equal(buffer.toString("ascii", 0, 4), "glTF");
    assert.equal(buffer.readUInt32LE(4), 2);
    assert.equal(buffer.readUInt32LE(8), buffer.length);
    const model = JSON.parse(
      buffer.toString("utf8", 20, 20 + buffer.readUInt32LE(12)),
    );
    assert.ok(model.meshes.length >= 4);
  }
});
test("town has bounded batches, service targets and a continuous driving loop", () => {
  const { world, route } = town();
  assert.ok(world.children.length < 80);
  assert.deepEqual(
    stops.map((s) => services[s[3]][0]),
    [
      "Fuel delivery",
      "Mechanical breakdown",
      "EV assistance",
      "Vehicle towing",
    ],
  );
  assert.ok(route.getPointAt(0).distanceTo(route.getPointAt(1)) < 0.01);
});
test("archived interfaces and experimental entry compile", () => {
  const dir = new URL("../", import.meta.url);
  const output = execFileSync(process.execPath, ["lab/preview.js", "--check"], {
    cwd: dir,
    encoding: "utf8",
  });
  assert.match(output, /Compiled all UI versions/);
});
