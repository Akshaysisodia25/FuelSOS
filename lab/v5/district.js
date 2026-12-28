import * as T from "three";
import { box, cyl, group } from "../v4/models.js";

const plaster = 0xfff5df,
  limestone = 0xdecbb4,
  brick = 0xc37650,
  concrete = 0xb4b1a4,
  iron = 0x344045,
  wood = 0x996039,
  paint = 0xf8f2da,
  amber = 0xff651a,
  blue = 0x3f6475,
  sage = 0x488981,
  panes = [blue, 0x527886, 0x75959d, 0x344c56, 0xc6af8e],
  leaves = [0x325e45, 0x50793d, 0x739844, 0x92ad50, 0xb2c25a];
const half = Math.PI / 2;

function solar(parent, x, y, z) {
  const panel = group(parent, x, y, z);
  panel.rotation.x = 0.24;
  box(panel, iron, 0, 0, 0, 1.89, 0.09, 1.14);
  box(panel, 0x33526b, 0, 0.05, 0, 1.82, 0.02, 1.07);
  for (let i = -3; i <= 3; i++)
    box(panel, concrete, i * 0.3, 0.061, 0, 0.016, 0.01, 1.08);
  for (let i = -1; i <= 1; i++)
    box(panel, concrete, 0, 0.061, i * 0.53, 1.83, 0.01, 0.017);
  for (const s of [-1, 1])
    box(parent, iron, x + s * 0.68, y - 0.068, z - 0.39, 0.065, 0.32, 0.065);
}

