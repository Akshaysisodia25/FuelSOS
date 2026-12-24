import { useContext } from "react";
import { Extras } from "../lab/v4/context.js";
import { Pickup, MapsLink } from "./Pickup.jsx";
import { useEffect, useState, useRef } from "react";
import {
  ArrowLeft,
  ArrowRight,
  Check,
  CheckCircle2,
  Minus,
  Plus,
} from "lucide-react";
import { services } from "./catalog.js";
import { places, pickupPlace } from "./places.js";
import { Tracking } from "./Discovery.jsx";
import { ServiceArt } from "./Artwork.jsx";
const stages = [
  "Service",
  "Vehicle",
  "Pickup",
  "Provider",
  "Review",
  "Confirmation",
];
export function Booking({
  state,
  act,
  initial,
  pickup,
  point,
  preferred,
  timing,
  busy,
  track,
  guest,
  resume,
}) {
  const { Garage, Meter } = useContext(Extras);
  const [step, advance] = useState(resume ? 1 : 0);
  const [unconfirmed, pendingPickup] = useState(false);
  const [trip, update] = useState(() => ({
    service: initial,
    location: pickup,
    point,
    mode: initial === 8 ? "Scheduled" : timing,
    ...resume?.trip,
    vehicle: state.vehicles[0]?.id || 0,
    unit: "L",
    amount: 1,
    fuel: "Petrol",
  }));
  const [newVehicle, describe] = useState("");
  const [appointment, schedule] = useState(resume?.appointment ?? "");
  const [match, setMatch] = useState();
  const [chosen, choose] = useState(preferred);
  const heading = useRef();
  const offer = match?.offers.find((o) => o.id === chosen);
  const { service, vehicle, location, mode, fuel, amount, unit } = trip;
  const max = unit === "L" ? 20 : 2000;
  const change = (values) => update((previous) => ({ ...previous, ...values }));
  useEffect(() => {
    heading.current.focus({ preventScroll: true });
    heading.current.closest("dialog")?.scrollTo(0, 0);
  }, [step]);
  async function next(e) {
    e.preventDefault();
    if (busy || (step === 2 && unconfirmed)) return;
    if (guest) return guest({ trip, appointment });
    if (step === 1 && !vehicle) {
      const added = await act("vehicle", { name: newVehicle });
      if (!added) return;
      change({ vehicle: added.vehicles.at(-1).id });
      describe("");
    }
    if (step === 2) {
      const input = {
        ...trip,
        time: mode === "Scheduled" ? Date.parse(appointment + "+05:30") : null,
        key: crypto.randomUUID(),
      };
      const reply = await act("search", input);
      if (!reply?.match) return;
      update(input);
      setMatch(reply.match);
      choose(
        reply.match.offers.find((o) => o.id === chosen)?.id ??
          reply.match.offers[0]?.id,
      );
    }
    if (step === 4) {
      const booked = await act("book", {
        ...trip,
        provider: chosen,
        total: offer.total,
      });
      if (!booked) return;
    }
    advance(step + 1);
  }
  function choices(field, options) {
    return (
      <div className="options">
        {options.map((value) => (
          <button
            key={value}
            type="button"
            aria-pressed={trip[field] === value}
            onClick={() =>
              change({
                [field]: value,
                ...(field === "unit"
                  ? { amount: value === "L" ? 1 : 100 }
                  : {}),
              })
            }
          >
            {value === "Urgent"
              ? "Emergency"
              : value === "L"
                ? "Litres"
                : value === "₹"
                  ? "Rupees"
                  : value}
          </button>
        ))}
      </div>
    );
  }
  return (
    <div className="wizard">
      <div
        className="meter"
        aria-label={"Step " + (step + 1) + " of " + stages.length}
        role="img"
      >
        {stages.map((name, i) => (
          <i className={i <= step ? "filled" : ""} key={name} />
        ))}
      </div>
      <h3 tabIndex={-1} ref={heading}>
        {step === 5
          ? "Simulation confirmed"
          : step + 1 + " / 6 · " + stages[step]}
      </h3>
      <form key={step} onSubmit={next}>
        <fieldset disabled={busy}>
          {step === 0 && (
            <>
              <div className="serviceChoice">
                <ServiceArt index={service} />
                <label>
                  Choose service
                  <select
                    value={service}
                    onChange={(e) => {
                      const index = +e.target.value;
                      change({
                        service: index,
                        mode: index === 8 ? "Scheduled" : mode,
                      });
                      choose(null);
                    }}
                  >
                    {services.map(([name], i) => (
                      <option key={name} value={i}>
                        {name}
                      </option>
                    ))}
                  </select>
                </label>
              </div>
              <p>{services[service][1]}</p>
              {Meter && <Meter {...{ amount, max, unit, service }} />}
              {service === 7 && (
                <strong>Injured or in danger? Call 112 first.</strong>
              )}
              {service === 0 && (
                <>
                  {choices("fuel", ["Petrol", "Diesel"])}
                  {choices("unit", ["L", "₹"])}
                  <div className="counter">
                    <button
                      type="button"
                      aria-label="Decrease amount"
                      disabled={amount <= 1}
                      onClick={() =>
                        change({
                          amount: Math.max(1, amount - (unit === "L" ? 1 : 50)),
                        })
                      }
                    >
                      <Minus />
                    </button>
                    <label>
                      {unit === "₹" ? "₹" : ""}
                      <input
                        aria-label="Fuel amount"
                        type="number"
                        min="1"
                        max={max}
                        required
                        value={amount}
                        onChange={(e) =>
                          change({
                            amount:
                              e.target.value === "" ? "" : +e.target.value,
                          })
                        }
                      />
                      {unit === "L" ? "L" : ""}
                    </label>
                    <button
                      type="button"
                      aria-label="Increase amount"
                      disabled={amount >= max}
                      onClick={() =>
                        change({
                          amount: Math.min(
                            max,
                            Number(amount) + (unit === "L" ? 1 : 50),
                          ),
                        })
                      }
                    >
                      <Plus />
                    </button>
                  </div>
                  {choices(
                    "amount",
                    unit === "L" ? [1, 2, 5, 10] : [100, 200, 500, 1000],
                  )}
                  <p>
                    {fuel} · ₹{fuel === "Petrol" ? 95 : 88}/L · simulated
                  </p>
                </>
              )}
              {service !== 8 &&
                choices("mode", ["Standard", "Urgent", "Scheduled"])}
              {mode === "Scheduled" && (
                <label>
                  Appointment (IST)
                  <input
                    type="datetime-local"
                    required
                    value={appointment}
                    onChange={(e) => schedule(e.target.value)}
                  />
                </label>
              )}
            </>
          )}
          {step === 1 && (
            <>
              {state.vehicles.length > 0 && (
                <label>
                  Select vehicle
                  <select
                    value={vehicle}
                    onChange={(e) => change({ vehicle: +e.target.value })}
                  >
                    {state.vehicles.map((v) => (
                      <option value={v.id} key={v.id}>
                        {v.name}
                      </option>
                    ))}
                    <option value="0">Add another vehicle</option>
                  </select>
                </label>
              )}
              {!vehicle && Garage && <Garage choose={describe} initial={0} />}{" "}
              {!vehicle && (
                <label>
                  Add your vehicle
                  <input
                    value={newVehicle}
                    onChange={(e) => describe(e.target.value)}
                    placeholder="e.g. Honda Activa"
                    required
                    maxLength={80}
                    pattern=".*\S.*"
                  />
                </label>
              )}
            </>
          )}
          {step === 2 && (
            <>
              <p>Confirm your simulated pickup in Yamunanagar.</p>
              <Pickup
                location={location}
                point={trip.point}
                onPending={pendingPickup}
                onPick={(location, point) => change({ location, point })}
              />
            </>
          )}
          {step === 3 && (
            <>
              <p>
                {pickupPlace(trip)[0]} · {match.radius} km search radius
              </p>
              {!match.offers.length && (
                <p>No available providers. Change the pickup or service.</p>
              )}
              {match.offers.map((o, i) => (
                <button
                  className="quote"
                  key={o.id}
                  type="button"
                  aria-pressed={chosen === o.id}
                  onClick={() => choose(o.id)}
                >
                  <span>
                    {o.name}
                    <small>
                      {i === 0 ? "Recommended · " : ""}
                      {o.km} km · {o.eta} min
                    </small>
                  </span>
                  <strong>₹{o.total}</strong>
                </button>
              ))}
            </>
          )}
          {step === 4 && (
            <>
              <h3>{offer.name}</h3>
              <p>
                {services[service][0]} ·{" "}
                {state.vehicles.find((v) => v.id === vehicle)?.name} ·{" "}
                {pickupPlace(trip)[0]}
                <br />
                {mode === "Scheduled"
                  ? appointment.replace("T", " ") + " IST"
                  : mode}
              </p>
              <div className="row">
                Service fee<strong>₹{offer.base}</strong>
              </div>
              <div className="row">
                Travel · {offer.km} km<strong>₹{offer.distance}</strong>
              </div>
              {service === 0 && (
                <div className="row">
                  {fuel} · {unit === "L" ? amount + " L" : "₹" + amount}
                  <strong>₹{offer.materials}</strong>
                </div>
              )}
              <div className="row">
                Total<strong>₹{offer.total}</strong>
              </div>
              <p>Simulated payment only. No money will be charged.</p>
            </>
          )}
          {step === 5 ? (
            <div className="success">
              <CheckCircle2 />
              <h3>{services[service][0]}</h3>
              <p>
                {offer.name} · {pickupPlace(trip)[0]} · ₹{offer.total}
              </p>
              <button className="primary" type="button" onClick={track}>
                View booking <ArrowRight />
              </button>
            </div>
          ) : (
            <div className="actions">
              {step > 0 && (
                <button
                  type="button"
                  aria-label="Previous step"
                  onClick={() => advance(step - 1)}
                >
                  <ArrowLeft />
                </button>
              )}
              <button
                className="primary"
                disabled={(step === 2 && unconfirmed) || (step === 3 && !offer)}
              >
                {busy
                  ? "Please wait…"
                  : [
                      guest ? "Sign in to choose vehicle" : "Choose vehicle",
                      "Confirm pickup",
                      "Find providers",
                      "Review price",
                      "Confirm simulated booking",
                    ][step]}
                <ArrowRight />
              </button>
            </div>
          )}
        </fieldset>
      </form>
    </div>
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
      {!state.jobs.length && <p>No bookings yet.</p>}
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
              {job.vehicle} · {job.mode} · {pickupPlace(job)[0]}{" "}
              <MapsLink place={pickupPlace(job)} />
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
            {active && Number.isInteger(job.origin) && <Tracking job={job} />}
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
                    {places[job.origin][0]} → {pickupPlace(job)[0]} ·{" "}
                    {pickupPlace(job).slice(1).join(", ")}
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
