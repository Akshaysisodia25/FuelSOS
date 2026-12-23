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
export default function Account({ initial }) {
  const [state, setState] = useState();
  const [error, warn] = useState("");
  const [busy, working] = useState(false);
  async function act(action, data = {}) {
    working(true);
    warn("");
    try {
      let result = await request(action, data);
      if (action === "logout") result = null;
      if (["register", "login"].includes(action))
        result = await request("state");
      setState(result);
      if (result?.notice) warn(result.notice);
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
  if (state === undefined) return <p>Loading account…</p>;
  return (
    <div className="account" aria-busy={busy}>
      {error && <p role="alert">{error}</p>}
      {!state ? (
        <form
          onSubmit={(e) => {
            e.preventDefault();
            act(
              e.nativeEvent.submitter.value,
              Object.fromEntries(new FormData(e.target)),
            );
          }}
        >
          <h2>My account</h2>
          <label>
            Email
            <input required type="email" name="email" />
          </label>
          <label>
            Password · 12 characters minimum
            <input required type="password" minLength={12} name="password" />
          </label>
          <label>
            New account type
            <select
              name="role"
              defaultValue={initial === "provider" ? "provider" : "customer"}
            >
              <option value="customer">Motorist</option>
              <option value="provider">Service provider</option>
              <option value="partner">Assistance partner</option>
            </select>
          </label>
          <button disabled={busy} className="primary" value="login">
            Sign in
          </button>{" "}
          <button disabled={busy} value="register">
            Register
          </button>
        </form>
      ) : (
        <>
          <div className="row">
            {state.user.role} · {state.user.email}
            <button onClick={() => act("logout")}>Sign out</button>
          </div>
          {["provider", "partner"].includes(state.user.role) && (
            <Staff state={state} act={act} />
          )}
          {state.user.role === "customer" && (
            <>
              <h3>My garage</h3>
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
                }}
              >
                <label>
                  Vehicle
                  <input
                    name="vehicle"
                    placeholder="e.g. Honda Activa"
                    required
                    maxLength={80}
                  />
                </label>
                <button disabled={busy}>+ Add vehicle</button>
              </form>
              <Booking state={state} act={act} initial={initial} />
            </>
          )}
          {state.user.role === "admin" && <Admin state={state} act={act} />}
          {state.jobs && <Orders state={state} act={act} />}
        </>
      )}
    </div>
  );
}
