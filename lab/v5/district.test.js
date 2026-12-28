import test from "node:test";
import assert from "node:assert/strict";
import { Scene, DirectionalLight } from "three";
import { town } from "./town.js";
import { readFileSync } from "node:fs";

test("city retains a continuous driving route, bounded meshes and road texture", () => {
  const { world, route } = town();
  assert.ok(route.getPointAt(0).distanceTo(route.getPointAt(1)) < 0.001);
  assert.ok(world.children.length < 65);
  assert.equal(world.children.filter((m) => m.material.map).length, 2);
  const triangles = world.children.reduce(
    (n, m) => n + m.geometry.attributes.position.count / 3,
    0,
  );
  assert.ok(triangles < 115000);
  const scene = new Scene();
  scene.add(new DirectionalLight(), world);
  assert.ok(scene.fog?.far > scene.fog?.near);
  const poster = readFileSync(new URL("./district.webp", import.meta.url));
  assert.equal(poster.toString("ascii", 8, 12), "WEBP");
});
