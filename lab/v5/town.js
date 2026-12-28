import * as T from "three";
import { box, cyl, group, bake } from "../v4/models.js";
import { district, courtyards, daylight } from "./district.js";
const ivory = 0xfff8e8,
  stone = 0xd4cbc0,
  slate = 0x50555a,
  ink = 0x2a373b,
  amber = 0xff5a09,
  mint = 0x46a88d,
  glass = 0x567478;
const pi = Math.PI;
export function town() {
  const world = group();
  let seed = 291;
  function rand() {
    seed = (seed * 16807) % 2147483647;
    return seed / 2147483647;
  }
  const B = (...a) => box(world, ...a);
  B(stone, 0, -0.42, 0, 130, 0.8, 110);
  function lane(x, z, w, d, along) {
    B(slate, x, along ? 0 : 0.018, z, w, 0.06, d);
    for (const s of [-1, 1]) {
      if (along) B(ivory, x, 0.036, z + s * (d / 2 - 0.14), w, 0.01, 0.05);
      else B(ivory, x + s * (w / 2 - 0.14), 0.056, z, 0.05, 0.01, d);
    }
    for (
      let i = -Math.floor((along ? w : d) / 2);
      i < (along ? w : d) / 2;
      i += 1.3
    ) {
      const xx = x + (along ? i : 0),
        zz = z + (along ? 0 : i);
      if (Math.abs(xx) < 1.8 && Math.abs(zz) < 1.9) continue;
      B(
        0xffeecd,
        xx,
        0.057,
        zz,
        along ? 0.63 : 0.055,
        0.01,
        along ? 0.055 : 0.63,
      );
    }
  }
  lane(0, 0, 106, 3.24, true);
  lane(0, 0, 3.48, 98, false);
  for (const s of [-1, 1])
    for (let i = -3; i <= 3; i++) {
      B(ivory, i * 0.38, 0.068, 2.05 * s, 0.21, 0.015, 0.56);
      B(ivory, 2.12 * s, 0.068, i * 0.36, 0.56, 0.015, 0.18);
    }
  // Curved park boulevard, sampled by the passing vehicles.
  const ribbon = [];
  const route = new T.CatmullRomCurve3(
    [
      [-11.55, 5.7],
      [-12, 2],
      [-11, -4],
      [-9.7, -8.2],
      [-6, -9.3],
      [0, -9.25],
      [7, -9.3],
      [10.7, -7.8],
      [11, 0],
      [10.8, 6.8],
      [8.9, 8.92],
      [5, 9.31],
      [-1, 9],
      [-8, 9.25],
      [-10.9, 8.2],
    ].map(([x, z]) => new T.Vector3(x, 0, z)),
    true,
  );
  for (let i = 0; i < 220; i++) {
    const p = route.getPointAt(i / 220),
      dir = route.getTangentAt(i / 220);
    const a = -Math.atan2(dir.z, dir.x);
    const next = route.getPointAt((i + 1) / 220),
      tangent = route.getTangentAt((i + 1) / 220);
    const vertices = [];
    for (const [q, d, k] of [
      [p, dir, 1],
      [next, tangent, 1],
      [next, tangent, -1],
      [p, dir, 1],
      [next, tangent, -1],
      [p, dir, -1],
    ])
      vertices.push(q.x - d.z * k * 1.31, 0.065, q.z + d.x * k * 1.31);
    ribbon.push(...vertices);
    if (Math.abs(p.x) > 1.85 && Math.abs(p.z) > 1.85)
      for (const side of [-1, 1]) {
        const x = p.x - side * dir.z * 1.19,
          z = p.z + side * dir.x * 1.19;
        B(0xf5d597, x, 0.073, z, 0.37, 0.007, 0.043).rotation.y = a;
      }
    if (i % 4 < 2) B(ivory, p.x, 0.074, p.z, 0.3, 0.012, 0.048).rotation.y = a;
  }
  const geo = new T.BufferGeometry();
  geo.setAttribute("position", new T.Float32BufferAttribute(ribbon, 3));
  geo.setAttribute(
    "uv",
    new T.Float32BufferAttribute(new Float32Array((ribbon.length / 3) * 2), 2),
  );
  geo.computeVertexNormals();
  const surface = new T.Mesh(
    geo,
    new T.MeshStandardMaterial({ color: slate, side: T.DoubleSide }),
  );
  world.add(surface);
  district(world, rand);
  // Fuel canopy with a striped fascia, pumps and flexible hoses.
  const fuel = group(world, -5, 0.12, 3.66);
  const F = (...a) => box(fuel, ...a);
  for (const x of [-1.45, 1.45]) {
    F(stone, x, 0.11, 0, 1.23, 0.2, 1.65, 0.08);
    F(ivory, x, 1.27, -0.25, 0.31, 2.5, 0.35);
    F(amber, x, 0.55, 0.26, 0.71, 0.85, 0.59, 0.065);
    F(ivory, x, 1.11, 0.26, 0.74, 0.59, 0.56, 0.05);
    F(ink, x, 1.16, 0.55, 0.5, 0.29, 0.04);
    F(0x88dfca, x, 1.2, 0.58, 0.31, 0.07, 0.01);
    cyl(fuel, ink, x + 0.49, 0.82, 0.27, 0.041, 0.83);
    F(ink, x + 0.42, 0.49, 0.27, 0.2, 0.09, 0.09);
  }
  F(ivory, 0, 2.51, 0, 5, 0.33, 2.6, 0.11);
  F(amber, 0, 2.73, 0, 5.08, 0.29, 2.67, 0.09);
  F(ivory, 0, 2.91, 0, 5.03, 0.12, 2.59, 0.06);
  for (let i = -1; i <= 1; i++)
    F(amber, i * 0.31, 2.985, 0, 0.18, 0.025, 1.17).rotation.y = -0.4;
  F(amber, -2.25, 1.03, 1.91, 0.64, 2.06, 0.19, 0.065);
  for (let i = 0; i < 3; i++)
    F(ink, -2.25, 1.45 - i * 0.33, 2.011, 0.49, 0.18, 0.03);
  // Workshop and lift bays.
  const shop = group(world, 5.02, 0.13, -5.02);
  const G = (...a) => box(shop, ...a);
  G(ivory, 0, 1.41, 0, 5.32, 2.8, 3.07, 0.1);
  G(slate, 0, 2.91, 0, 5.56, 0.3, 3.32, 0.09);
  G(amber, 0, 2.6, 1.57, 5.45, 0.33, 0.15);
  for (const x of [-1.2, 1.2]) {
    G(ink, x, 1.13, 1.55, 2.06, 2.25, 0.09);
    for (let i = 0; i < 5; i++)
      G(0x6b787b, x, 2.1 - i * 0.19, 1.62, 1.97, 0.17, 0.07);
    G(amber, x, 0.35, 2.04, 1.44, 0.28, 0.85, 0.08);
    for (const s of [-1, 1])
      G(0xffbc42, x + s * 1.07, 0.47, 1.78, 0.1, 0.94, 0.1);
  }
  for (let i = 0; i < 2; i++) {
    G(stone, 1.49, 3.23, i * 1.12 - 0.7, 1.32, 0.4, 0.96, 0.07);
    cyl(shop, slate, 1.49, 3.46, i * 1.12 - 0.7, 0.37, 0.08);
  }
  for (let i = 0; i < 4; i++)
    cyl(shop, ink, 2.38, i * 0.23 + 0.15, 2.21, 0.37, 0.21);
  // Charging court and cafe.
  const ev = group(world, -5.18, 0.13, -4.62);
  const E = (...a) => box(ev, ...a);
  E(ivory, -1.4, 1, -1.13, 2.36, 2, 1.55, 0.08);
  E(glass, -1.4, 1, -0.34, 2.13, 1.53, 0.09);
  E(mint, -1.4, 2.08, -1.02, 2.62, 0.21, 2, 0.06);
  for (const x of [-1.28, 0.27, 1.82]) {
    E(0x9cccc0, x, 0.01, 0.94, 1.32, 0.036, 2.79);
    E(ivory, x, 0.81, -0.03, 0.64, 1.62, 0.52, 0.13);
    E(ink, x, 0.96, 0.24, 0.43, 0.95, 0.04, 0.02);
    E(mint, x, 1.21, 0.27, 0.32, 0.22, 0.025);
    E(mint, x, 1.64, -0.03, 0.55, 0.09, 0.43, 0.04);
  }
  for (let i = 0; i < 5; i++)
    B(0xffffff, 2.79 + i * 1.16, 0.135, 5.43, 0.038, 0.015, 2.3);
  for (let i = 0; i < 3; i++) {
    const x = 5.38 + i * 0.55;
    cyl(world, amber, x, 0.47, 2.3, 0.21, 0.71, 0.035);
    cyl(world, ivory, x, 0.51, 2.3, 0.137, 0.15, 0.1);
  }
  courtyards(world, shop, ev, fuel);
  return { world: daylight(bake(world)), route };
}
