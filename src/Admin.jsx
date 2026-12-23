import { places } from "./places.js";
export function Admin({ state, act }) {
  const active = state.jobs.filter(
    (j) => !["completed", "rejected", "cancelled"].includes(j.state),
  );
  return (
    <>
      <h3>Operations · {active.length} active</h3>
      <p>
        Simulated payments · ₹
        {state.jobs.reduce(
          (sum, j) =>
            sum + (j.payment === "simulated paid" ? j.offer.total : 0),
          0,
        )}{" "}
        net
      </p>
      <h3>Verified provider coverage</h3>
      {places.map(([name], index) => (
        <div className="row" key={name}>
          {name}
          <strong>
            {
              state.accounts.filter(
                (a) =>
                  a.enabled &&
                  a.approved &&
                  a.role === "provider" &&
                  a.profile.location === index &&
                  a.profile.available,
              ).length
            }
          </strong>
        </div>
      ))}
      <h3>Accounts</h3>
      {state.accounts
        .filter((a) => a.role !== "admin")
        .map((a) => (
          <article key={a.id}>
            <small>
              #{a.id} · {a.role}
            </small>
            <p>
              {a.email} · {a.profile.name}
            </p>
            {a.profile.business && <p>Business #{a.profile.business}</p>}
            {!a.approved && a.profile.name && (
              <button
                onClick={() => act("manage", { id: a.id, operation: "verify" })}
              >
                Verify
              </button>
            )}
            <button
              onClick={() =>
                act("manage", {
                  id: a.id,
                  operation: a.enabled ? "disable" : "enable",
                })
              }
            >
              {a.enabled ? "Suspend" : "Enable"}
            </button>
          </article>
        ))}
      <h3>Open disputes</h3>
      {state.jobs
        .filter((j) => j.dispute && !j.resolution)
        .map((j) => (
          <form
            key={j.id}
            onSubmit={(e) => {
              e.preventDefault();
              act("resolve", {
                id: j.id,
                text: e.target.elements.resolution.value,
              });
            }}
          >
            <label>
              #{j.id} · {j.dispute}
              <input required name="resolution" maxLength={80} />
            </label>
            <button>Resolve</button>
          </form>
        ))}
      <details>
        <summary>Recent audit log</summary>
        {state.audit.map((entry) => (
          <p key={entry.id}>
            {new Date(entry.created).toLocaleString()} · User {entry.actor} ·{" "}
            {entry.action} #{entry.target}
          </p>
        ))}
      </details>
    </>
  );
}