export function district(world, rand) {
  const B = (...args) => box(world, ...args);
  const pick = (list) => list[Math.floor(rand() * list.length)];
  const crown = new T.IcosahedronGeometry(1, 0);
  const foliage = leaves.map(
    (color) => new T.MeshStandardMaterial({ color, flatShading: true }),
  );
  function shrub(p, x, y, z, r, c, stretch = 1) {
    const m = new T.Mesh(crown, foliage[c]);
    m.position.set(x, y, z);
    m.scale.set(r, r * stretch, r * 0.91);
    m.rotation.y = rand() * 6;
    p.add(m);
  }
  function tree(x, z, k = 1) {
    const g = group(world, x, 0.1, z, rand() * 6);
    g.scale.setScalar(k);
    cyl(g, wood, 0, 0.75, 0, 0.105, 1.5, 0.05, 7);
    const c = pick([0, 0, 1, 2]);
    for (let i = 0; i < 5; i++) {
      const a = i * 2.4,
        r = 0.36 + rand() * 0.23,
        y = 1.34 + rand() * 0.57;
      const branch = group(g, 0, 0.8, 0, a);
      cyl(branch, wood, 0, 0.36, 0.22, 0.054, 0.93, 0.025, 5).rotation.x = 0.54;
      shrub(branch, 0, y - 0.8, r, 0.47 + rand() * 0.2, c + (i % 2), 1.16);
      shrub(branch, 0.17, y - 0.51, r + 0.1, 0.34, c + 1);
    }
    shrub(g, 0, 2.05, 0, 0.66, c + 1, 1.2);
    shrub(g, -0.18, 2.43, 0.06, 0.46, c + 2);
  }
  function building(x, z, yaw, levels, w, style, close) {
    const g = group(world, x, 0.08, z, yaw),
      b = (...args) => box(g, ...args);
    const h = levels * 1.29 + 0.28,
      wall = pick([plaster, limestone, 0xe8aa7b, 0xe8ddcc, 0xdcb5a0]),
      accent = pick([brick, sage, amber, iron, wood]);
    b(concrete, 0, -0.03, 0, 4.32, 0.14, 4.44);
    b(wall, 0, h / 2, 0, w, h, 3);
    b(iron, 0, 0.69, 1.512, w - 0.32, 1.2, 0.05);
    b(blue, 0, 0.69, 1.55, w - 0.49, 1.06, 0.05);
    for (const s of [-1, 1]) {
      b(plaster, s * (w / 2 - 0.11), 0.76, 1.56, 0.22, 1.52, 0.21);
      b(iron, s * 0.36, 0.63, 1.59, 0.05, 1.22, 0.04);
    }
    b(accent, 0, 1.39, 1.68, w, 0.25, 0.52);
    if (close) {
      for (let j = 0; j < 9; j++)
        b(
          j % 2 ? plaster : accent,
          ((j - 4) * w) / 9,
          1.17,
          1.81,
          w / 9,
          0.07,
          0.58,
        ).rotation.x = 0.32;
      b(limestone, 0, 0.06, 1.79, w, 0.12, 0.49);
    }
    for (let i = 1; i < levels; i++) {
      const y = i * 1.29 + 0.78;
      b(plaster, 0, y + 0.48, 0, w + 0.14, 0.105, 3.17);
      for (const s of [-1, 1]) {
        const px = s * w * 0.233;
        b(iron, px, y, 1.516, w * 0.397, 0.92, 0.063);
        b(pick(panes), px, y, 1.55, w * 0.365, 0.83, 0.035);
        b(pick(panes), s * (w / 2 + 0.01), y, 0, 0.04, 0.81, 2.16);
        if (close) {
          b(plaster, px, y, 1.58, 0.043, 0.84, 0.05);
          b(wall, s * (w / 2 + 0.04), y, 0.12, 0.09, 0.89, 0.22);
          b(plaster, s * (w / 2 + 0.1), y - 0.42, 0, 0.24, 0.08, 2.32);
        }
      }
      if (style === 0) {
        b(brick, -w * 0.42, y, 1.65, 0.46, 1.29, 0.27);
        b(wood, w * 0.38, y, 1.65, 0.14, 1.29, 0.28);
      } else if (style === 1) {
        b(blue, 0, y, 1.59, w - 0.21, 1.07, 0.11);
        for (let n = -2; n <= 2; n++)
          b(iron, n * 0.61, y, 1.67, 0.052, 1.16, 0.08);
      } else {
        b(plaster, 0, y - 0.46, 1.76, w - 0.16, 0.115, 0.63);
        for (const yy of [-0.31, -0.08])
          b(iron, 0, y + yy, 2.03, w - 0.22, 0.039, 0.044);
        for (let j = -3; j <= 3; j++)
          b(iron, (j * (w - 0.27)) / 6, y - 0.25, 2.03, 0.038, 0.37, 0.042);
        if (close) {
          b(brick, -0.96, y - 0.32, 1.84, 0.76, 0.24, 0.24);
          for (let j = -1; j <= 1; j++)
            shrub(g, -0.96 + j * 0.23, y - 0.16, 1.84, 0.17, 1);
        }
      }
    }
    // Indian flat terraces with stair headrooms, parapets and ribbed water tanks.
    b(plaster, 0, h, 0, w + 0.17, 0.15, 3.15);
    b(concrete, 0, h + 0.082, 0, w - 0.15, 0.025, 2.87);
    for (const s of [-1, 1]) {
      b(wall, 0, h + 0.19, s * 1.47, w, 0.23, 0.09);
      b(wall, s * (w / 2 - 0.05), h + 0.19, 0, 0.1, 0.23, 2.93);
    }
    b(wall, -0.8, h + 0.43, -0.66, 1.19, 0.81, 1.18);
    b(plaster, -0.8, h + 0.85, -0.66, 1.35, 0.1, 1.29);
    b(wood, -0.8, h + 0.43, -0.06, 0.44, 0.69, 0.04);
    if (style !== 1) {
      cyl(g, iron, 0.92, h + 0.51, -0.74, 0.42, 0.83);
      for (const dy of [0.22, 0.42, 0.69, 0.88])
        cyl(g, 0x475255, 0.92, h + dy, -0.74, 0.442, 0.054);
      cyl(g, iron, 0.92, h + 0.98, -0.74, 0.23, 0.13);
    }
    if (close && style !== 0) solar(g, 0.34, h + 0.31, 0.68);
    if (close && style === 0) {
      for (const s of [-1, 1]) {
        b(plaster, s * 0.75, h + 0.31, 0.66, 0.89, 0.45, 0.7);
        cyl(g, iron, s * 0.75, h + 0.55, 0.66, 0.26, 0.05);
      }
    }
  }
  for (const s of [-1, 1]) {
    for (let i = 1; i <= 6; i++) {
      const x = s * (4.18 + (i - 1) * 4.32);
      for (const f of [-1, 1]) {
        const yaw = f < 0 ? 0 : Math.PI;
        building(
          x,
          f * 13.75,
          yaw,
          f < 0 ? pick([2, 3, 3, 4]) : pick([1, 2]),
          pick([3.73, 4.01, 3.52]),
          (i + (s + 1)) % 3,
          i <= 4,
        );
        tree(x + s * 1.5, f * 11.16, 0.77 + rand() * 0.36);
        for (let row = 0; row < 2; row++) {
          const h = pick(f < 0 ? [3, 5, 6, 8] : [2.3, 3.2, 3.8]) + row * 1.8;
          const z = f * (19.1 + row * 5.3);
          B(
            pick([limestone, plaster, brick, concrete]),
            x,
            h / 2,
            z,
            3.94,
            h,
            3.6,
          );
          for (let j = 1; j < h; j += 1.19)
            B(i % 2 ? blue : panes[2], x, j, z, 3.99, 0.61, 3.65);
          for (const dx of [-1.82, -0.54, 0.54, 1.82])
            B(i % 2 ? limestone : plaster, x + dx, h / 2, z, 0.14, h, 3.69);
          for (const side of [-1, 1])
            B(concrete, x + 1.99 * side, h / 2, z, 0.09, h, 0.19);
          B(concrete, x, h + 0.11, z, 3.69, 0.08, 3.33);
          if (i % 2) solar(world, x - 0.64, h + 0.38, z + 0.67);
          else cyl(world, iron, x - 0.97, h + 0.54, z + 0.49, 0.45, 0.81);
          B(plaster, x, h, z, 4.11, 0.18, 3.78);
          B(concrete, x + 0.65, h + 0.45, z - 0.51, 1.24, 0.83, 1.2);
        }
      }
    }
    for (const f of [-1, 1])
      for (let i = 0; i < 2; i++) {
        const z = f * (4.3 + i * 4.37);
        building(s * 15.5, z, -s * half, 2 + i, 3.87, i + 1, true);
        building(s * 20.7, z, -s * half, 3 + i, 3.81, 0, false);
        tree(s * 13.29, z, 0.95);
      }
  }
  // Cross streets and distant neighbourhoods maintain depth on tall viewports.
  for (const s of [-1, 1]) {
    B(0x63686b, 0, 0.001, s * 16.55, 65, 0.03, 1.27);
    B(0x63686b, s * 18.1, 0.001, 0, 1.16, 0.03, 57);
    for (const f of [-1, 1]) {
      for (let i = 0; i < 6; i++) {
        const x = s * (4.18 + i * 4.32);
        const z = f * (4.18 + i * 4.32);
        for (const [xx, zz] of [
          [x, f * 29.6],
          [s * 29.6, z],
          ...(i < 2 ? [[s * 25.18, z]] : []),
        ]) {
          const h = 3 + rand() * 5;
          B(pick([plaster, concrete, limestone]), xx, h / 2, zz, 3.8, h, 3.7);
          for (let j = 1; j < h; j += 1.4) B(blue, xx, j, zz, 3.89, 0.65, 3.79);
          B(concrete, xx, h + 0.26, zz, 1, 0.52, 1.35);
        }
        B(iron, x, 0.021, f * 16.55, 1.15, 0.008, 0.045);
        if (i < 4) tree(s * 2.42, f * (16.9 + i * 3.1), 0.89);
      }
      for (let j = 0; j < 2; j++)
        tree(s * (10.84 + j * 1.37), f * (9.96 - j * 1.28), 0.92);
    }
  }
  for (const s of [-1, 1])
    for (const f of [-1, 1]) {
      B(0xe3dbc8, s * 5.86, 0.028, f * 4.87, 7.88, 0.17, 5.91, 0.08);
      B(0x95af64, s * 8.49, 0.13, f * 4.73, 1.66, 0.18, 5.14, 0.09);
      for (let i = 0; i < 3; i++)
        tree(
          s * (8.36 + rand() * 0.32),
          f * (2.97 + i * 1.77),
          0.82 + rand() * 0.33,
        );
      for (let i = 0; i < 15; i++)
        shrub(
          world,
          s * 7.83,
          0.39,
          f * (2.52 + i * 0.32),
          0.31,
          pick([1, 2, 3]),
        );
      for (let i = 0; i < 10; i++)
        shrub(world, s * (4.97 + i * 0.32), 0.36, f * 7.35, 0.36, 2);
      tree(s * 2.65, f * 6.81, 0.83);
      for (let i = 0; i < 14; i++) {
        const paint = i % 2 ? iron : plaster;
        B(paint, s * (2.18 + i * 0.52), 0.122, f * 1.88, 0.514, 0.14, 0.13);
        B(paint, s * 1.92, 0.122, f * (2.15 + i * 0.392), 0.12, 0.14, 0.387);
        B(concrete, s * (2.34 + i * 0.38), 0.114, f * 4.78, 0.014, 0.006, 5.58);
      }
      for (let i = 0; i < 12; i++)
        B(concrete, s * 4.84, 0.114, f * (2.19 + i * 0.47), 5.48, 0.006, 0.014);
      for (const x of [2.19, 7.64]) {
        const z = f * 2.19;
        cyl(world, iron, s * x, 1.4, z, 0.052, 2.66, 0.036, 8);
        cyl(world, iron, s * x, 0.34, z, 0.11, 0.48, 0.09, 8);
        B(iron, s * x, 2.74, z - f * 0.32, 0.085, 0.08, 0.73);
        B(iron, s * x, 2.74, z - f * 0.69, 0.24, 0.11, 0.47);
        B(paint, s * x, 2.68, z - f * 0.69, 0.21, 0.03, 0.44);
        if (x < 3) {
          const signal = group(world, s * x, 1.83, z, s * half);
          box(signal, iron, 0, 0, 0.079, 0.28, 0.76, 0.19);
          for (let j = -1; j <= 1; j++)
            cyl(
              signal,
              j === s ? (s > 0 ? 0xe43613 : 0x25d69a) : 0x172625,
              0,
              j * 0.22,
              0.19,
              0.085,
              0.06,
            ).rotation.x = half;
        }
      }
    }
}
export function courtyards(world, shop, ev, fuel) {
  for (let j = 0; j < 2; j++) {
    solar(shop, -0.86, 3.33, j * 1.33 - 0.69);
    for (let i = -3; i <= 3; i++)
      box(
        shop,
        concrete,
        1.49 + i * 0.082,
        3.51,
        j * 1.12 - 0.7,
        0.021,
        0.02,
        0.5,
      );
  }
  for (const s of [-1, 1]) {
    solar(fuel, s * 1.36, 3.2, 0);
    for (const f of [-1, 1]) {
      const x = s * 1.45 + f * 0.51;
      cyl(fuel, amber, x, 0.35, 0.73, 0.063, 0.6);
      cyl(fuel, plaster, x, 0.53, 0.73, 0.065, 0.085);
    }
    box(shop, concrete, 0, 3.13, s * 1.52, 5.43, 0.16, 0.09);
  }
  for (let i = -3; i <= 3; i++)
    box(shop, blue, 2.67, 1.89, i * 0.38, 0.05, 0.65, 0.34);
  for (let i = -2; i <= 2; i++)
    box(ev, iron, -1.4 + i * 0.49, 1, -0.27, 0.04, 1.56, 0.06);
  solar(ev, -1.4, 2.41, -1);
  for (const x of [-1.28, 0.27, 1.82]) {
    for (const s of [-1, 1])
      box(ev, paint, x + s * 0.61, 0.039, 0.94, 0.048, 0.015, 2.72);
    for (const s of [-1, 1])
      box(
        ev,
        paint,
        x + s * 0.055,
        0.039,
        1.74 - s * 0.17,
        0.14,
        0.015,
        0.54,
      ).rotation.y = -0.52;
    const cord = new T.CatmullRomCurve3(
      [
        [0.21, 1.02, 0.21],
        [0.45, 0.69, 0.18],
        [0.4, 0.3, 0.22],
        [0.25, 0.31, 0.31],
        [0.29, 0.9, 0.31],
      ].map(([dx, y, z]) => new T.Vector3(x + dx, y, z)),
    );
    ev.add(
      new T.Mesh(
        new T.TubeGeometry(cord, 15, 0.032, 5),
        new T.MeshStandardMaterial({ color: iron }),
      ),
    );
  }
  // Recovery yard with wheel stops and diagonal hazard strip.
  box(world, 0x999d96, 5.11, 0.122, 5.36, 4.91, 0.014, 2.62);
  for (let j = 0; j < 4; j++)
    box(world, iron, 3.37 + j * 1.16, 0.19, 6.28, 0.78, 0.13, 0.19);
  for (let j = 0; j < 14; j++)
    box(
      world,
      0xffbd38,
      2.98 + j * 0.31,
      0.137,
      4.23,
      0.11,
      0.012,
      0.31,
    ).rotation.y = -0.59;
}
export function daylight(world) {
  roadFinish(world);
  world.addEventListener("added", () => {
    const scene = world.parent;
    if (!scene?.isScene) return;
    scene.fog = new T.Fog(0xefe6d6, 37, 61);
    // Keep the shadow frustum around the visible streets.
    const sun = scene.children.find((o) => o.isDirectionalLight);
    if (sun) {
      Object.assign(sun.shadow.camera, {
        left: -21,
        right: 21,
        top: 21,
        bottom: -21,
      });
      sun.shadow.camera.updateProjectionMatrix();
    }
    for (const light of scene.children) {
      if (light.isDirectionalLight) {
        light.position.set(-14, 19, 9);
        light.color.setHex(0xffebcb);
        light.intensity = 2.54;
      }
      if (light.isHemisphereLight) {
        light.color.setHex(0xe0efff);
        light.groundColor.setHex(0xe6d4c1);
        light.intensity = 1.68;
      }
    }
  });
  return world;
}

