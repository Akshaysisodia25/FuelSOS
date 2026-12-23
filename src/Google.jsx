import { useState, useRef, useEffect } from "react";
import { MapPin, LocateFixed, Check, ExternalLink } from "lucide-react";
import { places, validPoint, nearest } from "./places.js";
function useConfig() {
  const [config, set] = useState(null);
  useEffect(() => {
    if (window.location.protocol === "file:") {
      set({});
      return;
    }
    fetch("/api/google/config")
      .then((r) => (r.ok ? r.json() : {}))
      .then(set)
      .catch(() => set({}));
  }, []);
  return config;
}
const scripts = new Map();
function load(url, callback) {
  if (!scripts.has(url))
    scripts.set(
      url,
      new Promise((resolve, reject) => {
        const tag = document.createElement("script");
        tag.src = url;
        tag.async = true;
        if (callback) window[callback] = () => resolve();
        else tag.onload = () => resolve();
        tag.onerror = () => {
          scripts.delete(url);
          reject(Error("Google unavailable"));
        };
        document.head.append(tag);
      }),
    );
  return scripts.get(url);
}
export function GoogleLogin({ request, act, link = false, role, busy }) {
  const config = useConfig(),
    id = config?.clientId;
  const host = useRef(),
    latest = useRef();
  latest.current = { role, act, busy };
  const [attempt, retry] = useState(0),
    [failed, fail] = useState(false);
  useEffect(() => {
    if (!id) return;
    let active = true;
    const target = host.current;
    async function init() {
      await load("https://accounts.google.com/gsi/client");
      if (!active) return;
      const { nonce } = await request("google/nonce");
      if (!active) return;
      const gis = window.google.accounts.id;
      gis.initialize({
        client_id: id,
        nonce,
        auto_select: false,
        callback: async ({ credential }) => {
          if (!active || latest.current.busy) return;
          await latest.current.act("google", {
            credential,
            role: latest.current.role,
            link,
          });
          if (active) retry((n) => n + 1);
        },
      });
      gis.renderButton(target, {
        type: "standard",
        theme: "outline",
        size: "large",
        text: "continue_with",
        shape: "rectangular",
      });
    }
    init().catch(() => active && fail(true));
    return () => {
      active = false;
      target.replaceChildren();
    };
  }, [id, attempt, link]);
  if (!config) return null;
  if (!id)
    return link ? null : (
      <small className="googleNote">
        Google sign-in is unavailable until setup is complete.
      </small>
    );
  return (
    <div className="googleLogin">
      {link && <small>Link Google using this same email</small>}
      <div ref={host} inert={busy} />
      {failed && (
        <button
          type="button"
          onClick={() => {
            fail(false);
            retry((n) => n + 1);
          }}
        >
          Retry Google sign-in
        </button>
      )}
    </div>
  );
}
export function MapsLink({ place }) {
  return (
    <a
      className="mapsLink"
      target="_blank"
      rel="noopener noreferrer"
      href={
        "https://www.google.com/maps/search/?api=1&query=" +
        encodeURIComponent(place.slice(1).join(","))
      }
    >
      Open in Google Maps <ExternalLink size={15} />
    </a>
  );
}
export function Pickup({ location, point, onPick, onPending }) {
  const key = useConfig()?.mapsKey;
  const host = useRef(),
    view = useRef();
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
  useEffect(() => {
    if (!key) return;
    let active = true,
      listener;
    const failed = () => {
      if (active) {
        warn("Google Maps unavailable. Use GPS or enter coordinates.");
        loaded(false);
      }
    };
    window.gm_authFailure = failed;
    load(
      "https://maps.googleapis.com/maps/api/js?loading=async&key=" +
        key +
        "&callback=fuelMapReady",
      "fuelMapReady",
    )
      .then(() => {
        if (!active) return;
        const maps = window.google.maps,
          center = { lat: current[1], lng: current[2] };
        const map = new maps.Map(host.current, {
          zoom: 15,
          center,
          mapTypeControl: false,
          streetViewControl: false,
          clickableIcons: false,
        });
        const marker = new maps.Circle({
          map,
          center,
          radius: 32,
          fillColor: "#f97316",
          fillOpacity: 1,
          strokeColor: "#fff",
          strokeWeight: 3,
          clickable: false,
        });
        view.current = { map, marker };
        listener = map.addListener("click", (e) =>
          pin(e.latLng.lat(), e.latLng.lng()),
        );
        loaded(true);
      })
      .catch(failed);
    return () => {
      active = false;
      listener?.remove();
      delete window.gm_authFailure;
    };
  }, [key]);
  useEffect(() => {
    const center = { lat: current[1], lng: current[2] };
    view.current?.marker.setCenter(center);
    view.current?.map.panTo(center);
  }, [current]);
  async function find() {
    const parts = query.trim().split(/\s*,\s*/);
    if (
      parts.length === 2 &&
      parts.every((s) => s && Number.isFinite(Number(s)))
    )
      return pin(...parts.map(Number));
    if (!ready)
      return warn("Enter latitude and longitude separated by a comma.");
    wait(true);
    try {
      const { results } = await new window.google.maps.Geocoder().geocode({
        address: query + ", Yamunanagar, Haryana",
        region: "IN",
      });
      const result = results[0],
        p = result.geometry.location;
      pin(
        p.lat(),
        p.lng(),
        result.formatted_address.split(",")[0].slice(0, 36),
      );
    } catch {
      warn("Address unavailable. Try coordinates or choose a nearby area.");
    } finally {
      wait(false);
    }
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
          aria-label="Pickup address or coordinates"
          value={query}
          onChange={(e) => {
            edit(e.target.value);
            set(null);
            warn("");
          }}
          placeholder={
            ready
              ? "Address or coordinates"
              : "Coordinates, e.g. 30.133, 77.287"
          }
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
      {key && (
        <div
          className="geoMap"
          ref={host}
          aria-label="Choose pickup on Google Maps"
        />
      )}
      {ready && <small>Tap the map to move your pickup.</small>}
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
