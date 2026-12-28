import { useState } from "react";
import { Moon, Sun } from "lucide-react";
import "./night.css";

const root = document.documentElement;
const key = "fuelsos-v5-theme";
try {
  if (localStorage.getItem(key) === "night") root.dataset.night = "";
} catch {}
export function Theme() {
  const [night, set] = useState(() => root.hasAttribute("data-night"));
  function toggle() {
    const next = !night;
    root.toggleAttribute("data-night", next);
    set(next);
    try {
      localStorage.setItem(key, next ? "night" : "day");
    } catch {}
    window.dispatchEvent(new Event("fuelsos-theme"));
  }
  return (
    <button
      type="button"
      className="cityTheme"
      aria-label="Dark mode"
      aria-pressed={night}
      title={night ? "Switch to daylight" : "Switch to night"}
      onClick={toggle}
    >
      {night ? <Sun /> : <Moon />}
    </button>
  );
}
