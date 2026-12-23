import Account from "./Account.jsx";
import { useEffect, useState, useRef } from "react";
import {
  ArrowUpRight,
  ArrowRight,
  ArrowDown,
  MapPin,
  Fuel,
  Truck,
  Disc,
  BatteryCharging,
  Wrench,
  KeyRound,
  Zap,
  TriangleAlert,
  CalendarDays,
  X,
  Menu,
  Pause,
  Play,
  Radio,
} from "lucide-react";
import { services, estimate } from "./catalog.js";
import Journey from "./Journey.jsx";
const icons = [
  Fuel,
  Truck,
  Disc,
  BatteryCharging,
  Wrench,
  KeyRound,
  Zap,
  TriangleAlert,
  CalendarDays,
];
const steps = [
  [
    "Share your location",
    "Choose a pickup point in Yamunanagar and describe your vehicle.",
  ],
  [
    "Compare nearby help",
    "Compare arrival times and itemised estimates. Choose the provider that suits you.",
  ],
  [
    "Track your partner",
    "Follow the simulated route and check the arrival status.",
  ],
  [
    "Confirm completion",
    "Share the completion code after service, then review your invoice.",
  ],
];
export function Request({ initial }) {
  const [service, select] = useState(initial);
  const [km, travel] = useState(3);
  const [unit, setUnit] = useState("L");
  const [amount, setAmount] = useState(2);
  const [fuel, setFuel] = useState("Petrol");
  const [done, finish] = useState(false);
  const bill = estimate(service, km, amount, unit, fuel);
  if (done)
    return (
      <>
        <h2>Simulation saved</h2>
        <p>
          {services[service][0]} · ₹{bill.total} · {km} km
        </p>
        <p>
          This request is stored in this browser only. No one has been
          dispatched.
        </p>
      </>
    );
  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        localStorage.setItem(
          "fuel-request",
          JSON.stringify({ service, km, unit, amount, fuel, bill }),
        );
        finish(true);
      }}
    >
      <h2>Get assistance</h2>
      {service === 7 && (
        <strong>
          In danger or injured? Call 112 first. FuelSOS only simulates vehicle
          recovery.
        </strong>
      )}
      <label>
        Service
        <select value={service} onChange={(e) => select(+e.target.value)}>
          {services.map(([name], i) => (
            <option value={i} key={name}>
              {name}
            </option>
          ))}
        </select>
      </label>
      <label>
        Simulated pickup
        <select value={km} onChange={(e) => travel(+e.target.value)}>
          {["Model Town", "Jagadhri", "Workshop Road"].map((name, i) => (
            <option key={name} value={[3, 6, 9][i]}>
              {name} · {[3, 6, 9][i]} km
            </option>
          ))}
        </select>
      </label>
      {service === 0 && (
        <>
          <label>
            Fuel
            <select value={fuel} onChange={(e) => setFuel(e.target.value)}>
              <option>Petrol</option>
              <option>Diesel</option>
            </select>
          </label>
          <div className="options">
            {["L", "₹"].map((u) => (
              <button
                type="button"
                key={u}
                aria-pressed={unit === u}
                onClick={() => {
                  setUnit(u);
                  setAmount(u === "L" ? 2 : 200);
                }}
              >
                {u === "L" ? "Litres" : "Rupees"}
              </button>
            ))}
          </div>
          <div className="options">
            {(unit === "L" ? [1, 2, 5, 10] : [100, 200, 500, 1000]).map((n) => (
              <button
                key={n}
                type="button"
                aria-pressed={amount === n}
                onClick={() => setAmount(n)}
              >
                {n}
              </button>
            ))}
          </div>
          <p>
            {fuel} at ₹{fuel === "Petrol" ? 95 : 88}/L · ₹{bill.materials}
          </p>
        </>
      )}
      <p>
        Base ₹{bill.base} + {km} km × ₹15
      </p>
      <h3 aria-live="polite">Estimate ₹{bill.total}</h3>
      <button className="primary">
        Save simulated request <ArrowRight />
      </button>
    </form>
  );
}
export function Provider() {
  const [saved, setSaved] = useState(false);
  if (saved) return <p>Simulation profile saved on this device.</p>;
  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        localStorage.setItem(
          "fuel-provider",
          JSON.stringify(Object.fromEntries(new FormData(e.target))),
        );
        setSaved(true);
      }}
    >
      <h2>Become a provider</h2>
      <p>Register a sample business on this device. Use fictional details.</p>
      <label>
        Business name
        <input required name="business" maxLength="70" pattern=".*\S.*" />
      </label>
      <label>
        Speciality
        <select name="service">
          {services.map(([name]) => (
            <option key={name}>{name}</option>
          ))}
        </select>
      </label>
      <button className="primary">Save simulation profile</button>
    </form>
  );
}
export default function App() {
  const [panel, open] = useState(null);
  const [menu, toggle] = useState(false);
  const [step, setStep] = useState(0);
  const [paused, pause] = useState(
    typeof matchMedia === "undefined" ||
      matchMedia("(prefers-reduced-motion: reduce)").matches,
  );
  const dialog = useRef();
  useEffect(() => {
    if (panel !== null) dialog.current.showModal();
  }, [panel]);
  const assist = (
    <button className="primary" onClick={() => open(0)}>
      Get Assistance <ArrowUpRight />
    </button>
  );
  return (
    <main className={paused ? "paused" : ""}>
      <section className="hero" id="top">
        <header>
          <a href="#top" className="logo">
            <i />
            Fuel<span>SOS</span>
          </a>
          <nav className={menu ? "expanded" : ""} onClick={() => toggle(false)}>
            <a href="#services">Services</a>
            <a href="#how">How it works</a>
            <button onClick={() => open("account")}>My account</button>
            <button onClick={() => open("provider")}>Become a provider</button>
          </nav>
          <button className="sos" onClick={() => open("sos")}>
            <Radio size={19} /> Emergency SOS
          </button>
          <button
            className="mobile"
            aria-label="Toggle menu"
            aria-expanded={menu}
            onClick={() => toggle(!menu)}
          >
            {menu ? <X /> : <Menu />}
          </button>
        </header>
        <div className="rain" aria-hidden="true" />
        <div className="intro">
          <small>
            <b /> Roadside assistance
          </small>
          <h1>
            Stranded?
            <br />
            <span>You're not alone.</span>
          </h1>
          <p>
            From an empty tank to a flat tyre, find nearby help when you need it
            most.
          </p>
          {assist}
        </div>
        <div className="foot">
          <div className="gauge" role="img" aria-label="Fuel tank empty">
            <Fuel size={23} /> E <i /> F
          </div>
          <a href="#journey">
            <ArrowDown size={16} /> Scroll to explore
          </a>
          <button
            aria-label={paused ? "Play animations" : "Pause animations"}
            onClick={() => pause(!paused)}
          >
            {paused ? <Play size={16} /> : <Pause size={16} />}
          </button>
        </div>
      </section>
      <aside>
        <MapPin size={15} /> Yamunanagar, HR <span>Simulation mode</span>
      </aside>
      <Journey paused={paused} />
      <section className="catalog" id="services">
        <small>
          <b /> What we cover
        </small>
        <h2>Explore services</h2>
        {services.map(([name, details], i) => {
          const Icon = icons[i];
          return (
            <button key={name} onClick={() => open(i)}>
              <Icon />
              <strong>{name}</strong>
              <em>{details}</em>
              <ArrowUpRight />
            </button>
          );
        })}
      </section>
      <section id="how">
        <small>
          <b /> How it works
        </small>
        <h2>From request to recovery</h2>
        <div className="steps">
          {steps.map(([name, details], i) => (
            <button
              key={name}
              onClick={() => setStep(i)}
              aria-expanded={step === i}
            >
              0{i + 1}
              <h3>{name}</h3>
              {step === i && <p>{details}</p>}
            </button>
          ))}
        </div>
      </section>
      <footer>
        <h2>Need a hand?</h2>
        {assist}
        <button onClick={() => open("provider")}>
          Become a provider <ArrowUpRight />
        </button>
      </footer>
      <dialog
        aria-label="FuelSOS simulation"
        ref={dialog}
        onClose={() => open(null)}
      >
        <button
          className="close"
          aria-label="Close"
          onClick={() => dialog.current.close()}
        >
          <X />
        </button>
        <small>Simulation only</small>
        {panel !== null &&
        panel !== "sos" &&
        typeof location !== "undefined" &&
        location.protocol !== "file:" ? (
          <Account initial={panel} />
        ) : panel === "account" ? (
          <p>Sign in through the local server to manage bookings.</p>
        ) : panel === "provider" ? (
          <Provider />
        ) : panel === "sos" ? (
          <>
            <h2>Emergency SOS</h2>
            <p>
              For serious accidents, injuries or immediate danger in India, call{" "}
              <strong>112</strong> now.
            </p>
            <p>FuelSOS cannot contact emergency responders.</p>
            <button className="primary" onClick={() => open(0)}>
              Simulate roadside help
            </button>
          </>
        ) : (
          panel !== null && <Request initial={panel} />
        )}
      </dialog>
    </main>
  );
}
