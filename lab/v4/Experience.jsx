import { useEffect, useState, useRef } from "react";
import {
  Navigation,
  ChevronRight,
  MapPin,
  ArrowRight,
  ChevronDown,
  ChevronLeft,
  CarFront,
  ClipboardList,
  UserRound,
  Compass,
  Search,
  Map,
  Plus,
  Minus,
  RotateCcw,
  RotateCw,
  Scan,
  LifeBuoy,
  Fuel,
  Wrench,
  Zap,
  Truck,
  Box,
  X,
  Clock3,
  Route,
  BriefcaseBusiness,
} from "lucide-react";
import { ServiceArt, recoverProviderImage } from "./Artwork.jsx";
import { Discovery } from "../../src/Discovery.jsx";
import { services } from "../../src/catalog.js";
import { stops, types } from "./layout.js";

const icons = [Fuel, Wrench, Zap, Truck];
function Canvas({ select, kind, controller }) {
  const host = useRef(),
    api = useRef(),
    callback = useRef();
  const garage = kind != null;
  callback.current = select;
  const [mode, setMode] = useState("poster");
  const [enable, start] = useState(
    () =>
      !matchMedia("(prefers-reduced-motion: reduce)").matches &&
      !navigator.connection?.saveData &&
      (navigator.hardwareConcurrency ?? 8) >= 4,
  );
  useEffect(() => {
    if (!enable) return;
    let dead = false;
    const fail = () => {
      if (!dead) setMode("unavailable");
    };
    import("./render.js")
      .then(({ mount }) => {
        if (dead) return;
        api.current = mount(host.current, {
          garage: garage ? { kind } : null,
          select: (id) => callback.current(id),
          ready: (ok) => {
            if (!dead) setMode(ok ? "live" : "unavailable");
          },
        });
        if (controller) controller.current = api.current;
      })
      .catch(fail);
    return () => {
      dead = true;
      api.current?.dispose();
      api.current = null;
    };
  }, [enable]);
  useEffect(() => {
    api.current?.swap(kind);
  }, [kind]);
  const live = mode === "live";
  const act = (a) => api.current?.move(a);
  return (
    <div
      className={
        "engine " + (live ? "live " : "") + (garage ? "showCar" : "showTown")
      }
      ref={host}
    >
      <canvas
        aria-label={
          garage
            ? "Rotating vehicle preview"
            : "Fictional roadside town. Drag to rotate or use the camera buttons."
        }
      />
      {!garage &&
        stops.map(([x, y, z, id, label], i) => {
          const Icon = icons[i];
          return (
            <button
              type="button"
              key={id}
              onClick={() => select(id)}
              className={"stopPin stop" + i}
            >
              <i>
                <Icon />
              </i>
              {label}
            </button>
          );
        })}
      {garage && !live && <CarFront className="simpleCar" />}
      {!enable && (
        <button type="button" className="enable3d" onClick={() => start(true)}>
          Enable 3D
        </button>
      )}
      {mode === "unavailable" && (
        <small className="enable3d">Static view</small>
      )}
      {live &&
        (garage ? (
          <button
            type="button"
            className="spinCar"
            aria-label="Rotate vehicle"
            onClick={() => act("right")}
          >
            <RotateCw />
          </button>
        ) : (
          <div className="camera">
            {[
              ["left", RotateCcw, "Rotate left"],
              ["right", RotateCw, "Rotate right"],
              [0.2, Plus, "Zoom in"],
              [-0.2, Minus, "Zoom out"],
              ["reset", Scan, "Reset camera"],
            ].map(([action, Icon, label]) => (
              <button
                type="button"
                key={action}
                title={label}
                aria-label={label}
                onClick={() => act(action)}
              >
                <Icon />
              </button>
            ))}
          </div>
        ))}
    </div>
  );
}
export function Garage({ choose, initial = 1 }) {
  const [kind, set] = useState(initial);
  const update = (i) => {
    set(i);
    choose?.(types[i]);
  };
  return (
    <div className="vGarage">
      <Canvas kind={kind} />
      <div>
        <button
          type="button"
          aria-label="Previous vehicle"
          onClick={() => update((kind + 4) % 5)}
        >
          <ChevronLeft />
        </button>
        <strong aria-live="polite">{types[kind]}</strong>
        <button
          type="button"
          aria-label="Next vehicle"
          onClick={() => update((kind + 1) % 5)}
        >
          <ChevronRight />
        </button>
      </div>
      <div className="models">
        {types.map((type, i) => (
          <button
            type="button"
            key={type}
            onClick={() => update(i)}
            aria-pressed={i === kind}
          >
            {type}
          </button>
        ))}
      </div>
    </div>
  );
}
export function Meter({ amount, max, unit, service }) {
  const [rev, setRev] = useState(0);
  if (service === 0)
    return (
      <div className="fuelMeter">
        <span>Empty</span>
        <div>
          <i style={{ width: Math.min(100, (100 * amount) / max) + "%" }} />
        </div>
        <b>
          {amount || 0} {unit}
        </b>
      </div>
    );
  return (
    <button
      type="button"
      key={service + ":" + rev}
      className={"motionSample s" + service}
      aria-label={"Replay " + services[service][0] + " animation"}
      onClick={() => setRev(rev + 1)}
    >
      <ServiceArt index={service} />
      {[3, 6].includes(service) && <span className="chargeBar" />}
      <RotateCw />
    </button>
  );
}
export function Experience({
  area,
  names,
  show,
  user,
  select,
  service,
  point,
  pickup,
  offers,
  inspect,
  book,
  results,
}) {
  const [view, change] = useState("Explore"),
    [query, edit] = useState(""),
    [all, expand] = useState(false);
  const [garage, open] = useState(false),
    [chosen, pick] = useState(types[1]);
  const indices = query.trim()
    ? results(query)
    : all || view === "Book assistance"
      ? [0, 1, 2, 3, 4, 5, 6, 7, 8]
      : [0, 1, 2, 3, 4, 6];
  const input = useRef();
  const go = (id) => {
    if (id === "garage") open(true);
    else {
      select(id);
      book(id);
    }
  };
  const nearby = () => change("Nearby");
  return (
    <div
      className={"immersive " + (view === "Explore" ? "exploring" : "booking")}
    >
      <div className="worldbar">
        <button
          className="vLogo"
          onClick={() => change("Explore")}
          aria-label="FuelSOS home"
        >
          <i>
            <Zap />
          </i>
          Fuel<span>SOS</span>
        </button>
        <div className="vSwitch">
          {[
            ["Explore", Compass],
            ["Book assistance", ClipboardList],
          ].map(([name, Icon]) => (
            <button
              key={name}
              aria-pressed={view === name}
              onClick={() => change(name)}
            >
              <Icon />
              {name}
            </button>
          ))}
        </div>
        <div className="vAccount">
          <button onClick={() => show("orders")} aria-label="My bookings">
            <ClipboardList />
            <span>My bookings</span>
          </button>
          <button onClick={() => show("account")}>
            <UserRound />
            {user ? "Account" : "Sign in"}
          </button>
        </div>
      </div>
      <div className="world">
        {view === "Explore" && (
          <div className="terrain">
            <Canvas select={go} />
            <div className="mapBadge">
              <Box /> Fictional town · Simulation
            </div>
          </div>
        )}
        <div className="vPanel">
          <button className="vLocation" onClick={() => show("location")}>
            <MapPin />
            <span>{area}, Yamunanagar</span>
            <ChevronDown />
          </button>
          <h1>
            What do you need<span>?</span>
          </h1>
          <div className="vSearch">
            <Search />
            <input
              ref={input}
              type="search"
              placeholder="Search roadside services"
              aria-label="Search roadside services"
              value={query}
              onChange={(e) => edit(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter" && query.trim() && indices.length)
                  go(indices[0]);
                if (e.key === "Escape") edit("");
              }}
            />
          </div>
          <div className="vOptions categories">
            {indices.map((i) => (
              <button key={i} aria-label={services[i][0]} onClick={() => go(i)}>
                <ServiceArt index={i} />
                {names[i]}
              </button>
            ))}
          </div>
          {!indices.length && (
            <p role="status">No results. Try “battery” or “tyre”.</p>
          )}
          {!query.trim() && view !== "Book assistance" && (
            <button
              className="viewAll"
              aria-expanded={all}
              onClick={() => expand(!all)}
            >
              {all ? "Show fewer" : "All 9 services"}
              <ChevronDown />
            </button>
          )}
          <button className="nearLink" onClick={nearby}>
            <i>
              <Map />
            </i>
            <span>
              Nearby providers
              <small>
                {offers.length} simulated · {offers[0]?.eta} min recommended ETA
              </small>
            </span>
            <ChevronRight />
          </button>
          <button className="emergencyV" onClick={() => show("emergency")}>
            <LifeBuoy /> Emergency help <ArrowRight />
          </button>
          {view !== "Explore" && (
            <small>Simulation only · No real dispatch or payments</small>
          )}
        </div>
        {view === "Explore" ? (
          <div className="garageButton">
            <button onClick={() => open(true)}>
              <CarFront />
              My garage
              <ChevronRight />
            </button>
            <button onClick={nearby}>
              <Map />
              Map view
            </button>
          </div>
        ) : (
          <div className="realPlaces" onErrorCapture={recoverProviderImage}>
            <Discovery
              key={view}
              startMap={view === "Nearby"}
              point={point}
              pickup={pickup}
              names={names}
              offers={offers}
              service={service}
              select={select}
              inspect={inspect}
            />
            <button className="partnerV" onClick={() => show("provider")}>
              <BriefcaseBusiness />
              Partner with us
            </button>
          </div>
        )}
      </div>
      {garage && (
        <GarageDialog
          close={() => open(false)}
          choose={pick}
          chosen={chosen}
          manage={() => {
            open(false);
            show("account");
          }}
        />
      )}
    </div>
  );
}
function GarageDialog({ close, choose, chosen, manage }) {
  const dialog = useRef();
  useEffect(() => {
    dialog.current.showModal();
  }, []);
  return (
    <dialog ref={dialog} onClose={close} aria-label="Vehicle preview">
      <div className="modalhead">
        <small>Vehicle preview · Simulation</small>
        <button aria-label="Close garage" onClick={close}>
          <X />
        </button>
      </div>
      <h2>My garage</h2>
      <Garage choose={choose} initial={types.indexOf(chosen)} />
      <button className="primary" onClick={manage}>
        Manage saved vehicles <ArrowRight />
      </button>
    </dialog>
  );
}
