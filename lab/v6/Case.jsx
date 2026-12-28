import { useState, useEffect, useRef } from "react";
import { api, saveText, speak } from "./client.js";
import { places } from "../../src/places.js";
import { services } from "../../src/catalog.js";
import { parts } from "./logic.js";

export function Case({ active, useCase, go, family, voice }) {
  const [c, set] = useState(null),
    [error, warn] = useState(""),
    [busy, wait] = useState(false),
    [now, tick] = useState(Date.now()),
    [consent, agree] = useState(false),
    [message, edit] = useState(""),
    [guest, invite] = useState(null),
    [copied, copy] = useState(false);
  const version = useRef(-1);
  const helper = location.hash.startsWith("#family=");
  function receive(data) {
    if (data.record.rev < version.current) return;
    version.current = data.record.rev;
    set(data.record);
    invite(data.guest);
  }
  useEffect(() => {
    if (!active) return;
    let live = true;
    const refresh = async () => {
      tick(Date.now());
      try {
        const r = await api("read", { key: active });
        if (live) receive(r);
      } catch (e) {
        if (live) {
          warn(e.message);
          set(null);
        }
      }
    };
    refresh();
    const timer = setInterval(refresh, 2000);
    return () => {
      live = false;
      clearInterval(timer);
    };
  }, [active]);
  useEffect(() => {
    if (voice && c) speak(c.state);
  }, [c?.state, voice]);
  async function act(op, data = {}) {
    if (busy) return;
    wait(true);
    warn("");
    try {
      const r = await api(op, { key: active, rev: c.rev, ...data });
      receive(r);
      tick(Date.now());
      if (op === "message") edit("");
    } catch (e) {
      warn(e.message);
    } finally {
      wait(false);
    }
  }
  const btn = (op, label, opts) => (
    <button type="button" disabled={busy} onClick={() => act(op, opts)}>
      {label}
    </button>
  );
  if (!active)
    return (
      <>
        <p>
          {family
            ? "Create a protected simulation, then invite a family member to approve the quote, pay virtually, chat and follow the driver."
            : "Rehearse a cancellation, a delayed arrival, a failed repair or a repeat fault without spending real money."}
        </p>
        <section>
          <h3>Included in the simulation</h3>
          <p>
            Replacement provider after cancellation · ₹50 delay credit · up to
            ₹200 towards towing · one free revisit per case.
          </p>
          <small>
            Test details only. Sessions last up to an hour and may reset. No real coverage,
            payment or dispatch.
          </small>
        </section>
        <button className="sixMain" onClick={() => go(1)}>
          Find a provider
        </button>
      </>
    );
  const link = guest ? location.origin + "/?ui=v6#family=" + guest : "";
  const total = c ? Math.max(0, c.offer.total + c.extra - c.credit) : 0;
  const end = async () => {
    if (!helper && c) {
      try {
        await api("leave", { key: active, rev: c.rev });
      } catch (e) {
        warn(e.message);
        return;
      }
    }
    useCase(null);
    go(1);
  };
  return (
    <>
      {error && <p role="alert">{error}</p>}
      {!c && !error && <p>Loading demo rescue…</p>}
      {c && (
        <>
          <small>
            {helper ? "Family member" : "Driver"} · Temporary simulation · expires{" "}
            {new Date(c.exp).toLocaleTimeString()}
          </small>
          <section>
            <h3>
              {c.state}
              <b>₹{total}</b>
            </h3>
            <p>
              {c.offer.name} · {places[c.location][0]} · {c.vehicle} ·{" "}
              {services[c.service][0]}
            </p>
            <small>
              Base ₹{c.offer.base} · travel ₹
              {c.offer.total - c.offer.base - c.offer.materials - c.offer.toll}{" "}
              · materials ₹{c.offer.materials} · toll ₹{c.offer.toll} · extras ₹
              {c.extra} · credit ₹{c.credit}
            </small>
            {c.part > 0 && (
              <p>
                {parts[c.part]} ·{" "}
                {c.reserved ? "Reserved" : "Stock checked at approval"}
              </p>
            )}
            {c.initial > 0 && (
              <p>Prior inspection ₹{c.initial} · tow quoted separately</p>
            )}
            {c.refunded && (
              <p>
                Previous offer refunded in simulation. Review the replacement if
                available.
              </p>
            )}
            {c.state === "Quote" && (
              <div className="sixLine">
                {btn("approve", "Approve & simulate payment · ₹" + total)}
              </div>
            )}
            {c.state !== "Quote" && c.state !== "Refunded" && (
              <p>Simulated payment · {c.payer}</p>
            )}
            {c.state === "En route" && (
              <>
                <div
                  className="sixTrack"
                  role="img"
                  aria-label="Simulated vehicle approaching pickup"
                >
                  <span
                    style={{
                      left:
                        Math.max(
                          0,
                          Math.min(
                            94,
                            (94 * (now - c.departed)) /
                              (c.arrival - c.departed),
                          ),
                        ) + "%",
                    }}
                  >
                    ➜
                  </span>
                </div>
                <p>
                  Simulated arrival in{" "}
                  {Math.max(0, Math.ceil((c.arrival - now) / 1000))} seconds{" "}
                  {c.revisited ? "· Free revisit" : ""}
                </p>
                {!helper &&
                  !c.late &&
                  btn("late", "Simulate delay · ₹50 credit")}
              </>
            )}
            {!helper &&
              ["En route", "Arrived"].includes(c.state) &&
              btn("cancelProvider", "Simulate provider cancellation")}
            {c.state === "Approval needed" && (
              <>
                <p>
                  {c.reason} · Additional ₹{c.pending} · new total ₹
                  {total + c.pending}
                </p>
                {btn("accept", "Approve extra")}
                {btn("decline", "Decline extra")}
              </>
            )}
            {c.state === "Arrived" && !helper && (
              <>
                <form
                  onSubmit={(e) => {
                    e.preventDefault();
                    const f = new FormData(e.target);
                    act("extra", {
                      amount: +f.get("amount"),
                      reason: f.get("reason"),
                    });
                  }}
                >
                  <label>
                    Additional work
                    <input
                      name="reason"
                      required
                      maxLength={80}
                      placeholder="Example · new valve"
                    />
                  </label>
                  <label>
                    Additional cost in rupees
                    <input
                      name="amount"
                      type="number"
                      min={1}
                      max={100000}
                      required
                    />
                  </label>
                  <button disabled={busy}>Request approval</button>
                </form>
                <div className="sixLine">
                  {c.service !== 1 &&
                    btn("tow", "Repair failed · review towing")}
                  {btn("finish", "Confirm simulation complete")}
                </div>
              </>
            )}
            {["Completed", "Dispute opened"].includes(c.state) && (
              <>
                <button
                  onClick={() =>
                    saveText(
                      "Simulated-rescue",
                      [
                        "FuelSOS · Simulation only",
                        c.offer.name,
                        services[c.service][0],
                        "First service ₹" + (c.initial || 0),
                        "Current quote ₹" + c.offer.total,
                        "Extra ₹" + c.extra,
                        "Credit ₹" + c.credit,
                        "Total ₹" + (total + (c.initial || 0)),
                      ].join("\n"),
                    )
                  }
                >
                  Download invoice
                </button>
                {c.state === "Completed" && (
                  <>
                    {!helper &&
                      !c.revisited &&
                      btn("revisit", "Same fault · free revisit")}
                    {btn("dispute", "Open demo dispute")}
                  </>
                )}
              </>
            )}
          </section>
          {!helper && !guest && (
            <section>
              <h3>Invite family</h3>
              <label>
                <input
                  type="checkbox"
                  checked={consent}
                  onChange={(e) => agree(e.target.checked)}
                />{" "}
                Share this area, case, chat and virtual payment controls until
                revoked or expired.
              </label>
              <button
                disabled={!consent || busy}
                onClick={() => act("invite", { consent })}
              >
                Create private link
              </button>
            </section>
          )}
          {guest && (
            <section>
              <small>
                Open in a second tab on this device. Anyone with the link can view
                this case and approve simulated costs.
              </small>
              <input
                aria-label="Private family link"
                readOnly
                value={link}
                onFocus={(e) => e.target.select()}
              />
              <button
                onClick={() =>
                  navigator.clipboard
                    .writeText(link)
                    .then(() => copy(true))
                    .catch(() => warn("Select the link to copy manually."))
                }
              >
                {copied ? "Copied" : "Copy link"}
              </button>
              {btn("revoke", "Revoke access")}
            </section>
          )}
          {(guest || helper) && (
            <section>
              <h3>Family chat</h3>
              <small>
                Driver and invited family member only. No real mechanic is
                contacted.
              </small>
              {c.messages.map(({ who, text }, i) => (
                <p key={i}>
                  <strong>{who}</strong> · {text}
                </p>
              ))}
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  act("message", { text: message });
                }}
              >
                <input
                  aria-label="Family message"
                  maxLength={200}
                  value={message}
                  onChange={(e) => edit(e.target.value)}
                  placeholder="Test messages only"
                />
                <button disabled={!message.trim() || busy}>Send in demo</button>
              </form>
            </section>
          )}
        </>
      )}
      <button className="sixLink" disabled={!!guest || busy} onClick={end}>
        {guest ? "Revoke link before leaving" : "Leave session & start another"}
      </button>
    </>
  );
}
