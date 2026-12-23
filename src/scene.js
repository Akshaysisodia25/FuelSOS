import * as T from "three";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";
export function render(host, stage, radius, update) {
  const renderer = new T.WebGLRenderer({ antialias: true, alpha: true });
  renderer.setPixelRatio(Math.min(devicePixelRatio, 1.5));
  const scene = new T.Scene();
  const camera = new T.PerspectiveCamera(39, 1, 0.1, 100);
  const materials = new Map();
  const cube = new T.BoxGeometry();
  const rounded = new RoundedBoxGeometry(1, 1, 1, 3, 0.16);
  const wheel = new T.CylinderGeometry(0.26, 0.26, 0.18, 20);
  function mesh(parent, geometry, color, x, y, z) {
    if (!materials.has(color))
      materials.set(
        color,
        new T.MeshStandardMaterial({ color, roughness: 0.55 }),
      );
    const item = new T.Mesh(geometry, materials.get(color));
    item.position.set(x, y, z);
    parent.add(item);
    return item;
  }
  function box(parent, color, x, y, z, w, h, d, soft = false) {
    const item = mesh(parent, soft ? rounded : cube, color, x, y, z);
    item.scale.set(w, h, d);
    return item;
  }
  const orange = 0xff5918;
  const sun = new T.DirectionalLight(0xffdec2, 3);
  sun.position.set(6, 12, 3);
  scene.add(sun, new T.HemisphereLight(0xe7ecff, 0x555566, 1.7));
  scene.fog = new T.FogExp2(0x101113, 0.039);
  box(scene, 0x1c2024, 0, -0.25, 0, 50, 0.4, 60);
  const buildings = new T.InstancedMesh(
    cube,
    new T.MeshStandardMaterial({ color: 0x33383e }),
    168,
  );
  const block = new T.Object3D();
  let count = 0;
  scene.add(buildings);
  for (let x = -6; x <= 6; x++) {
    for (let z = -7; z <= 7; z++) {
      if (!x || !z) continue;
      const height =
        0.3 + Math.abs(Math.sin(x * 41 + z * 7)) * (stage === 2 ? 4 : 1.5);
      block.position.set(x * 3, height / 2, z * 3);
      block.scale.set(2.4, height, 2.35);
      block.updateMatrix();
      buildings.setMatrixAt(count++, block.matrix);
    }
  }
  for (let z = -30; z < 30; z += 2)
    box(scene, 0xdddddd, 0, 0, z, 0.06, 0.02, 0.8);
  const van = new T.Group();
  scene.add(van);
  const car = stage === 2;
  box(van, car ? 0xb9bec4 : orange, 0, 0.47, 0, 1.44, 0.54, 3, true);
  box(
    van,
    0x142331,
    0,
    0.92,
    0.15,
    1.29,
    car ? 0.55 : 0.92,
    car ? 1.75 : 2.35,
    true,
  );
  box(
    van,
    car ? 0x949aa0 : 0xffffff,
    0,
    car ? 1.18 : 1.39,
    0.18,
    1.25,
    0.1,
    car ? 1.35 : 2.3,
    true,
  );
  if (!car) box(van, 0xf5eee3, 0, 1, 0.72, 1.4, 0.94, 1.52, true);
  for (const side of [-1, 1]) {
    for (const z of [-0.98, 0.98]) {
      mesh(van, wheel, 0x090a0d, side * 0.69, 0.29, z).rotation.z = Math.PI / 2;
      const hub = mesh(van, wheel, 0x929394, side * 0.72, 0.29, z);
      hub.scale.set(0.55, 1, 0.55);
      hub.rotation.z = Math.PI / 2;
    }
    box(van, 0xff2211, side * 0.45, 0.62, 1.5, 0.46, 0.1, 0.03);
    box(van, 0xffefca, side * 0.45, 0.62, -1.5, 0.45, 0.12, 0.03);
  }
  if (car) {
    box(van, 0xff2200, 0, 0.64, 1.51, 1.22, 0.045, 0.03);
    box(van, 0x101115, 0, 0.28, 1.47, 1.24, 0.17, 0.09, true);
    box(van, 0xe2ded6, 0, 0.46, 1.51, 0.36, 0.12, 0.02);
    for (const side of [-1, 1]) {
      box(van, 0x16181b, side * 0.76, 0.88, -0.59, 0.2, 0.12, 0.19, true);
      box(van, 0x111317, side * 0.65, 0.92, 0.15, 0.04, 0.5, 0.085);
    }
  }
  const ring = mesh(scene, new T.RingGeometry(0.97, 1, 96), orange, 0, 0.06, 0);
  ring.rotation.x = -Math.PI / 2;
  ring.visible = !stage;
  if (!stage) {
    van.scale.setScalar(0.45);
    for (const [x, z] of [
      [1.5, 0],
      [0, 4],
      [-7, 0],
    ]) {
      if (Math.hypot(x, z) > radius) continue;
      box(scene, orange, x, 0.65, z, 0.1, 1.3, 0.1);
      mesh(scene, new T.SphereGeometry(0.28), orange, x, 1.4, z);
    }
  }
  if (stage === 1) box(scene, orange, 0.55, 0.02, 0, 0.16, 0.02, 17);
  host.append(renderer.domElement);
  function resize() {
    camera.aspect =
      renderer.domElement.clientWidth / renderer.domElement.clientHeight;
    camera.updateProjectionMatrix();
    renderer.setSize(
      renderer.domElement.clientWidth,
      renderer.domElement.clientHeight,
      false,
    );
  }
  const observer = new ResizeObserver(resize);
  observer.observe(host);
  resize();
  const start = performance.now();
  let previous = -1;
  renderer.setAnimationLoop((now) => {
    const t = (now - start) / 1000;
    if (stage === 1 && previous === 0) return;
    const progress = Math.min(1, t / 16);
    if (stage === 0) {
      ring.scale.setScalar(radius * Math.min(1, 0.15 + t * 0.6));
      camera.position.set(9 + Math.sin(t * 0.3) * 2, 14, 14);
      camera.lookAt(0, 0, 0);
    } else {
      van.position.z = car ? 9 - ((t * 2) % 20) : 8 - progress * 16;
      van.position.x = 0.55;
      const minutes = Math.ceil(8 * (1 - progress));
      if (!car && minutes !== previous) {
        previous = minutes;
        update(minutes);
      }
      camera.position.set(
        car ? 1.45 : 2.2,
        car ? 1.9 : 6,
        van.position.z + (car ? 4.6 : 7),
      );
      camera.lookAt(0.55, 0.7, van.position.z - 1);
    }
    renderer.render(scene, camera);
  });
  return () => {
    renderer.setAnimationLoop(null);
    observer.disconnect();
    const geometries = new Set([cube, rounded, wheel]);
    scene.traverse((item) => {
      if (item.geometry) geometries.add(item.geometry);
    });
    geometries.forEach((g) => g.dispose());
    materials.forEach((m) => m.dispose());
    buildings.material.dispose();
    buildings.dispose();
    renderer.dispose();
    renderer.domElement.remove();
  };
}
