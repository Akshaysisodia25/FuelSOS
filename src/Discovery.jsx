import { StreetMap } from "./StreetMap.jsx";
import { useState, useId } from "react";
import {
  List,
  Map as MapIcon,
  Clock3,
  ChevronRight,
  ChevronDown,
  CarFront,
  LocateFixed,
  Check,
} from "lucide-react";
import { places, pickupPlace } from "./places.js";
import { services } from "./catalog.js";

export const imagePath = (name) =>
  globalThis.previewAssets?.[name] || "/" + name + ".webp";
const title = (o) => o.name.replace("Demo · ", "");
export function project(index, point) {
  const [, lat, lon] = point ?? places[index];
  return [14 + (lon - 77.276) * 2650, 80 - (lat - 30.121) * 1270];
}
function Streets() {
  const pattern = useId();
  return (
    <svg
      aria-hidden="true"
      className="streets"
      viewBox="0 0 600 360"
      preserveAspectRatio="none"
    >
      <defs>
        <pattern
          id={pattern}
          width="67"
          height="49"
          patternTransform="rotate(-21)"
          patternUnits="userSpaceOnUse"
        >
          <rect width="67" height="49" fill="#f1efe8" />
          <path
            d="M0 49V0H67M34 0V49"
            stroke="white"
            strokeWidth="5"
            fill="none"
          />
        </pattern>
      </defs>
      <rect width="600" height="360" fill={"url(#" + pattern + ")"} />
      <path
        d="M0 0H135L89 94L0 115ZM245 168l75-28 27 64-76 27ZM401 310l92-35 35 85H420Z"
        fill="#d8eacc"
      />
      <path
        d="M543 -5Q615 85 544 184T552 370"
        fill="none"
        stroke="#bde3f5"
        strokeWidth="25"
      />
      <g fill="none" stroke="#fff" strokeWidth="12">
        <path d="M-10 194L132 142L310 275L600 175M82 370L151 225L342 109L460 0M0 340L130 280L270 312L389 240L530 17M126 0L280 125L600 60" />
      </g>
      <path
        d="M0 255L142 203Q206 185 242 128L299 0M242 128L393 175L600 307"
        fill="none"
        stroke="#f9d399"
        strokeWidth="8"
      />
    </svg>
  );
}
export function LocalMap({ point, pickup, offers = [], active, onSelect }) {
  const [x, y] = project(pickup, point).map((v) =>
    Math.min(91, Math.max(9, v)),
  );
  const locate = ([a, b]) => ({ left: a + "%", top: b + "%" });
  return (
    <div className="localmap" aria-label="Simulated Yamunanagar map">
      <Streets />
      <div key={pickup} className="radius" style={locate([x, y])} />
      {places.map(([name], i) =>
        i === pickup || i === 4 ? null : (
          <span className="district" key={i} style={locate(project(i))}>
            {name}
          </span>
        ),
      )}
      <span className="you" style={locate([x, y])}>
        You
      </span>
      {offers.map((o) => {
        const index = -o.id - 1;
        const [a, b] = project(index);
        const pos =
          index === pickup ? [a + (a > 60 ? -21 : 21), b - 8] : [a, b];
        return (
          <button
            key={o.id}
            aria-label={"Select " + title(o)}
            className="pin"
            style={locate(pos)}
            aria-pressed={active === o.id}
            onClick={() => onSelect(o.id)}
          >
            {o.eta} min
          </button>
        );
      })}
      <small>Simulated map · Yamunanagar</small>
    </div>
  );
}
export function Discovery({
  startMap = false,
  point,
  offers,
  pickup,
  service,
  select,
  inspect,
  names,
}) {
  const [map, setMap] = useState(startMap);
  const [sort, sortBy] = useState("Recommended");
  const [selected, highlight] = useState(null);
  const ranked = [...offers];
  if (sort !== "Recommended")
    ranked.sort((a, b) =>
      sort === "Price" ? a.total - b.total : a.eta - b.eta,
    );
  const active = ranked.find((o) => o.id === selected) || ranked[0];
  return (
    <section id="nearby">
      <div className="heading">
        <h2>Nearby providers</h2>
        <div className="switch">
          {[
            [false, List, "List"],
            [true, MapIcon, "Map"],
          ].map(([value, Icon, label]) => (
            <button
              key={label}
              aria-pressed={map === value}
              onClick={() => setMap(value)}
            >
              <Icon />
              {label}
            </button>
          ))}
        </div>
      </div>
      <div className="filters">
        <label className="sort">
          <select
            aria-label="Compare service"
            value={service}
            onChange={(e) => {
              select(+e.target.value);
              highlight(null);
            }}
          >
            {services.map(([name], i) => (
              <option value={i} key={name}>
                {name}
              </option>
            ))}
          </select>
          <ChevronDown />
        </label>
        <label className="sort">
          <select
            aria-label="Sort providers"
            value={sort}
            onChange={(e) => {
              sortBy(e.target.value);
              highlight(null);
            }}
          >
            <option>Recommended</option>
            <option>Fastest</option>
            <option>Price</option>
          </select>
          <ChevronDown />
        </label>
        <small>Simulated offers{service === 0 ? " · 1 L petrol" : ""}</small>
      </div>
      {service === 7 && (
        <p>In danger or injured? Call 112 before arranging recovery.</p>
      )}
      <div className={map ? "mapLayout" : ""}>
        {map && (
          <StreetMap
            place={point ?? places[pickup]}
            offers={ranked}
            active={active.id}
            onSelect={highlight}
          >
            <LocalMap
              point={point}
              pickup={pickup}
              offers={ranked}
              active={active.id}
              onSelect={highlight}
            />
          </StreetMap>
        )}
        <div className="providers" key={service + sort + map + pickup}>
          {ranked.map((o) => (
            <button
              key={o.id}
              aria-pressed={map ? o.id === active.id : undefined}
              onClick={() => (map ? highlight(o.id) : inspect(o.id))}
            >
              <img src={imagePath("shop" + -o.id)} alt="" loading="lazy" />
              <div className="details">
                <div className="line">
                  <h3>{title(o)}</h3>
                  <small>Available</small>
                </div>
                <p>
                  <Clock3 />
                  {o.eta} min · {o.km} km away
                </p>
                <div className="line price">
                  {o.id === offers[0].id ? (
                    <b>
                      <Check />
                      Recommended
                    </b>
                  ) : (
                    names[service]
                  )}
                  <strong>
                    ₹{o.total}
                    {!map && <ChevronRight />}
                  </strong>
                </div>
              </div>
            </button>
          ))}
          {map && (
            <button className="primary" onClick={() => inspect(active.id)}>
              View {title(active)} · ₹{active.total}
              <ChevronRight />
            </button>
          )}
        </div>
      </div>
    </section>
  );
}
// Interpolate between waypoints on the schematic route using server trip progress.
const route = [
  [12, 76],
  [34, 61],
  [46, 70],
  [69, 28],
  [87, 22],
];
export function routePosition(progress) {
  const position = Math.min(1, Math.max(0, progress)) * (route.length - 1);
  const segment = Math.min(route.length - 2, Math.floor(position));
  return route[segment].map(
    (value, i) =>
      value + (route[segment + 1][i] - value) * (position - segment),
  );
}
export function Tracking({ job }) {
  const [details, toggle] = useState(false);
  const progress =
    job.state === "arrived"
      ? 1
      : job.position
        ? (Date.now() - job.departed) / 60000
        : 0;
  const [x, y] = routePosition(progress);
  return (
    <div className="track">
      <div className="line">
        <strong>Simulated tracking</strong>
        <span aria-live="polite">
          {job.state === "arrived"
            ? "Arrived"
            : job.minutes != null
              ? job.minutes + " min away"
              : job.state}
        </span>
      </div>
      <progress
        aria-label="Simulated journey progress"
        value={Math.max(0, Math.min(1, progress))}
        max={1}
      />
      <StreetMap place={pickupPlace(job)} job={job}>
        <div className="localmap">
          <Streets />
          <svg
            className="route"
            viewBox="0 0 100 100"
            preserveAspectRatio="none"
          >
            <path
              d={"M" + route.map((point) => point.join(",")).join(" L")}
              fill="none"
              stroke="#f97316"
              strokeWidth="5"
              vectorEffect="non-scaling-stroke"
              strokeLinejoin="round"
            />
          </svg>
          <span className="destination">Pickup</span>
          <span className="moving" style={{ left: x + "%", top: y + "%" }}>
            <CarFront />
          </span>
        </div>
      </StreetMap>
      <button aria-expanded={details} onClick={() => toggle(!details)}>
        <LocateFixed />
        {details ? "Hide route" : "Route details"}
      </button>
      {details && (
        <p>
          {places[job.origin][0]} → {pickupPlace(job)[0]}
          {job.position && " · " + job.position.join(", ")}
        </p>
      )}
    </div>
  );
}
