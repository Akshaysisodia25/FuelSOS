import { useState } from "react";
import { ArrowRight } from "lucide-react";
import { services, estimate } from "./catalog.js";
import { places } from "./places.js";
export function Request({ initial, pickup = 0 }) {
  const [service, select] = useState(initial);
  const [km, travel] = useState([3, 6, 9, 4, 7][pickup]);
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
          {places
            .map(([name]) => name)
            .map((name, i) => (
              <option key={name} value={[3, 6, 9, 4, 7][i]}>
                {name} · {[3, 6, 9, 4, 7][i]} km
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
