import { useEffect, useRef, useState } from "react";
import { places } from "./places.js";

let library;
function leaflet() {
  if (!library)
    library = new Promise((resolve, reject) => {
      const script = document.createElement("script");
      script.src = "/leaflet.js";
      script.onload = () => resolve(window.L);
      script.onerror = () => {
        library = null;
        reject(Error("Map library unavailable"));
      };
      document.head.append(script);
    });
  return library;
}
const coords = (p) => p.slice(1);
export function StreetMap({
  place,
  offers,
  active,
  onSelect,
  onPin,
  job,
  children,
}) {
  const host = useRef(),
    layers = useRef(),
    callbacks = useRef();
  callbacks.current = { onPin, onSelect };
  const [status, setStatus] = useState("loading");
  const pickup = !!onPin;
  const [, lat, lng] = place;
  const origin = job?.origin;
  const fixedLat = pickup ? null : lat,
    fixedLng = pickup ? null : lng;
  const offerKey = JSON.stringify(
    offers
      ?.map(({ id, eta, name }) => [id, eta, name])
      .sort((a, b) => a[0] - b[0]) ?? [],
  );
  useEffect(() => {
    if (location.protocol === "file:") {
      setStatus("offline");
      return;
    }
    let disposed = false,
      map,
      observer;
    setStatus("loading");
    const setup = async () => {
      const L = await leaflet();
      if (disposed) return;
      const center = [lat, lng];
      const reduced = window.matchMedia(
        "(prefers-reduced-motion: reduce)",
      ).matches;
      map = L.map(host.current, {
        scrollWheelZoom: false,
        zoomAnimation: !reduced,
        fadeAnimation: !reduced,
        attributionControl: false,
      });
      map.setView(center, 15);
      L.control.attribution({ prefix: false }).addTo(map);
      const icon = (className, html, size, anchor) =>
        L.divIcon({ className, html, iconSize: size, iconAnchor: anchor });
      const pin = L.marker(center, {
        draggable: pickup,
        title: "Pickup",
        icon: icon("pickupMarker", "<span></span>", [28, 34], [14, 34]),
        zIndexOffset: 500,
      }).addTo(map);
      const label = pin.getElement();
      label.setAttribute("aria-label", "Pickup");
      const points = [center],
        markers = new Map();
      let car;
      if (pickup) {
        const update = ({ lat, lng }) => {
          pin.setLatLng(layers.current.center);
          callbacks.current.onPin(lat, lng);
        };
        map.on("click", (e) => update(e.latlng));
        pin.on("dragend", () => update(pin.getLatLng()));
      } else if (origin != null) {
        const start = coords(places[origin]);
        points.push(start);
        L.polyline([start, center], {
          color: "#ea580c",
          weight: 4,
          dashArray: "7 7",
          interactive: false,
        }).addTo(map);
        car = L.marker(start, {
          title: "Simulated vehicle",
          icon: icon(
            "rescueCar",
            '<svg viewBox="0 0 24 24" fill="none" stroke="white" stroke-width="2"><path d="M3 17V9h12v8H9M15 11h4l3 4v2h-2M3 17h2"/><circle cx="7" cy="17" r="2"/><circle cx="18" cy="17" r="2"/></svg>',
            [32, 32],
            [16, 16],
          ),
        }).addTo(map);
      } else {
        const entries = JSON.parse(offerKey);
        for (const [id, eta, name] of entries) {
          const position = coords(places[-id - 1]);
          points.push(position);
          const marker = L.marker(position, {
            title: name + " · " + eta + " min",
            icon: icon("etaMarker", Number(eta) + " min", [67, 32], [33, -6]),
          }).addTo(map);
          marker.on("click", () => callbacks.current.onSelect(id));
          const el = marker.getElement();
          el.setAttribute(
            "aria-label",
            "Select " + name + " · " + eta + " min",
          );
          el.addEventListener("keydown", (e) => {
            if (e.key === "Enter" || e.key === " ") {
              e.preventDefault();
              callbacks.current.onSelect(id);
            }
          });
          markers.set(id, marker);
        }
        const radius = Math.max(
          500,
          ...points.map((p) => map.distance(center, p)),
        );
        L.circle(center, {
          radius,
          color: "#f97316",
          weight: 1.5,
          fillOpacity: 0.06,
          interactive: false,
          className: "searchRing",
        }).addTo(map);
      }
      if (!pickup)
        map.fitBounds(points, {
          padding: [50, 50],
          maxZoom: 15,
          animate: false,
        });
      layers.current = { markers, car, map, pin, center };
      const tiles = L.tileLayer(
        "https://tile.openstreetmap.org/{z}/{x}/{y}.png",
        {
          maxZoom: 19,
          attribution:
            '&copy; <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener">OpenStreetMap contributors</a>',
        },
      );
      let loaded = false;
      tiles.on("tileload", () => {
        loaded = true;
        if (!disposed) setStatus("ready");
      });
      tiles.on("load", () => {
        if (!loaded && !disposed) setStatus("offline");
      });
      tiles.addTo(map);
      observer = new ResizeObserver(() =>
        map.invalidateSize({ animate: false }),
      );
      observer.observe(host.current);
    };
    setup().catch((error) => {
      console.warn("Map initialization failed", error.message);
      if (!disposed) setStatus("offline");
    });
    const timer = setTimeout(() => {
      if (!disposed) setStatus((s) => (s === "loading" ? "offline" : s));
    }, 12000);
    return () => {
      disposed = true;
      clearTimeout(timer);
      observer?.disconnect();
      map?.remove();
      layers.current = null;
    };
  }, [fixedLat, fixedLng, offerKey, origin, pickup]);
  useEffect(() => {
    if (!layers.current) return;
    if (pickup) {
      const layer = layers.current;
      layer.center = [lat, lng];
      layer.pin.setLatLng(layer.center);
      layer.map.panTo(layer.center, { animate: false });
    }
    for (const [id, marker] of layers.current.markers) {
      const el = marker.getElement();
      el.setAttribute("aria-pressed", String(id === active));
      marker.setZIndexOffset(id === active ? 400 : 0);
    }
    if (job && layers.current.car) {
      layers.current.car.setLatLng(
        job.state === "arrived"
          ? [lat, lng]
          : (job.position?.map(Number) ?? coords(places[origin])),
      );
    }
  }, [active, status, job, lat, lng, origin, offerKey]);
  return (
    <div
      className={
        "streetPanel " +
        (pickup ? "pickStreet" : job ? "trackStreet" : "browseStreet")
      }
    >
      <div
        hidden={status === "offline"}
        ref={host}
        className="streetCanvas"
        role="region"
        aria-label={
          pickup
            ? "Choose pickup on OpenStreetMap"
            : job
              ? "Simulated route on OpenStreetMap"
              : "Simulated providers on OpenStreetMap"
        }
      />
      {job && status === "ready" && (
        <div className="routeFocus">
          {["Pickup", "Partner", "Full route"].map((name, index) => (
            <button
              key={name}
              type="button"
              onClick={() => {
                const { map, car } = layers.current;
                const animate = !matchMedia("(prefers-reduced-motion: reduce)")
                  .matches;
                if (index === 2)
                  map.fitBounds([coords(places[origin]), [lat, lng]], {
                    padding: [50, 50],
                    maxZoom: 15,
                    animate,
                  });
                else
                  map.setView(index ? car.getLatLng() : [lat, lng], 16, {
                    animate,
                    duration: 0.45,
                  });
              }}
            >
              {name}
            </button>
          ))}
        </div>
      )}
      {status === "loading" && (
        <span className="streetMessage" role="status">
          Loading streets…
        </span>
      )}
      {pickup && status === "ready" && (
        <small>Tap the map or drag the pin to adjust your pickup.</small>
      )}
      {status === "offline" &&
        (children || (
          <p role="status">
            Map unavailable. Use GPS, coordinates or a saved area.
          </p>
        ))}
    </div>
  );
}
