import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { Box3 } from "three";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";
import { kinds, vehicle } from "./fleet.js";

test("V5 fleet loads at street scale with grounded wheels and separate materials", async () => {
  let size = 0,
    original = 0;
  for (const [i, name] of kinds.entries()) {
    const bytes = readFileSync(
      new URL("./models/car" + i + ".glb", import.meta.url),
    );
    size += bytes.length;
    original += readFileSync(
      new URL("../models/car" + i + ".glb", import.meta.url),
    ).length;
    const { scene } = await new GLTFLoader().parseAsync(
      Uint8Array.from(bytes).buffer,
      "",
    );
    const bounds = new Box3().setFromObject(scene);
    const generated = new Box3().setFromObject(vehicle(i));
    assert.ok(
      generated.min.distanceTo(bounds.min) < 0.0001 &&
        generated.max.distanceTo(bounds.max) < 0.0001,
      name,
    );
    assert.ok(Math.abs(bounds.min.y) < 0.005 && bounds.max.y < 3.1, name);
    const materials = new Set();
    scene.traverse((m) => {
      if (!m.isMesh) return;
      assert.ok(m.geometry.index && m.geometry.attributes.normal);
      materials.add(m.material.roughness);
    });
    assert.ok(materials.size >= 4, name);
  }
  assert.ok(size < original);
});
