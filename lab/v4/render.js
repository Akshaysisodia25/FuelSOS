import * as T from "three";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";
import { town } from "./town.js";
import { parked, stops } from "./layout.js";
const cache = new Map();
function load(kind) {
  if (!cache.has(kind))
    cache.set(
      kind,
      new GLTFLoader().loadAsync("/car" + kind + ".glb").then((g) => g.scene),
    );
  return cache.get(kind).then((g) => g.clone());
}
export function mount(host, { select, garage, ready }) {
  const canvas = host.querySelector("canvas");
  const renderer = new T.WebGLRenderer({
    canvas,
    antialias: true,
    alpha: true,
    powerPreference: "low-power",
  });
  const lightMode = innerWidth < 750 || navigator.hardwareConcurrency < 5;
  renderer.setPixelRatio(Math.min(lightMode ? 1.12 : 1.65, devicePixelRatio));
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = T.PCFSoftShadowMap;
  renderer.shadowMap.autoUpdate = false;
  const scene = new T.Scene(),
    camera = new T.OrthographicCamera(-1, 1, 1, -1, 0.1, 120);
  const sun = new T.DirectionalLight(0xfff2dd, 2.23);
  sun.position.set(-12, 22, 6);
  sun.castShadow = true;
  const range = garage ? 4 : 16;
  Object.assign(sun.shadow.camera, {
    left: -range,
    right: range,
    top: range,
    bottom: -range,
    near: 1,
    far: 62,
  });
  sun.shadow.mapSize.setScalar(lightMode || garage ? 1024 : 2048);
  sun.shadow.normalBias = 0.026;
  sun.shadow.bias = -0.00022;
  sun.shadow.radius = 3;
  scene.add(sun, new T.HemisphereLight(0xfffbf3, 0xffe4cf, 1.83));
  const markers = Array.from(host.querySelectorAll(".stopPin"));
  let alive = true,
    route,
    car,
    world,
    vehicle,
    serial = 0,
    dirty = true,
    last = 0,
    visible = true,
    frame,
    drag,
    dx = 0,
    dy = 0;
  let yaw = garage ? -0.72 : 0.395,
    tilt = garage ? 0.265 : 0.702,
    targetYaw = yaw,
    targetTilt = tilt,
    zoom = 1,
    targetZoom = 1,
    pan = 0,
    panY = 0;
  const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
  let displayed = false;
  const queue = () => {
    dirty = true;
    if (!frame && visible && alive) frame = requestAnimationFrame(draw);
  };
  const requestShadow = () => {
    renderer.shadowMap.needsUpdate = true;
    queue();
  };
  const fallback = () => {
    if (alive) ready(false);
  };
  function swap(kind) {
    const id = ++serial;
    load(kind)
      .then((g) => {
        if (id !== serial || !alive) return;
        if (vehicle) scene.remove(vehicle);
        vehicle = g;
        g.scale.setScalar([1, 1, 1.63, 0.73, 1][kind]);
        g.position.y = 0.03;
        g.traverse((o) => {
          if (o.isMesh) o.castShadow = true;
        });
        scene.add(g);
        yaw = targetYaw - (reduce ? 0 : 0.7);
        requestShadow();
      })
      .catch(fallback);
  }
  if (garage) {
    const plane = new T.Mesh(
      new T.PlaneGeometry(18, 18),
      new T.ShadowMaterial({ opacity: 0.2 }),
    );
    plane.rotation.x = -Math.PI / 2;
    plane.receiveShadow = true;
    scene.add(plane);
    swap(garage.kind);
  } else {
    const data = town();
    world = data.world;
    route = data.route;
    scene.add(world);
    parked.forEach(([kind, x, z, angle, k]) =>
      load(kind)
        .then((g) => {
          if (!alive) return;
          g.position.set(
            x,
            Math.abs(x) > 2 && Math.abs(z) > 2 ? 0.14 : 0.06,
            z,
          );
          g.rotation.y = angle;
          g.scale.setScalar(k);
          g.traverse((o) => {
            if (o.isMesh) o.castShadow = true;
          });
          scene.add(g);
          requestShadow();
        })
        .catch(fallback),
    );
    load(4)
      .then((g) => {
        if (alive) {
          car = g;
          car.scale.setScalar(0.56);
          scene.add(g);
          queue();
        }
      })
      .catch(fallback);
  }
  function size() {
    const w = host.clientWidth,
      h = host.clientHeight;
    if (!h || !w) return;
    renderer.setSize(w, h, false);
    const space =
      garage || innerWidth <= 700
        ? 0
        : document.querySelector(".vPanel").offsetWidth + 30;
    const ratio = w / h,
      span = garage
        ? Math.max(6.45, ratio * 3.1)
        : Math.max((22.8 * w) / (w - space), ratio * 17.8);
    camera.left = -span / 2 - (space * span) / w / 2;
    camera.right = span / 2 - (space * span) / w / 2;
    camera.top = span / ratio / 2;
    camera.bottom = -camera.top;
    queue();
  }
  const obs = new ResizeObserver(size);
  obs.observe(host);
  size();
  const watch = new IntersectionObserver(([e]) => {
    visible = e.isIntersecting;
    if (visible) queue();
  });
  watch.observe(host);
  const point = new T.Vector3();
  function draw(now) {
    frame = null;
    if (!visible || !alive) return;
    const moving =
      Math.abs(yaw - targetYaw) +
        Math.abs(tilt - targetTilt) +
        Math.abs(zoom - targetZoom) >
      0.0004;
    const ambient =
      car &&
      !reduce &&
      !document.hidden &&
      !document.querySelector("dialog[open]");
    if (ambient || moving) frame = requestAnimationFrame(draw);
    if (!dirty && !moving && (!ambient || now - last < (lightMode ? 65 : 42)))
      return;
    const t = reduce
      ? 1
      : 1 - Math.exp(-Math.max(10, Math.min(48, now - last)) * 0.013);
    last = now;
    dirty = false;
    yaw += (targetYaw - yaw) * t;
    tilt += (targetTilt - tilt) * t;
    zoom += (targetZoom - zoom) * t;
    const r = 34 * Math.cos(tilt),
      y = garage ? 0.92 : 0;
    camera.position.set(
      r * Math.sin(yaw) + pan,
      34 * Math.sin(tilt) + y,
      r * Math.cos(yaw) + panY,
    );
    camera.lookAt(pan, y, panY);
    camera.zoom = zoom;
    camera.updateProjectionMatrix();
    camera.updateMatrixWorld();
    if (car) {
      const a = reduce ? 0.42 : (now % 47000) / 47000,
        v = route.getTangentAt(a);
      car.position.copy(route.getPointAt(a));
      car.position.y = 0.06;
      car.rotation.y = Math.atan2(v.z, -v.x);
    }
    markers.forEach((el, i) => {
      point.set(...stops[i].slice(0, 3)).project(camera);
      el.style.left = (point.x + 1) * 50 + "%";
      el.style.top = (1 - point.y) * 50 + "%";
      el.hidden = Math.abs(point.x) > 0.94 || point.y > 0.8 || point.y < -0.94;
    });
    renderer.render(scene, camera);
    if (!displayed) {
      ready(true);
      displayed = true;
    }
  }
  function move(action) {
    if (action === "reset") {
      targetYaw = 0.395;
      targetTilt = 0.702;
      targetZoom = 1;
      pan = panY = 0;
    } else if (typeof action === "number")
      targetZoom = T.MathUtils.clamp(targetZoom + action, 0.76, 1.86);
    else
      targetYaw = garage
        ? targetYaw + 0.8
        : T.MathUtils.clamp(
            targetYaw + (action === "left" ? -0.27 : 0.27),
            -0.68,
            1.31,
          );
    queue();
  }
  function down(e) {
    if (e.button !== 0) return;
    drag = [e.clientX, e.clientY, targetYaw, targetTilt];
    canvas.setPointerCapture(e.pointerId);
  }
  function motion(e) {
    if (!drag) return;
    dx = e.clientX - drag[0];
    dy = e.clientY - drag[1];
    targetYaw = garage
      ? drag[2] - dx * 0.011
      : T.MathUtils.clamp(drag[2] - dx * 0.006, -0.68, 1.31);
    targetTilt = T.MathUtils.clamp(
      drag[3] + dy * 0.004,
      garage ? 0.12 : 0.46,
      garage ? 0.7 : 1.12,
    );
    queue();
  }
  function end(e) {
    if (!drag) return;
    const click = Math.hypot(e.clientX - drag[0], e.clientY - drag[1]) < 6;
    drag = null;
    if (garage || !click) return;
    const rect = canvas.getBoundingClientRect();
    const ray = new T.Raycaster();
    ray.setFromCamera(
      {
        x: ((e.clientX - rect.left) / rect.width) * 2 - 1,
        y: 1 - ((e.clientY - rect.top) / rect.height) * 2,
      },
      camera,
    );
    const hit = ray.intersectObjects(scene.children, true)[0]?.point;
    if (!hit) return;
    for (const [x, , z, id] of stops)
      if (Math.abs(hit.x - x) < 2.76 && Math.abs(hit.z - z) < 2.4) {
        select(id);
        return;
      }
    if (Math.abs(hit.x + 0.65) < 1 && Math.abs(hit.z) < 1.6) select("garage");
  }
  const modalObserver = new MutationObserver(queue);
  modalObserver.observe(document.body, {
    subtree: true,
    attributes: true,
    attributeFilter: ["open"],
  });
  const events = {
    pointerdown: down,
    pointermove: motion,
    pointerup: end,
    pointercancel: () => {
      drag = null;
    },
    webglcontextlost: fallback,
  };
  Object.entries(events).forEach(([type, f]) =>
    canvas.addEventListener(type, f),
  );
  document.addEventListener("visibilitychange", queue);
  return {
    move,
    swap,
    dispose() {
      modalObserver.disconnect();
      alive = false;
      watch.disconnect();
      obs.disconnect();
      cancelAnimationFrame(frame);
      document.removeEventListener("visibilitychange", queue);
      Object.entries(events).forEach(([type, f]) =>
        canvas.removeEventListener(type, f),
      );
      world?.traverse((o) => o.geometry?.dispose());
      sun.shadow.dispose();
      renderer.dispose();
    },
  };
}
