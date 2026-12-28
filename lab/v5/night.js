import * as T from "three";
const windows = new Map([
  [0x527886, 0xffb968],
  [0x344c56, 0xffdb97],
  [0xc6af8e, 0xff9f47],
  [0x567478, 0x73efe4],
  [0xe43613, 0xff2713],
  [0x25d69a, 0x22ffc4],
  [0x88dfca, 0x8fffe6],
]);
const lights = new Map([
  [0xfffdf0, 0xfffbe4],
  [0xde2016, 0xff1205],
  [0xffad1c, 0xff9709],
]);
export const poles = [];
for (const x of [-7.64, -2.19, 2.19, 7.64])
  for (const z of [-1.5, 1.5]) poles.push([x, z]);

// Bake the stationary light footprints once. A single texture lookup avoids
// evaluating a bank of spot lights for every pixel of every frame.
function streetMap() {
  const n = 256,
    pixels = new Uint8Array(n * n * 4);
  function pool(x, z, r, rgb) {
    const u = 128 + x * 8,
      v = 128 + z * 8,
      k = r * 8;
    for (let i = Math.floor(u - k); i <= u + k; i++)
      for (let j = Math.floor(v - k); j <= v + k; j++) {
        const t =
          Math.max(0, 1 - ((i - u) ** 2 + (j - v) ** 2) / (k * k)) ** 2.6;
        const off = (j * n + i) * 4;
        for (let c = 0; c < 3; c++)
          pixels[off + c] = Math.min(255, pixels[off + c] + rgb[c] * t);
        pixels[off + 3] = 255;
      }
  }
  for (const [x, z] of poles) pool(x, z, 2.56, [255, 128, 35]);
  for (const s of [-1, 1]) {
    pool(-5 + s * 1.45, 3.9, 2.56, [244, 163, 87]);
    pool(5 + s * 1.2, -3.27, 2.25, [185, 102, 48]);
    pool(-5 + s * 1.4, -4.4, 2.34, [39, 161, 163]);
    for (let i = -2; i <= 2; i++)
      if (i) pool(i * 4.3, s * 11.9, 2.45, [100, 56, 20]);
  }
  const map = new T.DataTexture(pixels, n, n);
  map.minFilter = map.magFilter = T.LinearFilter;
  map.needsUpdate = true;
  return map;
}
function illuminate(shader, amount, lightMap) {
  shader.uniforms.nightAmount = amount;
  shader.uniforms.streetMap = { value: lightMap };
  shader.vertexShader =
    "varying vec3 districtPosition;\n" +
    shader.vertexShader.replace(
      "#include <begin_vertex>",
      "#include <begin_vertex>\ndistrictPosition=(modelMatrix*vec4(position,1.)).xyz;",
    );
  shader.fragmentShader =
    "varying vec3 districtPosition; uniform sampler2D streetMap; uniform float nightAmount;\n" +
    shader.fragmentShader.replace(
      "#include <emissivemap_fragment>",
      `
 #include <emissivemap_fragment>
 if(nightAmount>0.0){
 vec3 pool=texture2D(streetMap,districtPosition.xz/32.+.5).rgb;
 totalEmissiveRadiance+=nightAmount*pool*(diffuseColor.rgb*.86+.061)*(1.-smoothstep(1.35,2.75,districtPosition.y));
 }`,
    );
}

