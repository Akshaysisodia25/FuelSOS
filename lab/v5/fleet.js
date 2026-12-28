// Original V5 vehicle meshes. X runs from the nose to the tail. Y is up.
import * as T from "three";
import { mergeVertices } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import { box, group, cyl, bake, kinds } from "../v4/models.js";
export { kinds };
const rubber = 0x171b20,
  black = 0x0c1016,
  graphite = 0x2e353d,
  chrome = 0xc4ccd1,
  glass = 0x1d3545,
  white = 0xfffdf0,
  red = 0xde2016,
  orange = 0xff600e,
  gold = 0xffad1c,
  alloy = 0x8b969c,
  half = Math.PI / 2;
const finishes = new Map();
function material(c) {
  if (!finishes.has(c))
    finishes.set(c, new T.MeshStandardMaterial({ color: c }));
  return finishes.get(c);
}
function mesh(p, geo, c, x = 0, y = 0, z = 0) {
  const m = new T.Mesh(geo, material(c));
  m.position.set(x, y, z);
  p.add(m);
  return m;
}
function bar(p, c, start, end, r, n = 8) {
  const a = new T.Vector3(...start),
    b = new T.Vector3(...end);
  const v = b.clone().sub(a);
  const m = mesh(p, new T.CylinderGeometry(r, r, v.length(), n), c);
  m.position.lerpVectors(a, b, 0.5);
  m.quaternion.setFromUnitVectors(new T.Vector3(0, 1, 0), v.normalize());
  return m;
}
function ring(p, c, x, y, z, r, t, arc = Math.PI * 2) {
  return mesh(p, new T.TorusGeometry(r, t, 6, 32, arc), c, x, y, z);
}
function wheel(p, x, z, r, w, bike = false) {
  const g = group(p, x, r, z);
  const shape = [
    [0.59, -0.46],
    [0.82, -0.5],
    [0.94, -0.43],
    [0.992, -0.31],
    [1, 0],
    [0.992, 0.31],
    [0.94, 0.43],
    [0.82, 0.5],
    [0.59, 0.46],
    [0.59, -0.46],
  ];
  mesh(
    g,
    new T.LatheGeometry(
      shape.map(([a, b]) => new T.Vector2(r * a, w * b)),
      36,
    ),
    rubber,
  ).rotation.x = half;
  for (const s of bike ? [-1, 1] : [Math.sign(z)]) {
    const face = group(g, 0, 0, w * 0.46 * s, s < 0 ? Math.PI : 0);
    const disc = (c, rad, d, off) =>
      (cyl(face, c, 0, 0, off, rad, d, rad, 32).rotation.x = half);
    disc(black, r * 0.62, 0.05, -0.045);
    disc(alloy, r * 0.47, 0.018, -0.015);
    disc(graphite, r * 0.32, 0.023, -0.014);
    ring(face, chrome, 0, 0, 0, r * 0.61, 0.012);
    ring(face, graphite, 0, 0, 0.004, r * 0.74, 0.005);
    box(face, red, r * 0.36, 0, -0.002, r * 0.135, r * 0.45, 0.015);
    for (let i = 0; i < 5; i++) {
      const arm = group(face);
      arm.rotation.z = i * Math.PI * 0.4;
      for (const f of [-1, 1]) {
        box(
          arm,
          chrome,
          f * r * 0.076,
          r * 0.361,
          0.01,
          r * 0.063,
          r * 0.493,
          0.024,
        ).rotation.z = -f * 0.22;
      }
      cyl(arm, chrome, 0, r * 0.113, 0.035, 0.009, 0.018, 0.009, 6).rotation.x =
        half;
    }
    disc(graphite, r * 0.171, 0.018, 0.023);
    disc(chrome, r * 0.075, 0.012, 0.039);
  }
}

