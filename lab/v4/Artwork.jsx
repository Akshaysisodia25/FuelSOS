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
import { imagePath } from "../../src/Discovery.jsx";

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
  const src = fallbacks[index] && imagePath("service" + index);
  return (
    <span className={"art item" + index} aria-hidden="true">
      <Illustration key={src} index={index} src={src} />
    </span>
  );
}

// Discovery owns the card markup. Handle only its images, never Leaflet tiles.
export function recoverProviderImage(event) {
  const image = event.target;
  if (!image.matches(".providers button > img")) return;
  if (image.classList.contains("providerFallback")) {
    image.style.visibility = "hidden";
    return;
  }
  const assets = globalThis.previewAssets;
  const icon =
    image.src === assets.shop3 ? 1 : image.src === assets.shop2 ? 3 : 4;
  image.classList.add("providerFallback");
  image.src = assets["service" + icon];
}
