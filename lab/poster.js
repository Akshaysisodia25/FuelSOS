import { GLTFExporter } from "three/examples/jsm/exporters/GLTFExporter.js";
import { town } from "./v4/town.js";
import { vehicle } from "./v4/models.js";
import { parked } from "./v4/layout.js";
import { writeFileSync } from "node:fs";
globalThis.FileReader = class {
  async readAsArrayBuffer(blob) {
    this.result = await blob.arrayBuffer();
    this.onloadend();
  }
};
const { world } = town();
for (const [kind, x, z, angle, k] of parked) {
  const car = vehicle(kind);
  car.scale.setScalar(k);
  car.position.set(x, Math.abs(x) > 2 && Math.abs(z) > 2 ? 0.14 : 0.06, z);
  car.rotation.y = angle;
  world.add(car);
}
writeFileSync(
  ".private/scene.glb",
  new Uint8Array(await new GLTFExporter().parseAsync(world, { binary: true })),
);
