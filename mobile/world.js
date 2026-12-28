import { mount } from "../lab/v4/render.js";
import { stops } from "../lab/v4/layout.js";
const host = document.querySelector("main");
function send(id) {
  if (window.ReactNativeWebView)
    window.ReactNativeWebView.postMessage(String(id));
  else window.parent.postMessage({ fuelWorld: id }, "*");
}
try {
  for (const [, , , id, name] of stops) {
    const pin = document.createElement("button");
    pin.className = "stopPin";
    pin.textContent = name;
    pin.onclick = () => send(id);
    host.appendChild(pin);
  }
  const scene = mount(host, {
    select: send,
    ready: (ok) => send(ok ? "ready" : "fallback"),
  });
  const button = (id) => document.getElementById(id);
  button("light").onclick = () => {
    const night = document.documentElement.toggleAttribute("data-night");
    button("light").textContent = night ? "Day" : "Night";
    window.dispatchEvent(new Event("fuelsos-theme"));
  };
  for (const [id, action] of [
    ["minus", -0.21],
    ["plus", 0.21],
    ["reset", "reset"],
  ])
    button(id).onclick = () => scene.move(action);
} catch {
  send("fallback");
}
