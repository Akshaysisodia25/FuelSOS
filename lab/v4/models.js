import * as T from "three";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";
const dark = 0x232e37,
  white = 0xfff9ed,
  silver = 0xb4bcbc,
  glass = 0x365665,
  orange = 0xff600e,
  black = 0x192127;
const materials = new Map(),
  geos = new Map();
function shape(parent, key, make, c, x, y, z) {
  if (!materials.has(c))
    materials.set(c, new T.MeshStandardMaterial({ color: c, roughness: 0.79 }));
  if (!geos.has(key)) geos.set(key, make());
  const m = new T.Mesh(geos.get(key), materials.get(c));
  m.position.set(x, y, z);
  parent.add(m);
  return m;
}
export function box(p, c, x, y, z, w, h, d, r = 0) {
  return shape(
    p,
    [w, h, d, r].join(),
    () =>
      r ? new RoundedBoxGeometry(w, h, d, 1, r) : new T.BoxGeometry(w, h, d),
    c,
    x,
    y,
    z,
  );
}
export function cyl(p, c, x, y, z, r, h, t = r, n = 16) {
  return shape(
    p,
    ["c", r, h, t, n].join(),
    () => new T.CylinderGeometry(t, r, h, n),
    c,
    x,
    y,
    z,
  );
}
export function group(p, x = 0, y = 0, z = 0, angle = 0) {
  const g = new T.Group();
  g.position.set(x, y, z);
  g.rotation.y = angle;
  p?.add(g);
  return g;
}
// Bake local transforms and combine repeated parts to reduce draw calls.
export function bake(g) {
  g.updateWorldMatrix(true, true);
  const inv = g.matrixWorld.clone().invert(),
    byColor = new Map();
  g.traverse((m) => {
    if (!m.isMesh) return;
    const geo = m.geometry.index
      ? m.geometry.toNonIndexed()
      : m.geometry.clone();
    geo.applyMatrix4(new T.Matrix4().multiplyMatrices(inv, m.matrixWorld));
    if (!byColor.has(m.material)) byColor.set(m.material, []);
    byColor.get(m.material).push(geo);
  });
  g.clear();
  for (const [material, list] of byColor) {
    const mesh = new T.Mesh(mergeGeometries(list), material);
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    g.add(mesh);
    list.forEach((geo) => geo.dispose());
  }
  return g;
}
export const kinds = [
  "Car",
  "SUV",
  "Motorcycle",
  "Truck",
  "Electric",
  "Tow truck",
];
export function vehicle(kind) {
  const g = group();
  const bike = kind === 2,
    truck = kind === 3 || kind === 5,
    suv = kind === 1,
    ev = kind === 4;
  const paint = [0xf7f5ed, orange, orange, 0xffb322, 0x47aca4, orange][kind];
  const body = (...a) => box(g, ...a);
  function wheel(x, z, r, width) {
    const disk = (c, rad, d, offset) => {
      const m = cyl(g, c, x, r, z + offset, rad, d, rad, 24);
      m.rotation.x = Math.PI / 2;
    };
    disk(black, r, width, 0);
    for (const s of [-1, 1]) {
      disk(silver, r * 0.65, 0.024, s * width * 0.5);
      disk(dark, r * 0.49, 0.03, s * (width * 0.5 + 0.008));
      disk(white, r * 0.18, 0.035, s * (width * 0.5 + 0.02));
      for (let k = 0; k < 5; k++) {
        const a = k * 1.257;
        body(
          silver,
          x + Math.sin(a) * r * 0.34,
          r + Math.cos(a) * r * 0.34,
          z + s * (width * 0.5 + 0.023),
          0.044,
          r * 0.33,
          0.014,
        ).rotation.z = -a;
      }
    }
  }
  if (bike) {
    for (const s of [-1, 1]) wheel(0.78 * s, 0, 0.32, 0.16);
    body(dark, 0, 0.51, 0, 0.84, 0.51, 0.42, 0.11);
    body(paint, -0.23, 0.81, 0, 0.65, 0.42, 0.5, 0.16);
    body(black, 0.38, 0.91, 0, 0.8, 0.14, 0.39, 0.06).rotation.z = 0.13;
    body(orange, 0.6, 0.79, 0, 0.53, 0.16, 0.33, 0.04).rotation.z = 0.2;
    for (const s of [-1, 1]) {
      body(silver, -0.656, 0.76, 0.123 * s, 0.068, 1, 0.058).rotation.z = -0.29;
      body(dark, 0.48, 0.44, 0.14 * s, 0.8, 0.09, 0.08).rotation.z = -0.38;
      body(silver, 0.52, 0.38, 0.25 * s, 0.75, 0.14, 0.12, 0.055).rotation.z =
        0.14;
    }
    body(dark, -0.52, 1.23, 0, 0.09, 0.085, 0.84);
    body(white, -0.75, 1.04, 0, 0.18, 0.25, 0.26, 0.08);
    return bake(g);
  }
  const w = truck ? 2 : 1.86,
    l = truck ? 5.8 : 4.05;
  const front = -l / 2;
  for (const s of [-1, 1])
    for (const x of truck ? [-1.94, 1.56, 2.36] : [-1.29, 1.29])
      wheel(x, s * (w / 2 - 0.065), 0.38, 0.25);
  body(dark, 0, 0.52, 0, l - 0.08, 0.34, w, 0.12);
  body(
    paint,
    truck ? front + 0.92 : 0,
    0.845,
    0,
    truck ? 1.87 : l,
    0.63,
    w,
    0.15,
  );
  const cabin = truck ? front + 0.95 : suv ? 0.28 : 0.16,
    span = truck ? 1.7 : suv ? 2.98 : 2.53,
    roof = truck ? 2.32 : suv ? 1.94 : 1.67;
  body(glass, cabin, (roof + 1) / 2, 0, span, roof - 1, w - 0.17, 0.22);
  body(paint, cabin, roof, 0, span - 0.24, 0.15, w - 0.18, 0.09);
  if (!truck) {
    body(
      glass,
      cabin - span / 2,
      1.32,
      0,
      0.25,
      0.75,
      w - 0.32,
      0.09,
    ).rotation.z = -0.43;
    if (!suv)
      body(
        glass,
        cabin + span / 2,
        1.32,
        0,
        0.25,
        0.7,
        w - 0.32,
        0.08,
      ).rotation.z = 0.48;
  }
  for (const s of [-1, 1]) {
    const side = s * (w / 2 - 0.08);
    for (const x of [-1, 0, 1]) {
      if (truck && x === 0) continue;
      body(
        x ? paint : dark,
        cabin + (span / 2 - 0.17) * x,
        (roof + 1) / 2,
        side,
        0.1,
        roof - 1,
        0.05,
      ).rotation.z = x * 0.07;
    }
    body(
      dark,
      cabin - span / 2 + 0.23,
      1.2,
      s * (w / 2 + 0.068),
      0.22,
      0.135,
      0.26,
      0.055,
    );
    body(white, front - 0.006, 0.93, 0.62 * s, 0.08, 0.18, 0.43, 0.04);
    body(0xff3d1c, l / 2, 0.74, 0.71 * s, 0.06, 0.19, 0.25);
    body(dark, cabin + 0.12, 0.995, (s * w) / 2, 0.23, 0.045, 0.032);
    if (suv) body(dark, cabin, roof + 0.126, 0.65 * s, 2.45, 0.08, 0.07);
    if (!truck) body(dark, 0.31, 0.83, (s * w) / 2, 0.019, 0.58, 0.012);
  }
  body(dark, front - 0.04, 0.78, 0, 0.06, 0.32, 0.75, 0.03);
  for (let i = -2; i < 3; i++)
    body(silver, front - 0.08, 0.78, i * 0.12, 0.025, 0.22, 0.04);
  body(white, front - 0.1, 0.49, 0, 0.03, 0.115, 0.43);
  if (kind === 3) {
    body(white, 1, 1.85, 0, 3.69, 2.14, 2.02, 0.09);
    for (let i = 0; i < 11; i++)
      for (const s of [-1, 1])
        body(0xe4e3d9, -0.6 + i * 0.32, 1.9, s * 1.015, 0.065, 1.88, 0.022);
  }
  if (kind === 5) {
    body(silver, 1, 0.83, 0, 3.99, 0.22, 2.06);
    body(orange, -0.69, 1.49, 0, 0.26, 1.32, 1.9);
    body(dark, 0.13, 1.81, 0, 2.63, 0.23, 0.29).rotation.z = 0.47;
    body(orange, 0.83, 2.23, 0, 1.32, 0.25, 0.31).rotation.z = 0.47;
    body(dark, 1.4, 2, 0, 0.045, 0.95, 0.045);
    body(dark, cabin, 2.47, 0, 0.32, 0.12, 1.45);
    for (const s of [-1, 1])
      body(0xffb118, cabin, 2.59, s * 0.52, 0.27, 0.16, 0.4, 0.04);
    for (let k = 0; k < 9; k++)
      for (const s of [-1, 1])
        body(
          k % 2 ? dark : orange,
          -0.75 + k * 0.44,
          0.82,
          s * 1.04,
          0.42,
          0.14,
          0.04,
        );
  }
  return bake(g);
}