function lightTexture(beam) {
  const n = 96,
    pixels = new Uint8Array(n * n * 4);
  for (let y = 0; y < n; y++)
    for (let x = 0; x < n; x++) {
      const u = (x + 0.5) / n,
        v = (2 * (y + 0.5)) / n - 1,
        d = (2 * u - 1) ** 2 + v * v;
      const alpha = beam
        ? Math.exp(-3.5 * (v / (1.1 - 0.92 * u)) ** 2) *
          Math.pow(u, 1.55) *
          Math.min(1, (1 - u) * 13)
        : Math.exp(-6 * d) * 0.3 + Math.exp(-85 * d) * 0.98;
      const offset = (y * n + x) * 4;
      pixels.fill(255, offset, offset + 3);
      pixels[offset + 3] = Math.min(255, 255 * alpha);
    }
  const tex = new T.DataTexture(pixels, n, n);
  tex.magFilter = tex.minFilter = T.LinearFilter;
  tex.needsUpdate = true;
  return tex;
}
const nightEnabled = () => document.documentElement.hasAttribute("data-night");
export function installNight(scene, queue, garage) {
  const amount = { value: Number(nightEnabled()) },
    map = streetMap(),
    flare = lightTexture(false),
    beam = lightTexture(true);
  const changes = new Map(),
    resources = new Set([map, flare, beam]),
    geometry = new T.PlaneGeometry(1, 1);
  resources.add(geometry);
  const solar = scene.children.find((o) => o.isDirectionalLight),
    sky = scene.children.find((o) => o.isHemisphereLight);
  let frame, world;
  const colors = new Map();
  const color = (c) => {
    if (!colors.has(c)) colors.set(c, new T.Color(c));
    return colors.get(c);
  };
  function lampMaterial(tint, strength, flat = false) {
    const Type = flat ? T.MeshBasicMaterial : T.SpriteMaterial;
    const material = new Type({
      map: flat ? beam : flare,
      color: tint,
      transparent: true,
      depthWrite: false,
      blending: T.AdditiveBlending,
      fog: false,
    });
    resources.add(material);
    material.userData.strength = strength;
    return material;
  }
  const gold = lampMaterial(0xffbd59, 1),
    front = lampMaterial(0xfff5db, 1),
    red = lampMaterial(0xff2611, 0.87),
    cone = lampMaterial(0xfff5dc, 0.65, true),
    teal = lampMaterial(0x77fff3, 0.7);
  function glow(parent, mat, x, y, z, size, depth = 0) {
    const o = depth ? new T.Mesh(geometry, mat) : new T.Sprite(mat);
    if (depth) o.rotation.x = -Math.PI / 2;
    o.position.set(x, y, z);
    o.scale.set(size, depth || size, 1);
    o.raycast = () => {};
    parent.add(o);
  }
  function attach({ child }) {
    const kind = child.userData.fleetKind;
    const vehicle = kind !== undefined;
    if (!vehicle && !child.isGroup) return;
    const fx = new T.Group();
    const updates = [];
    const local = new Map();
    child.traverse((o) => {
      if (!o.isMesh) return;
      if (local.has(o.material)) {
        o.material = local.get(o.material);
        return;
      }
      const m = o.material.clone(),
        hex = m.color.getHex();
      local.set(o.material, m);
      o.material = m;
      const base = m.emissive.clone(),
        env = m.envMapIntensity;
      if (!garage)
        m.onBeforeCompile = (shader) => illuminate(shader, amount, map);
      const tint = vehicle ? lights.get(hex) : windows.get(hex);
      updates.push((t) => {
        if (vehicle) m.envMapIntensity = env * (1 - t * (garage ? 0.46 : 0.72));
        if (tint)
          m.emissive.copy(base).lerp(color(tint), t * (vehicle ? 1 : 0.76));
      });
    });
    if (vehicle) {
      const length = [2.21, 2.24, 0.79, 2.97, 2.08, 2.97][kind];
      const height = [0.723, 0.848, 1.028, 0.82, 0.721, 0.82][kind];
      const truck = kind === 3 || kind === 5;
      for (const side of kind === 2 ? [0] : [-1, 1]) {
        const z = side * (truck ? 0.75 : 0.59);
        glow(fx, front, -length - 0.028, height, z, garage ? 0.75 : 1.43);
        glow(
          fx,
          red,
          kind === 2 ? 0.956 : length + 0.036,
          truck ? 0.48 : kind === 1 ? 0.99 : 0.86,
          z,
          0.86,
        );
        if (!garage) glow(fx, cone, -length - 1.53, 0.055, z, 3.34, 2.1);
        if (kind === 5) glow(fx, gold, -1.92, 2.61, side * 0.52, 0.95);
      }
    } else {
      world = child;
      for (const [x, z] of poles) glow(fx, gold, x, 2.84, z, 1.98);
      for (const s of [-1, 1]) {
        glow(fx, front, -5 + s * 1.45, 2.4, 4.92, 0.88);
        glow(fx, gold, 5 + s * 1.2, 2.78, -3.31, 0.86);
      }
      for (const x of [-6.46, -4.91, -3.36])
        glow(fx, teal, x, 1.76, -4.37, 0.62);
    }
    child.add(fx);
    changes.set(child, { fx, local, updates });
    apply(amount.value);
  }
  function detach({ child }) {
    const state = changes.get(child);
    if (!state) return;
    child.remove(state.fx);
    for (const m of state.local.values()) m.dispose();
    changes.delete(child);
  }
  function apply(t) {
    amount.value = t;
    if (world && scene.fog)
      scene.fog.color.copy(color(0xefe6d6)).lerp(color(0x122342), t);
    solar.color
      .copy(color(garage ? 0xfff2dd : 0xffebcb))
      .lerp(color(0x94baff), t);
    solar.intensity = T.MathUtils.lerp(
      garage ? 2.23 : 2.54,
      garage ? 1.65 : 0.72,
      t,
    );
    sky.color
      .copy(color(garage ? 0xfffbf3 : 0xe0efff))
      .lerp(color(0x7799e0), t);
    sky.groundColor
      .copy(color(garage ? 0xffe4cf : 0xe6d4c1))
      .lerp(color(0x464a79), t);
    sky.intensity = T.MathUtils.lerp(
      garage ? 1.83 : 1.68,
      garage ? 1.25 : 0.57,
      t,
    );
    for (const { fx, updates } of changes.values()) {
      fx.visible = t > 0;
      for (const item of fx.children)
        item.material.opacity = t * item.material.userData.strength;
      for (const update of updates) update(t);
    }
    queue();
  }
  function toggle() {
    cancelAnimationFrame(frame);
    const from = amount.value,
      to = Number(nightEnabled()),
      start = performance.now();
    if (matchMedia("(prefers-reduced-motion: reduce)").matches)
      return apply(to);
    function tick(now) {
      const p = T.MathUtils.smoothstep(now - start, 0, 530);
      apply(T.MathUtils.lerp(from, to, p));
      if (p < 1) frame = requestAnimationFrame(tick);
    }
    frame = requestAnimationFrame(tick);
  }
  scene.addEventListener("childadded", attach);
  scene.addEventListener("childremoved", detach);
  window.addEventListener("fuelsos-theme", toggle);
  return () => {
    cancelAnimationFrame(frame);
    window.removeEventListener("fuelsos-theme", toggle);
    scene.removeEventListener("childadded", attach);
    scene.removeEventListener("childremoved", detach);
    for (const child of changes.keys()) detach({ child });
    for (const item of resources) item.dispose();
  };
}
