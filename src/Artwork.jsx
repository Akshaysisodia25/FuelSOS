import { MapPin } from "lucide-react";
import { imagePath } from "./Discovery.jsx";
import { useRef } from "react";

export function Scene({ locate }) {
  const scene = useRef();
  function follow(e) {
    if (
      e.pointerType !== "mouse" ||
      matchMedia("(prefers-reduced-motion: reduce)").matches
    )
      return;
    const box = scene.current.getBoundingClientRect();
    const dx = (e.clientX - box.left) / box.width - 0.5;
    const dy = (e.clientY - box.top) / box.height - 0.5;
    scene.current.style.setProperty("--x", dx * 12 + "px");
    scene.current.style.setProperty("--y", dy * 8 + "px");
  }
  return (
    <div
      className="scene"
      ref={scene}
      onPointerMove={follow}
      onPointerLeave={() => {
        scene.current.style.removeProperty("--x");
        scene.current.style.removeProperty("--y");
      }}
    >
      <div className="street">
        <img
          src={imagePath("roadside")}
          alt="Orange car at a petrol station with a roadside assistance truck"
          fetchPriority="high"
        />
        <i className="beacon" />
      </div>
      <button aria-label="Change pickup location" onClick={locate}>
        <MapPin />
      </button>
    </div>
  );
}
export function ServiceArt({ index }) {
  return (
    <span className={"art item" + index} aria-hidden="true">
      <img src={imagePath("service" + index)} alt="" />
      <i />
    </span>
  );
}