// Project the same fine aggregate over straight and curved road meshes.
// Mipmaps suppress shimmer when zoomed out. No network texture is needed.
function roadFinish(world) {
  const pixels = new Uint8Array(128 * 128 * 4);
  let seed = 97;
  for (let i = 0; i < pixels.length; i += 4) {
    seed = (seed * 16807) % 2147483647;
    pixels.fill(175 + (seed % 81), i, i + 3);
    pixels[i + 3] = 255;
  }
  const map = new T.DataTexture(pixels, 128, 128);
  map.wrapS = map.wrapT = T.RepeatWrapping;
  map.magFilter = T.LinearFilter;
  map.minFilter = T.LinearMipmapLinearFilter;
  map.generateMipmaps = true;
  map.needsUpdate = true;
  for (const mesh of world.children) {
    if (mesh.material.color.getHex() !== 0x50555a) continue;
    const { position, uv } = mesh.geometry.attributes;
    for (let i = 0; i < position.count; i++)
      uv.setXY(i, position.getX(i) / 4, position.getZ(i) / 4);
    mesh.material = mesh.material.clone();
    mesh.material.map = map;
    mesh.material.roughness = 0.96;
    mesh.geometry.addEventListener("dispose", () => {
      map.dispose();
      mesh.material.dispose();
    });
  }
}