// Loft matching cross-sections, with independent end caps and blended shoulders.
function loft(g, c, sections) {
  const coords = sections.flatMap(([x, ring]) =>
    ring.flatMap(([y, z]) => [x, y, z]),
  );
  const n = sections[0][1].length,
    idx = [];
  for (let j = 0; j < sections.length - 1; j++)
    for (let i = 0; i < n; i++) {
      const a = j * n + i,
        b = j * n + ((i + 1) % n);
      idx.push(a, b, a + n, b, b + n, a + n);
    }
  for (const end of [0, sections.length - 1]) {
    const start = coords.length / 3;
    coords.push(...coords.slice(end * n * 3, (end + 1) * n * 3));
    for (let i = 1; i < n - 1; i++)
      idx.push(start, start + i + (end ? 0 : 1), start + i + (end ? 1 : 0));
  }
  const geo = new T.BufferGeometry();
  geo.setAttribute("position", new T.Float32BufferAttribute(coords, 3));
  geo.setAttribute(
    "uv",
    new T.BufferAttribute(new Float32Array((coords.length / 3) * 2), 2),
  );
  geo.setIndex(idx);
  geo.computeVertexNormals();
  mesh(g, geo, c);
}
function passenger(g, kind, paint) {
  const suv = kind === 1,
    ev = kind === 4;
  const b = (...a) => box(g, ...a);
  const r = suv ? 0.375 : 0.344,
    axle = suv ? 1.33 : 1.29;
  const length = suv ? 2.18 : ev ? 2.015 : 2.15,
    belt = suv ? 1.145 : 1.017;
  const roof = suv ? 1.735 : ev ? 1.51 : 1.43;
  const radius = r + 0.063;
  const xs = [
    -length,
    -length + 0.045,
    -length + 0.155,
    0,
    length - 0.15,
    length - 0.045,
    length,
  ];
  for (const center of [-axle, axle])
    for (let k = 0; k <= 16; k++)
      xs.push(center - radius * Math.cos((k * Math.PI) / 16));
  const width = (x) =>
    0.914 +
    0.034 * Math.exp(-(((Math.abs(x) - axle) / 0.47) ** 2)) -
    0.13 * Math.max(0, (Math.abs(x) - length + 0.23) / 0.23) ** 2;
  const top = (x) =>
    belt +
    0.032 * x -
    0.137 * Math.max(0, (-x - 1.36) / (length - 1.36)) ** 1.7 -
    0.077 * Math.max(0, (x - length + 0.3) / 0.3);
  loft(
    g,
    paint,
    xs
      .sort((a, b) => a - b)
      .map((x) => {
        const dx = Math.abs(Math.abs(x) - axle),
          arch = dx < radius + 0.00001;
        const low = arch
          ? r + Math.sqrt(Math.max(0, radius * radius - dx * dx))
          : 0.255;
        const w = width(x),
          h = top(x);
        const edge = [
          [low, -w + 0.055],
          [low + 0.023, -w + 0.014],
          [low + (h - low) * 0.42, -w + 0.012],
          [h - 0.127, -w],
          [h - 0.077, -w + 0.013],
          [h - 0.029, -w + 0.068],
          [h, -w + 0.19],
          [h + (x < -1.1 ? 0.028 : 0.005), -w + 0.28],
          [h + 0.006, -w + 0.335],
        ];
        return [
          x,
          [
            ...edge,
            [h + 0.014, 0],
            ...edge
              .slice()
              .reverse()
              .map(([y, z]) => [y, -z]),
          ],
        ];
      }),
  );
  b(black, 0, 0.307, 0, axle * 2 + 0.4, 0.135, 1.36);
  const start = suv ? -1.095 : -1.22,
    end = suv ? 1.965 : ev ? 1.83 : 1.71;
  const a = suv ? -0.482 : -0.36,
    d = suv ? 1.52 : ev ? 0.86 : 0.73;
  // Continuous wraparound glazing and a separate painted roof skin.
  const sections = [
    [start, top(start) - 0.05, 0.854],
    [start + 0.132, top(start) + 0.065, 0.843],
    [a - 0.107, roof - 0.131, 0.769],
    [a, roof - 0.058, 0.748],
    [a + 0.2, roof - 0.033, 0.737],
    [d - 0.18, roof - 0.033, 0.736],
    [d, roof - 0.065, 0.747],
    [d + 0.092, roof - 0.105, 0.76],
    [end, top(end) - 0.04, 0.849],
  ];
  loft(
    g,
    glass,
    sections.map(([x, y, w]) => {
      const base = top(x) - 0.091;
      return [
        x,
        [
          [base, -0.858],
          [base + 0.024, -0.861],
          [y - 0.018, -w],
          [y, -w + 0.058],
          [y + 0.018, 0],
          [y, w - 0.058],
          [y - 0.018, w],
          [base + 0.024, 0.861],
          [base, 0.858],
        ],
      ];
    }),
  );
  loft(
    g,
    paint,
    [
      [a - 0.087, -0.062],
      [a + 0.044, -0.015],
      [a + 0.36, 0.01],
      [d - 0.21, 0.003],
      [d, -0.026],
      [d + 0.11, -0.067],
    ].map(([x, dy]) => {
      const h = roof + dy;
      return [
        x,
        [
          [h - 0.071, -0.752],
          [h - 0.025, -0.744],
          [h, -0.666],
          [h + 0.014, 0],
          [h, 0.666],
          [h - 0.025, 0.744],
          [h - 0.071, 0.752],
        ],
      ];
    }),
  );
  const mid = (a + d) / 2;
  b(glass, mid, roof + 0.018, 0, d - a - 0.32, 0.025, 1.21, 0.012);
  b(black, mid + 0.078, roof + 0.033, 0, 0.028, 0.011, 1.22);
  b(paint, d - 0.12, roof + 0.068, 0, 0.165, 0.086, 0.061, 0.026).rotation.z =
    0.27;
  for (const s of [-1, 1]) {
    const rod = (color, x, y, z, X, Y, Z, t) =>
      bar(g, color, [x, y, s * z], [X, Y, s * Z], t);
    for (const x of [-axle, axle]) {
      wheel(g, x, s * 0.819, r, 0.231);
      ring(g, suv ? graphite : paint, x, r, s * 0.913, radius, 0.035, Math.PI);
      ring(g, rubber, x, r, s * 0.885, radius - 0.025, 0.02, Math.PI);
    }
    // Windshield trim, blades and a seam running along each hood shoulder.
    rod(
      black,
      start + 0.103,
      top(start) + 0.062,
      0.026,
      start + 0.121,
      top(start) + 0.077,
      0.666,
      0.012,
    );
    rod(
      graphite,
      start + 0.082,
      top(start) + 0.049,
      0.372,
      start + 0.12,
      top(start) + 0.079,
      0.65,
      0.01,
    );
    const hood = xs.filter((x) => x < start + 0.07 && x > -length + 0.13);
    hood.forEach((x, i) => {
      const next = hood[i + 1];
      if (next)
        rod(
          graphite,
          x,
          top(x) + 0.002,
          width(x) - 0.19,
          next,
          top(next) + 0.002,
          width(next) - 0.19,
          0.005,
        );
    });
    rod(paint, start, top(start) - 0.038, 0.829, a, roof - 0.051, 0.736, 0.048);
    rod(
      paint,
      d - 0.035,
      roof - 0.101,
      0.766,
      end - 0.142,
      top(end) - 0.039,
      0.86,
      0.064,
    );
    rod(paint, d, roof - 0.054, 0.742, end, top(end) - 0.032, 0.838, 0.073);
    rod(
      black,
      0.181,
      top(0.18) - 0.037,
      0.852,
      0.216,
      roof - 0.039,
      0.749,
      0.044,
    );
    rod(
      black,
      d - 0.135,
      top(d) - 0.042,
      0.85,
      d - 0.24,
      roof - 0.041,
      0.747,
      0.025,
    );
    rod(
      chrome,
      start,
      top(start) - 0.034,
      0.859,
      end,
      top(end) - 0.028,
      0.86,
      0.014,
    );
    rod(graphite, -0.84, 0.246, 0.875, 0.84, 0.246, 0.875, suv ? 0.077 : 0.046);
    rod(chrome, -0.782, 0.258, 0.938, 0.782, 0.258, 0.938, 0.012);
    for (const x of [-0.799, 0.18, 0.829]) {
      rod(
        graphite,
        x,
        0.313,
        width(x) - 0.014,
        x,
        top(x) - 0.087,
        width(x) + 0.002,
        0.006,
      );
    }
    for (const x of [0.023, 0.726])
      b(
        suv ? chrome : graphite,
        x,
        top(x) - 0.139,
        s * width(x),
        0.171,
        0.036,
        0.035,
        0.015,
      );
    rod(graphite, -0.78, belt - 0.04, 0.86, -0.716, belt + 0.06, 1.008, 0.028);
    b(black, -0.722, belt + 0.076, s * 1.01, 0.19, 0.105, 0.204, 0.048);
    b(paint, -0.749, belt + 0.103, s * 1.014, 0.157, 0.072, 0.205, 0.033);
    b(chrome, -0.625, belt + 0.082, s * 1.02, 0.012, 0.064, 0.146);
    if (suv) {
      rod(alloy, a + 0.01, roof + 0.08, 0.669, d, roof + 0.08, 0.669, 0.024);
      for (const x of [a + 0.12, d - 0.14])
        b(graphite, x, roof + 0.034, s * 0.669, 0.208, 0.104, 0.069, 0.025);
    }
    // Swept lamps, lower intakes, indicators and rear reflectors.
    const y = top(-length) - 0.135;
    b(black, -length - 0.008, y, s * 0.594, 0.057, 0.139, 0.386, 0.026);
    b(white, -length - 0.043, y + 0.035, s * 0.59, 0.021, 0.032, 0.354);
    for (const z of [0.534, 0.676])
      bar(
        g,
        chrome,
        [-length - 0.051, y - 0.023, s * z],
        [-length - 0.021, y - 0.023, s * z],
        0.039,
        14,
      );
    b(gold, -length - 0.044, y - 0.014, s * 0.765, 0.014, 0.065, 0.027);
    b(black, -length - 0.012, 0.427, s * 0.642, 0.054, 0.147, 0.209, 0.024);
    b(white, -length - 0.044, 0.466, s * 0.642, 0.015, 0.023, 0.149);
    b(red, length + 0.014, belt - 0.158, 0.6 * s, 0.054, 0.124, 0.394, 0.026);
    b(white, length + 0.045, belt - 0.164, 0.616 * s, 0.012, 0.019, 0.205);
    b(red, length - 0.134, 0.433, 0.851 * s, 0.174, 0.041, 0.045);
    if (!ev)
      bar(
        g,
        chrome,
        [length - 0.158, 0.267, s * 0.581],
        [length + 0.033, 0.267, s * 0.581],
        0.056,
        16,
      );
  }
  b(graphite, -length, 0.3, 0, 0.078, 0.103, 1.56, 0.03);
  b(black, -length - 0.022, 0.456, 0, 0.069, 0.177, 0.937, 0.032);
  if (!ev) {
    b(
      black,
      -length - 0.023,
      top(-length) - 0.165,
      0,
      0.067,
      0.215,
      0.778,
      0.029,
    );
    for (let i = -4; i <= 4; i++)
      b(
        alloy,
        -length - 0.063,
        top(-length) - 0.164,
        i * 0.079,
        0.011,
        0.157,
        0.015,
      );
  } else
    b(white, -length - 0.021, top(-length) - 0.101, 0, 0.049, 0.027, 0.848);
  b(
    chrome,
    -length - 0.076,
    top(-length) - 0.147,
    0,
    0.021,
    0.083,
    0.101,
    0.01,
  ).rotation.x = 0.72;
  if (suv) {
    b(paint, d + 0.104, roof - 0.011, 0, 0.258, 0.069, 1.521, 0.027);
    b(red, d + 0.239, roof - 0.014, 0, 0.013, 0.03, 0.572);
  } else {
    b(
      paint,
      length - 0.111,
      top(length) + 0.081,
      0,
      0.148,
      0.046,
      1.507,
      0.019,
    );
  }
  b(graphite, length, 0.319, 0, 0.053, 0.154, 1.59, 0.025);
  b(red, length + 0.012, belt - 0.137, 0, 0.033, 0.03, 0.934);
  for (const s of [-1, 1]) {
    const y = s < 0 ? 0.503 : 0.628;
    b(white, s * (length + 0.069), y, 0, 0.019, 0.114, 0.44);
    for (let n = -3; n <= 3; n++)
      b(graphite, s * (length + 0.08), y, n * 0.043, 0.008, 0.047, 0.016);
  }
}
function motorcycle(g, paint) {
  const b = (...a) => box(g, ...a);
  for (const s of [-1, 1]) {
    wheel(g, 0.78 * s, 0, 0.32, 0.155, true);
    const fork = (c, x, y, X, Y, r, z = 0.124) =>
      bar(g, c, [x, y, s * z], [X, Y, s * z], r);
    fork(chrome, -0.78, 0.32, -0.49, 1.23, 0.031);
    fork(gold, -0.69, 0.58, -0.52, 1.146, 0.046);
    fork(graphite, 0.78, 0.32, 0.042, 0.442, 0.055);
    fork(orange, 0.08, 0.447, -0.48, 1.036, 0.036, 0.19);
    fork(orange, -0.48, 1.036, 0.384, 0.74, 0.038, 0.18);
    fork(orange, 0.08, 0.447, 0.384, 0.74, 0.031, 0.185);
    fork(graphite, 0.16, 0.63, 0.802, 0.958, 0.035);
    fork(alloy, -0.514, 1.231, -0.583, 1.458, 0.016, 0.314);
    b(black, -0.591, 1.465, s * 0.328, 0.071, 0.092, 0.152, 0.031);
    b(rubber, -0.47, 1.24, s * 0.378, 0.068, 0.06, 0.196, 0.026);
    b(gold, -0.641, 1.066, s * 0.179, 0.073, 0.043, 0.055);
    cyl(
      g,
      graphite,
      0.005,
      0.467,
      s * 0.192,
      0.166,
      0.081,
      0.166,
      16,
    ).rotation.x = half;
    cyl(g, alloy, 0.005, 0.467, s * 0.239, 0.097, 0.014, 0.097, 14).rotation.x =
      half;
    bar(g, chrome, [0.18, 0.265, s * 0.226], [0.818, 0.463, s * 0.24], 0.061);
    bar(g, black, [0.49, 0.36, s * 0.227], [0.868, 0.484, s * 0.25], 0.081);
    bar(g, alloy, [0.839, 0.472, s * 0.25], [0.89, 0.493, s * 0.25], 0.069);
  }
  b(black, 0, 0.53, 0, 0.61, 0.47, 0.348, 0.082);
  for (let j = 0; j < 6; j++)
    b(alloy, -0.183, 0.499 + j * 0.041, 0, 0.266, 0.017, 0.387);
  b(paint, -0.217, 0.891, 0, 0.633, 0.395, 0.504, 0.165).rotation.z = -0.15;
  cyl(g, chrome, -0.19, 1.097, 0, 0.073, 0.015);
  b(black, 0.361, 0.892, 0, 0.757, 0.124, 0.372, 0.058).rotation.z = 0.176;
  b(paint, 0.647, 0.871, 0, 0.555, 0.15, 0.332, 0.063).rotation.z = 0.253;
  b(red, 0.912, 0.942, 0, 0.055, 0.081, 0.268);
  b(graphite, -0.504, 1.225, 0, 0.051, 0.058, 0.801);
  b(glass, -0.649, 1.175, 0, 0.072, 0.317, 0.291, 0.034).rotation.z = -0.41;
  bar(g, graphite, [-0.571, 1.028, 0], [-0.749, 1.028, 0], 0.146, 24);
  bar(g, white, [-0.749, 1.028, 0], [-0.765, 1.028, 0], 0.113, 24);
  b(paint, -0.801, 0.709, 0, 0.502, 0.058, 0.215, 0.028).rotation.z = 0.033;
}
function commercial(g, tow, paint) {
  const b = (...a) => box(g, ...a);
  b(graphite, 0, 0.489, 0, 5.64, 0.251, 1.62, 0.06);
  b(paint, -1.95, 0.937, 0, 1.91, 0.734, 1.995, 0.134);
  b(glass, -1.93, 1.719, 0, 1.797, 1.08, 1.877, 0.134);
  b(paint, -1.919, 2.263, 0, 1.842, 0.173, 1.991, 0.08);
  b(graphite, -2.841, 2.17, 0, 0.234, 0.087, 1.891, 0.024);
  b(graphite, -2.911, 0.525, 0, 0.117, 0.22, 1.918, 0.045);
  b(black, -2.894, 0.933, 0, 0.068, 0.48, 1.11, 0.031);
  for (let j = 0; j < 4; j++)
    b(alloy, -2.935, 0.773 + j * 0.103, 0, 0.022, 0.023, 1.02);
  b(white, -2.98, 0.536, 0, 0.019, 0.117, 0.447);
  for (const s of [-1, 1]) {
    for (const x of [-1.94, 1.56, 2.36]) {
      wheel(g, x, s * 0.936, 0.38, 0.245);
      if (x < 0) ring(g, graphite, x, 0.38, s * 0.999, 0.446, 0.051, Math.PI);
    }
    b(black, -2.888, 0.813, s * 0.747, 0.102, 0.23, 0.281, 0.032);
    for (const z of [0.692, 0.799])
      bar(g, white, [-2.953, 0.819, s * z], [-2.933, 0.819, s * z], 0.048, 14);
    b(gold, -2.948, 0.738, s * 0.754, 0.02, 0.036, 0.223);
    for (const x of [-2.719, -1.133])
      b(paint, x, 1.713, s * 0.923, 0.153, 1.077, 0.117);
    b(graphite, -1.518, 1.704, s * 0.942, 0.049, 1.006, 0.036);
    b(graphite, -1.349, 1.11, s, 0.2, 0.049, 0.032);
    b(white, -1.943, 0.927, s, 1.593, 0.081, 0.019);
    b(chrome, -1.955, 0.269, s * 0.907, 0.88, 0.084, 0.265);
    bar(g, black, [-2.63, 1.98, s * 0.942], [-2.712, 1.922, s * 1.185], 0.026);
    b(black, -2.695, 1.75, s * 1.163, 0.128, 0.442, 0.155, 0.047);
    b(alloy, -2.624, 1.745, s * 1.161, 0.021, 0.35, 0.128);
    bar(g, black, [-2.84, 1.326, s * 0.159], [-2.84, 1.408, s * 0.778], 0.019);
    b(graphite, 0.165, 0.55, s * 0.85, 1.41, 0.473, 0.241, 0.058);
    for (const x of [-0.36, 0.686])
      b(chrome, x, 0.55, s * 0.974, 0.036, 0.405, 0.01);
    b(red, 2.903, 0.477, s * 0.748, 0.042, 0.163, 0.358);
  }
  if (!tow) {
    b(0xd3d8d6, 1, 1.882, 0, 3.711, 2.176, 2.044, 0.043);
    for (const s of [-1, 1]) {
      for (let i = 0; i < 14; i++)
        b(0xd9dcdb, -0.711 + i * 0.261, 1.9, s * 1.026, 0.043, 1.926, 0.021);
      for (const y of [0.896, 2.903])
        b(alloy, 1, y, s * 1.033, 3.725, 0.065, 0.051);
      b(paint, 1, 1.092, s * 1.042, 3.644, 0.113, 0.023);
      b(chrome, 2.873, 1.872, s * 0.513, 0.051, 2, 0.075);
      b(graphite, 2.865, 1.884, s * 0.04, 0.02, 2.1, 0.022);
      for (const y of [1.122, 1.86, 2.619])
        b(alloy, 2.895, y, s * 0.896, 0.044, 0.067, 0.238);
    }
    for (let j = 0; j < 9; j++)
      b(0xa3afaf, -0.615 + j * 0.396, 2.976, 0, 0.069, 0.029, 1.77);
  } else {
    b(alloy, 1, 0.829, 0, 3.962, 0.208, 2.066, 0.028);
    b(orange, -0.699, 1.487, 0, 0.264, 1.34, 1.913);
    b(black, -1.924, 2.395, 0, 0.359, 0.119, 1.588);
    for (const s of [-1, 1]) {
      b(gold, -1.923, 2.517, s * 0.531, 0.325, 0.151, 0.439, 0.054);
      b(graphite, 1, 0.958, s * 0.72, 3.834, 0.068, 0.442);
      for (let i = 0; i < 16; i++)
        b(alloy, -0.74 + i * 0.232, 0.997, s * 0.72, 0.07, 0.017, 0.396);
      for (let i = 0; i < 11; i++)
        b(
          i % 2 ? black : gold,
          -0.759 + i * 0.347,
          0.824,
          s * 1.051,
          0.346,
          0.133,
          0.042,
        );
      bar(
        g,
        chrome,
        [-0.479, 1.029, s * 0.206],
        [0.769, 2.106, s * 0.206],
        0.049,
      );
      bar(
        g,
        graphite,
        [-0.479, 1.029, s * 0.206],
        [0.124, 1.551, s * 0.206],
        0.085,
      );
      b(black, -0.515, 1.475, s * 0.469, 0.142, 1.03, 0.238);
    }
    b(graphite, 0.13, 1.81, 0, 2.63, 0.23, 0.291).rotation.z = 0.47;
    b(orange, 0.83, 2.23, 0, 1.32, 0.25, 0.31).rotation.z = 0.47;
    cyl(g, graphite, 1.398, 2.453, 0, 0.125, 0.395).rotation.x = half;
    bar(g, black, [1.493, 2.481, 0], [1.493, 1.621, 0], 0.024);
    ring(g, gold, 1.494, 1.49, 0, 0.126, 0.031, Math.PI * 1.69).rotation.z =
      half;
  }
}
export function vehicle(kind) {
  const g = group(),
    paint = [0xf2f1ea, orange, orange, 0xffb322, 0x38afa4, orange][kind];
  if (kind === 2) motorcycle(g, paint);
  else if (kind === 3 || kind === 5) commercial(g, kind === 5, paint);
  else passenger(g, kind, paint);
  g.traverse((m) => {
    if (!m.isMesh) return;
    const c = m.material.color.getHex();
    m.material = material(c);
    const shiny = c === chrome || c === alloy;
    m.material.metalness = shiny ? 0.74 : c === paint ? 0.31 : 0.09;
    m.material.roughness =
      c === glass
        ? 0.124
        : shiny
          ? 0.256
          : c === paint
            ? 0.238
            : c === rubber
              ? 0.92
              : 0.55;
    if (c === white || c === red || c === gold)
      m.material.emissive.setHex(c).multiplyScalar(0.23);
  });
  bake(g);
  for (const m of g.children) {
    const original = m.geometry;
    original.deleteAttribute("uv");
    m.geometry = mergeVertices(original);
    original.dispose();
  }
  return g;
}
