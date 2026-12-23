import { useState, useEffect } from "react";
import { MapPin, LocateFixed, Check, ExternalLink } from "lucide-react";
import { places, validPoint, nearest } from "./places.js";
import { StreetMap } from "./StreetMap.jsx";
export function MapsLink({ place }) {
  return (
    <a
      className="mapsLink"
      target="_blank"
      rel="noopener noreferrer"
      href={`https://www.openstreetmap.org/?mlat=${place[1]}&mlon=${place[2]}#map=17/${place[1]}/${place[2]}`}
    >
      Open in OpenStreetMap <ExternalLink size={15} />
    </a>
  );
}
export function Pickup({ location, point, onPick, onPending }) {
  const [pending, set] = useState(null),
    [error, warn] = useState(""),
    [query, edit] = useState(""),
    [busy, wait] = useState(false),
    [ready, loaded] = useState(false);
  useEffect(() => {
    onPending?.(!!pending || busy || !!query.trim() || !!error);
    return () => onPending?.(false);
  }, [pending, busy, query, error, onPending]);
  const current = pending ?? point ?? places[location];
  function pin(lat, lng, label = "Dropped pin") {
    const p = [label, Number(lat.toFixed(6)), Number(lng.toFixed(6))];
    if (!validPoint(p)) {
      warn("Choose a point within 18 km of Model Town, Yamunanagar.");
      set(null);
      return;
    }
    warn("");
    set(p);
  }

  function find() {
    const q = query.trim().toLowerCase();
    const parts = q.split(/\s*,\s*/);
    if (
      parts.length === 2 &&
      parts.every((s) => s && Number.isFinite(Number(s)))
    )
      return pin(...parts.map(Number));
    const area = places.find(([name]) => name.toLowerCase().includes(q));
    if (area) return pin(area[1], area[2], area[0]);
    warn(
      "Try a saved area below, enter latitude and longitude, or tap the map.",
    );
  }
  function gps() {
    if (!navigator.geolocation)
      return warn("Location unavailable on this device.");
    wait(true);
    navigator.geolocation.getCurrentPosition(
      ({ coords }) => {
        wait(false);
        pin(coords.latitude, coords.longitude, "Current location");
      },
      () => {
        wait(false);
        warn("Location unavailable. Check permissions or choose an area.");
      },
      { timeout: 10000, enableHighAccuracy: true },
    );
  }
  return (
    <div className="geo">
      <button type="button" className="place" disabled={busy} onClick={gps}>
        <LocateFixed size={19} />
        {busy ? "Locating…" : "Use current location"}
      </button>
      <div className="geoInput">
        <input
          aria-label="Saved area or coordinates"
          value={query}
          onChange={(e) => {
            edit(e.target.value);
            set(null);
            warn("");
          }}
          placeholder="Area or coordinates"
          onKeyDown={(e) => {
            if (e.key === "Enter") {
              e.preventDefault();
              if (query.trim() && !busy) find();
            }
          }}
        />
        <button type="button" disabled={!query.trim() || busy} onClick={find}>
          Find
        </button>
      </div>
      <StreetMap place={current} onPin={pin} />

      {error && <p role="alert">{error}</p>}
      <div className="geoSummary">
        <span>
          {current[0]}
          <br />
          {current.slice(1).join(", ")}
        </span>
        <MapsLink place={current} />
      </div>
      {pending && (
        <button
          type="button"
          className="primary"
          onClick={() => {
            onPick(nearest(pending), pending);
            set(null);
            edit("");
          }}
        >
          Use this pickup
        </button>
      )}
      {places.map(([name], i) => (
        <button
          type="button"
          className="place"
          key={name}
          aria-pressed={!pending && !point && location === i}
          onClick={() => {
            set(null);
            edit("");
            warn("");
            onPick(i, null);
          }}
        >
          <MapPin size={18} />
          {name}
          {!pending && !point && location === i && <Check size={18} />}
        </button>
      ))}
    </div>
  );
}
