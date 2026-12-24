import { useState } from "react";
import {
  Fuel,
  Truck,
  Disc,
  BatteryCharging,
  Wrench,
  KeyRound,
  PlugZap,
  TriangleAlert,
  CalendarCheck,
  Car,
} from "lucide-react";
import { serviceIcons } from "./serviceIcons.js";

export { Scene } from "../../src/Artwork.jsx";

const fallbacks = [
  Fuel,
  Truck,
  Disc,
  BatteryCharging,
  Wrench,
  KeyRound,
  PlugZap,
  TriangleAlert,
  CalendarCheck,
];

function Illustration({ index, src }) {
  const [failed, setFailed] = useState(false);
  if (!src || failed) {
    const Icon = fallbacks[index] ?? Car;
    return <Icon className="serviceFallback" strokeWidth={1.8} />;
  }
  return (
    <>
      <img src={src} alt="" onError={() => setFailed(true)} />
      <i />
    </>
  );
}

export function ServiceArt({ index }) {
  const src = serviceIcons[index]?.url;
  return (
    <span className={"art item" + index} aria-hidden="true">
      <Illustration key={src} index={index} src={src} />
    </span>
  );
}
