import test from "node:test";
import assert from "node:assert/strict";
import * as T from "three";
import { installNight, poles } from "./night.js";
import { town } from "./town.js";
import { vehicle, kinds } from "./fleet.js";
import { readFileSync } from "node:fs";

test("night lights follow all vehicles, respect reduced motion and restore daylight", (t) => {
  const win = new EventTarget();
  let dark = false;
  globalThis.window = win;
  globalThis.document = { documentElement: { hasAttribute: () => dark } };
  globalThis.matchMedia = () => ({ matches: true });
  globalThis.cancelAnimationFrame = () => {};
  t.after(() => {
    for (const k of [
      "window",
      "document",
      "matchMedia",
      "cancelAnimationFrame",
    ])
      delete globalThis[k];
  });
  const scene = new T.Scene(),
    sun = new T.DirectionalLight();
  scene.add(sun, new T.HemisphereLight());
  let draws = 0;
  const dispose = installNight(scene, () => draws++, false);
  const { world } = town();
  scene.add(world);
  const lamps = world.children.at(-1);
  assert.equal(lamps.visible, false);
  assert.equal(poles.length, 8);
  dark = true;
  win.dispatchEvent(new Event("fuelsos-theme"));
  assert.equal(lamps.visible, true);
  assert.ok(sun.intensity < 1);
  for (const kind of kinds.keys()) {
    const car = vehicle(kind);
    car.userData.fleetKind = kind;
    scene.add(car);
    const fx = car.children.at(-1);
    assert.ok(fx.visible);
    assert.equal(
      fx.children.filter((m) => m.isMesh).length,
      kind === 2 ? 1 : 2,
    );
    assert.ok(fx.children.every((o) => o.material.opacity > 0));
    car.position.x += 5;
    assert.ok(fx.children[0].getWorldPosition(new T.Vector3()).x > 1);
    scene.remove(car);
    assert.equal(fx.parent, null);
  }
  dark = false;
  win.dispatchEvent(new Event("fuelsos-theme"));
  assert.equal(lamps.visible, false);
  assert.equal(sun.intensity, 2.54);
  dispose();
  const count = draws;
  win.dispatchEvent(new Event("fuelsos-theme"));
  assert.equal(draws, count);
  assert.equal(
    readFileSync(new URL("./night.webp", import.meta.url)).toString(
      "ascii",
      8,
      12,
    ),
    "WEBP",
  );
});
