import { GLTFExporter } from "three/examples/jsm/exporters/GLTFExporter.js";
import { vehicle, kinds } from "./v4/models.js";
import { writeFileSync, mkdirSync } from "node:fs";
globalThis.FileReader = class {
  async readAsArrayBuffer(blob) {
    this.result = await blob.arrayBuffer();
    this.onloadend();
  }
};
mkdirSync("lab/models", { recursive: true });
for (const i of kinds.keys()) {
  const model = vehicle(i);
  const data = await new GLTFExporter().parseAsync(model, { binary: true });
  writeFileSync("lab/models/car" + i + ".glb", new Uint8Array(data));
}
