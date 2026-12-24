import { useContext } from "react";
import { Extras } from "../lab/v4/context.js";
import { GoogleLogin } from "./Google.jsx";
import { services } from "./catalog.js";
import { places } from "./places.js";
import { Admin } from "./Admin.jsx";
import { Booking, Orders } from "./Booking.jsx";
import { Staff } from "./Staff.jsx";
import { useEffect, useState } from "react";
export async function request(action, data = {}) {
  const response = await fetch("/api/" + action, {
    method: "POST",
    headers: { "Content-Type": "application/json", "X-FuelSOS": "simulation" },
    body: JSON.stringify(data),
  });
  const result = await response.json();
  if (!response.ok) throw Error(result.error);
  return result;
}
export default function Account({
  initial,
  pickup,
  point,
  service,
  preferred,
  mode,
  onUser,
}) {
  const { Garage } = useContext(Extras);
  const [resume, save] = useState(null);
  const [draft, fill] = useState("");
  const [role, setRole] = useState(
    initial === "provider" ? "provider" : "customer",
  );
  const [view, viewAs] = useState(initial);
  const [register, signUp] = useState(initial === "provider");
  const [state, setState] = useState();
  const [error, warn] = useState("");
  const [busy, working] = useState(false);
  async function act(action, data = {}) {
    if (busy) return;
    working(true);
    warn("");
    try {
      let result = await request(action, data);
      if (action === "logout") result = null;
      if (["register", "login", "google"].includes(action))
        result = await request("state");
      setState(result);
      onUser(result?.user || null);

      if (action === "logout") {
        save(null);
        signUp(false);
      }
      if (result?.notice) warn(result.notice);
      return result;
    } catch (e) {
      warn(e.message);
    } finally {
      working(false);
    }
  }
  useEffect(() => {
    request("state")
      .then(setState)
      .catch(() => setState(null));
  }, []);
  useEffect(() => {
    if (!state || busy) return;
    let cancelled = false;
    const interval = setInterval(async () => {
      if (document.hidden) return;
      try {
        const updated = await request("state");
        if (!cancelled) setState((previous) => ({ ...previous, ...updated }));
      } catch {
        if (!cancelled) warn("Refresh failed. Reopen your account.");
      }
    }, 3000);
    return () => {
      clearInterval(interval);
      cancelled = true;
    };
  }, [state?.user.id, busy]);
  useEffect(() => {
    document.querySelector("dialog")?.scrollTo(0, 0);
  }, [view, state?.user.id, error]);
  if (state === undefined) return <p className="loading">Loading account…</p>;
  return (
    <div className="account" aria-busy={busy}>
      {error && <p role="alert">{error}</p>}
      {!state && Garage && initial === "book" && !resume ? (
        <Booking
          guest={save}
          state={{ vehicles: [] }}
          initial={service}
          point={point}
          pickup={pickup}
          timing={mode}
          preferred={preferred}
        />
      ) : !state ? (
        <form
          onSubmit={(e) => {
            e.preventDefault();
            act(
              register ? "register" : "login",
              Object.fromEntries(new FormData(e.target)),
            );
          }}
        >
          <h2>{register ? "Create an account" : "Sign in"}</h2>
          {initial === "book" && (
            <p>
              {services[resume?.trip.service ?? service][0]} ·{" "}
              {(point ?? places[pickup])[0]}
              {(resume?.trip.service ?? service) === 7
                ? " · In danger? Call 112 first."
                : ""}
            </p>
          )}
          <label>
            Email
            <input required type="email" name="email" />
          </label>
          <label>
            Password · 12 characters minimum
            <input required type="password" minLength={12} name="password" />
          </label>
          {register && (
            <label>
              New account type
              <select
                name="role"
                value={role}
                onChange={(e) => setRole(e.target.value)}
              >
                <option value="customer">Motorist</option>
                <option value="provider">Service provider</option>
                <option value="partner">Assistance partner</option>
              </select>
            </label>
          )}
          <GoogleLogin
            act={act}
            request={request}
            busy={busy}
            role={register ? role : "customer"}
          />
          <button className="primary" disabled={busy}>
            {register ? "Register" : "Sign in"}
          </button>
          <button
            type="button"
            onClick={() => {
              signUp(!register);
              warn("");
            }}
          >
            {register ? "Sign in instead" : "Create an account"}
          </button>
        </form>
      ) : (
        <>
          <div className="row">
            {state.user.role} · {state.user.email}
            <button onClick={() => act("logout")}>Sign out</button>
          </div>
          {!state.user.googleLinked && (
            <GoogleLogin act={act} request={request} busy={busy} link />
          )}
          {["provider", "partner"].includes(state.user.role) && (
            <Staff state={state} act={act} />
          )}
          {state.user.role === "customer" && (
            <div className="options">
              {[
                ["book", "Book help"],
                ["orders", "Bookings"],
                ["account", "Garage"],
              ].map(([key, name]) => (
                <button
                  key={key}
                  aria-pressed={view === key}
                  onClick={() => viewAs(key)}
                >
                  {name}
                </button>
              ))}
            </div>
          )}
          {view === "provider" && state.user.role === "customer" && (
            <p>Sign out to register a separate provider account.</p>
          )}
          {state.user.role === "customer" && view !== "orders" && (
            <>
              {view !== "book" && (
                <>
                  <h3>My garage</h3>
                  {Garage && <Garage choose={fill} initial={0} />}
                  {state.vehicles.map((v) => (
                    <div className="row" key={v.id}>
                      {v.name}
                      <button onClick={() => act("remove", { id: v.id })}>
                        Remove
                      </button>
                    </div>
                  ))}
                  <form
                    onSubmit={(e) => {
                      e.preventDefault();
                      act("vehicle", { name: e.target.elements.vehicle.value });
                      e.target.reset();
                      fill("");
                    }}
                  >
                    <label>
                      Vehicle
                      <input
                        name="vehicle"
                        value={draft}
                        onChange={(e) => fill(e.target.value)}
                        placeholder="e.g. Honda Activa"
                        required
                        maxLength={80}
                      />
                    </label>
                    <button disabled={busy}>+ Add vehicle</button>
                  </form>
                </>
              )}
              {view === "book" && (
                <Booking
                  resume={resume}
                  point={point}
                  state={state}
                  act={act}
                  initial={service}
                  pickup={pickup}
                  preferred={preferred}
                  timing={mode}
                  busy={busy}
                  track={() => viewAs("orders")}
                />
              )}
            </>
          )}
          {state.user.role === "admin" && <Admin state={state} act={act} />}
          {state.jobs &&
            (view === "orders" || state.user.role !== "customer") && (
              <Orders state={state} act={act} />
            )}
        </>
      )}
    </div>
  );
}
