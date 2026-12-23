import { useState, useRef } from "react";
import { services } from "./catalog.js";
import { places } from "./places.js";
export function Booking({ state, act, initial, pickup, preferred, timing }) {
  const [service, select] = useState(Number.isInteger(initial) ? initial : 0);
  const [mode, when] = useState(service === 8 ? "Scheduled" : timing);
  const [unit, measure] = useState("L");
  const [trip, setTrip] = useState();
  const revision = useRef(0);
  if (!state.vehicles.length)
    return <p>Add a vehicle to compare nearby help.</p>;
  return (
    <>
      <h3>Request assistance</h3>
      <p>{services[service][1]}</p>
      <form
        onChange={() => {
          revision.current++;
          setTrip(null);
        }}
        onSubmit={(e) => {
          e.preventDefault();
          const fields = Object.fromEntries(new FormData(e.target));
          const input = {
            ...fields,
            service,
            mode,
            location: +fields.location,
            vehicle: +fields.vehicle,
            unit,
            amount: +fields.amount,
            time: Date.parse(fields.time + "+05:30"),
            key: crypto.randomUUID(),
          };
          setTrip(null);
          const current = ++revision.current;
          act("search", input).then((result) => {
            if (result?.match && revision.current === current) {
              setTrip(input);
              requestAnimationFrame(() =>
                document
                  .getElementById("quotes")
                  ?.scrollIntoView({ block: "start" }),
              );
            }
          });
        }}
      >
        <label>
          Vehicle
          <select name="vehicle">
            {state.vehicles.map((v) => (
              <option key={v.id} value={v.id}>
                {v.name}
              </option>
            ))}
          </select>
        </label>
        <label>
          Pickup in Yamunanagar
          <select name="location" defaultValue={pickup}>
            {places.map(([name], i) => (
              <option key={name} value={i}>
                {name}
              </option>
            ))}
          </select>
        </label>
        <label>
          Service
          <select
            value={service}
            onChange={(e) => {
              select(+e.target.value);
              if (+e.target.value === 8) when("Scheduled");
            }}
          >
            {services.map(([name], i) => (
              <option key={name} value={i}>
                {name}
              </option>
            ))}
          </select>
        </label>
        {service === 7 && (
          <p>Injured or in danger? Call 112 first. Simulated recovery only.</p>
        )}
        {service === 0 && (
          <>
            <label>
              Fuel
              <select name="fuel">
                <option>Petrol</option>
                <option>Diesel</option>
              </select>
            </label>
            <label>
              Quantity unit
              <select value={unit} onChange={(e) => measure(e.target.value)}>
                <option value="L">Litres</option>
                <option value="₹">Rupees</option>
              </select>
            </label>
            <label>
              Amount
              <select name="amount">
                {(unit === "L"
                  ? [1, 2, 5, 10, 20]
                  : [100, 200, 500, 1000, 2000]
                ).map((n) => (
                  <option key={n}>{n}</option>
                ))}
              </select>
            </label>
          </>
        )}
        <label>
          Timing
          <select
            value={mode}
            disabled={service === 8}
            onChange={(e) => when(e.target.value)}
          >
            <option>Standard</option>
            <option value="Urgent">Emergency</option>
            <option>Scheduled</option>
          </select>
        </label>
        {mode === "Scheduled" && (
          <label>
            Appointment (IST)
            <input required type="datetime-local" name="time" />
          </label>
        )}
        <button className="primary">Compare providers</button>
      </form>
      {trip && state.match && (
        <>
          <p id="quotes">
            Estimated distance · searched {state.match.radius} km
          </p>
          {!state.match.offers.length && (
            <p>
              No verified providers available. Try another service or check
              later.
            </p>
          )}
          {preferred && !state.match.offers.some((o) => o.id === preferred) && (
            <p>
              The sample provider is unavailable. Choose from the current offers
              below.
            </p>
          )}
          {state.match.offers.map((o, i) => (
            <article key={o.id}>
              {o.id === preferred ? (
                <small>Your selection</small>
              ) : (
                !i && <small>Recommended</small>
              )}
              <h3>{o.name}</h3>
              <p>
                {o.km} km · {o.eta} min · Available
              </p>
              <p>
                Base ₹{o.base} + distance ₹{o.distance}
                {o.materials > 0 && " + fuel ₹" + o.materials}
              </p>
              <button
                className="primary"
                onClick={() =>
                  act("book", { ...trip, provider: o.id, total: o.total })
                }
              >
                Confirm & simulate ₹{o.total} payment
              </button>
            </article>
          ))}
        </>
      )}
    </>
  );
}
function invoice(job) {
  const { offer } = job;
  const content = [
    "FuelSOS · SIMULATION ONLY",
    "#" + job.id,
    new Date(job.created).toISOString(),
    services[job.service][0],
    job.vehicle,
    offer.name,
    "Base ₹" + offer.base,
    "Distance ₹" + offer.distance,
    "Fuel ₹" + offer.materials,
    "Total ₹" + offer.total,
    job.payment,
  ].join("\n");
  const link = document.createElement("a");
  link.href = URL.createObjectURL(new Blob([content], { type: "text/plain" }));
  link.download = "FuelSOS-" + job.id + ".txt";
  link.click();
  setTimeout(() => URL.revokeObjectURL(link.href), 1000);
}
export function Orders({ state, act }) {
  const { role } = state.user;
  const customer = role === "customer";
  const provider = role === "provider";
  const partner = role === "partner";
  const completed = state.jobs.filter((j) => j.state === "completed");
  return (
    <section>
      <h3>Service history · {state.jobs.length}</h3>
      {(provider || partner) && (
        <p>
          {completed.length} completed · ₹
          {completed.reduce(
            (sum, j) =>
              sum +
              (partner ? j.offer.distance : j.offer.total - j.offer.distance),
            0,
          )}{" "}
          simulated earnings
        </p>
      )}
      {state.jobs.map((job) => {
        const move = (next, extra = {}) =>
          act("transition", { id: job.id, next, ...extra });
        const active = !["completed", "rejected", "cancelled"].includes(
          job.state,
        );
        return (
          <article key={job.id}>
            <small>
              #{job.id} · {job.state}
            </small>
            <h3>{services[job.service][0]}</h3>
            <p>
              {job.vehicle} · {job.mode} · {places[job.location][0]}
              <br />
              {new Date(job.time).toLocaleString("en-IN", {
                timeZone: "Asia/Kolkata",
              })}{" "}
              IST
            </p>
            {job.fuel && (
              <p>
                {job.fuel} · {job.amount} {job.unit}
              </p>
            )}
            <p>
              {job.offer.name} · ₹{job.offer.total} · {job.payment}
            </p>
            {job.partnerName && <p>Partner · {job.partnerName}</p>}
            {job.position && (
              <>
                <progress
                  max={job.offer.eta}
                  value={job.offer.eta - job.minutes}
                />
                <p>
                  Simulated GPS · {job.position.join(", ")} · {job.minutes} min
                </p>
              </>
            )}
            {customer && (
              <>
                {job.code && <h3>Completion OTP · {job.code}</h3>}
                <button onClick={() => invoice(job)}>Invoice</button>
                {active && (
                  <button onClick={() => move("cancelled")}>
                    Cancel & refund
                  </button>
                )}
                {job.state === "completed" && !job.stars && (
                  <form
                    onSubmit={(e) => {
                      e.preventDefault();
                      act("review", {
                        id: job.id,
                        stars: +e.target.elements.rating.value,
                        text: e.target.elements.comment.value,
                      });
                    }}
                  >
                    <label>
                      Rating
                      <select name="rating">
                        {[5, 4, 3, 2, 1].map((n) => (
                          <option key={n}>{n}</option>
                        ))}
                      </select>
                    </label>
                    <input
                      name="comment"
                      required
                      maxLength={80}
                      aria-label="Review"
                    />
                    <button>Post review</button>
                  </form>
                )}
                {!job.dispute && (
                  <details>
                    <summary>Report an issue</summary>
                    <form
                      onSubmit={(e) => {
                        e.preventDefault();
                        act("dispute", {
                          id: job.id,
                          text: e.target.elements.reason.value,
                        });
                      }}
                    >
                      <input
                        required
                        name="reason"
                        aria-label="Reason"
                        maxLength={80}
                      />
                      <button>Submit dispute</button>
                    </form>
                  </details>
                )}
              </>
            )}
            {job.review && (
              <p>
                {job.stars}/5 · {job.review}
              </p>
            )}
            {job.dispute && (
              <p>
                Issue · {job.dispute} · {job.resolution || "Open"}
              </p>
            )}
            {provider && job.state === "requested" && (
              <>
                <button onClick={() => move("accepted")}>Accept</button>
                <button onClick={() => move("rejected")}>Reject</button>
              </>
            )}
            {provider && job.state === "accepted" && (
              <>
                <p>Assign an available partner at the scheduled time.</p>
                {state.team
                  .filter((p) => p.profile.available)
                  .map((p) => (
                    <button
                      key={p.id}
                      onClick={() => move("assigned", { partner: p.id })}
                    >
                      Assign {p.profile.name}
                    </button>
                  ))}
              </>
            )}
            {(partner ||
              (customer && job.offer.id < 0 && job.state === "arrived")) &&
              active && (
                <>
                  <p>
                    {places[job.origin][0]} → {places[job.location][0]} ·{" "}
                    {places[job.location].slice(1).join(", ")}
                  </p>
                  {job.state === "assigned" && (
                    <button onClick={() => move("travelling")}>
                      Start simulated route
                    </button>
                  )}
                  {job.state === "travelling" && (
                    <button onClick={() => move("arrived")}>
                      Mark arrived
                    </button>
                  )}
                  {job.state === "arrived" && (
                    <form
                      onSubmit={(e) => {
                        e.preventDefault();
                        move("completed", {
                          code: e.target.elements.otp.value,
                        });
                      }}
                    >
                      <label>
                        Customer OTP
                        <input name="otp" pattern="[0-9]{6}" required />
                      </label>
                      <button>Complete service</button>
                    </form>
                  )}
                </>
              )}
          </article>
        );
      })}
    </section>
  );
}
