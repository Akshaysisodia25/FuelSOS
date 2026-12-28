import * as T from "three";
import { GLTFLoader as BaseLoader } from "three/examples/jsm/loaders/GLTFLoader.js";

// A shared, generated reflection environment adds a sky line and broad softboxes
// to vehicle surfaces without altering the city's light rig or requiring an HDR.
let reflections;
function sky() {
  const w = 256,
    h = 128,
    data = new Uint8Array(w * h * 4);
  for (let y = 0; y < h; y++)
    for (let x = 0; x < w; x++) {
      const t = y / h,
        i = 4 * (y * w + x);
      const sky = t > 0.51,
        stripe =
          t > 0.6 &&
          t < 0.82 &&
          ((x > 18 && x < 59) || (x > 123 && x < 153) || (x > 202 && x < 217));
      const v = stripe ? 255 : sky ? 210 - (t - 0.51) * 242 : t > 0.4 ? 44 : 83;
      data.set(
        [v * 0.91, v * 0.97, Math.min(255, v * (sky ? 1.17 : 1)), 255],
        i,
      );
    }
  const texture = new T.DataTexture(data, w, h);
  texture.mapping = T.EquirectangularReflectionMapping;
  texture.magFilter = texture.minFilter = T.LinearFilter;
  texture.needsUpdate = true;
  return texture;
}
export class GLTFLoader extends BaseLoader {
  async loadAsync(url, progress) {
    const model = await super.loadAsync(
      url.replace(/^\/car(\d+)\.glb$/, "/v5-car$1.glb"),
      progress,
    );
    reflections ??= sky();
    model.scene.userData.fleetKind = Number(url.match(/car(\d+)\.glb$/)[1]);
    model.scene.traverse((m) => {
      if (!m.isMesh) return;
      m.material.envMap = reflections;
      m.material.envMapIntensity =
        m.material.color.getHex() === 0x1d3545 ? 1.45 : 0.68;
    });
    return model;
  }
}
