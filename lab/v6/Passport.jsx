import { useEffect, useState } from "react";
import { request } from "../../src/Account.jsx";
import { services } from "../../src/catalog.js";
import { read, save, saveText } from "./client.js";
import { health, forecast } from "./logic.js";
const sample = [
  { type: "Battery", date: "2026-10-01", volts: 12.7, cost: 0 },
  {
    type: "Battery",
    date: "2026-12-12",
    volts: 12.3,
    cost: 180,
    due: "2027-01-10",
  },
  {
    type: "Service",
    date: "2026-09-12",
    cost: 850,
    part: "Oil filter",
    due: "2027-03-12",
  },
];
export function Passport({ user, show, exit, change, go }) {
  const [data, set] = useState(),
    [id, pick] = useState(0),
    [error, warn] = useState(""),
    [rev, refresh] = useState(0);
  useEffect(() => {
    if (user?.role === "customer")
      request("state")
        .then(set)
        .catch(() => warn("Reopen your account to refresh saved vehicles."));
  }, [user?.id]);
  const vehicles = [
    { id: 0, name: "Demo · City SUV" },
    ...(data?.vehicles || []),
  ];
  const car = vehicles.find((c) => c.id === id) ?? vehicles[0];
  const key = "car." + (id ? data.user.id : "sample") + "." + id;
  const records = read(key, id ? [] : sample);
  const history = (data?.jobs || [])
    .filter((j) => id && j.vehicle === car.name && j.state === "completed")
    .map((j) => ({
      type: services[j.service][0],
      cost: j.offer.total,
      date: new Date(j.created).toISOString().slice(0, 10),
      invoice: j.id,
    }));
  const list = [...records, ...history].sort((a, b) =>
    b.date.localeCompare(a.date),
  );
  const alerts = health(list);
  const total = list.reduce((v, r) => v + Number(r.cost), 0);
  const today = new Date().toISOString().slice(0, 10);
  function store(next) {
    if (save(key, next)) {
      refresh(rev + 1);
      warn("");
    } else warn("Storage unavailable.");
  }
  function add(e) {
    e.preventDefault();
    const r = Object.fromEntries(new FormData(e.target));
    if (r.volts && +r.volts > 0 && r.type !== "Battery")
      return warn("Choose Battery for a voltage reading.");
    if (r.due && r.due < r.date)
      return warn("Due date must follow the service.");
    r.part = r.part.trim();
    r.code = r.code.toUpperCase();
    store([r, ...records]);
    e.target.reset();
  }
  return (
    <>
      <p>
        {id
          ? "Includes completed bookings with this vehicle name."
          : "Select a saved vehicle or try the example."}{" "}
        Manual entries stay in this browser. Use sample data only.
      </p>
      <select
        aria-label="Passport vehicle"
        value={id}
        onChange={(e) => pick(+e.target.value)}
      >
        {vehicles.map((c) => (
          <option key={c.id} value={c.id}>
            {c.name}
          </option>
        ))}
      </select>
      <button className="sixLink" onClick={() => exit(() => show("account"))}>
        {user ? "Manage vehicles" : "Sign in for your garage"}
      </button>
      <section>
        <h3>
          Health & reminders <b>₹{total} spent</b>
        </h3>
        <small>
          Rule-based estimates from entered readings and dates. No live OBD
          connection.
        </small>
        {alerts.length ? (
          alerts.map((a) => <p key={a}>{a}</p>)
        ) : (
          <p>No reminders recorded.</p>
        )}
        <p>{forecast(list)}</p>
        <button
          onClick={() => {
            change({ service: 8 });
            go(1);
          }}
        >
          Plan service
        </button>
      </section>
      <details>
        <summary>Add service or reading</summary>
        <form key={id} onSubmit={add}>
          <div className="sixGrid">
            <label>
              Record
              <select name="type">
                {["Service", "Battery", "Tyres", "Insurance", "PUC"].map(
                  (n) => (
                    <option key={n}>{n}</option>
                  ),
                )}
              </select>
            </label>
            <label>
              Date
              <input
                type="date"
                name="date"
                max={today}
                required
                defaultValue={today}
              />
            </label>
            <label>
              Component / work
              <input name="part" maxLength={55} />
            </label>
            <label>
              Cost · ₹
              <input
                type="number"
                name="cost"
                min={0}
                max={10000000}
                defaultValue={0}
                required
              />
            </label>
            <label>
              Next due / warranty
              <input name="due" type="date" />
            </label>
            <label>
              Battery · volts
              <input name="volts" type="number" min={0} max={60} step=".01" />
            </label>
            <label>
              OBD code
              <input
                name="code"
                placeholder="P0300"
                pattern="[PpBbCcUu][0-9a-fA-F]{4}"
              />
            </label>
          </div>
          <button className="sixMain">Save record</button>
        </form>
      </details>
      {error && <p role="alert">{error}</p>}
      <h3>Service history</h3>
      {list.map((v, i) => (
        <section key={i}>
          {v.date} · {v.type} · ₹{v.cost}
          <p>
            {v.part} {v.volts && v.volts + " V"} {v.code}
          </p>
          {v.invoice ? (
            <button onClick={() => exit(() => show("orders"))}>
              Invoice #{v.invoice}
            </button>
          ) : (
            <button onClick={() => store(records.filter((x) => x !== v))}>
              Remove record
            </button>
          )}
        </section>
      ))}
      <button
        disabled={!list.length}
        onClick={() =>
          saveText(
            "Vehicle-passport",
            [
              "FuelSOS · simulated service record",
              ...list.map((r) => [r.date, r.type, "₹" + r.cost].join(" · ")),
            ].join("\n"),
          )
        }
      >
        Export dates, categories & costs only
      </button>
    </>
  );
}
