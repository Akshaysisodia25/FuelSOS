import { useState, useRef, useEffect } from "react";
import {
  AudioLines,
  ChevronRight,
  Stethoscope,
  ShieldCheck,
  CarFront,
  Route,
  Truck,
  X,
  Mic,
  Paperclip,
  Volume2,
  ArrowRight,
  MapPin,
  Wallet,
  Users,
  WifiOff,
} from "lucide-react";
import {
  api,
  read,
  save,
  frame,
  sound,
  speak,
  sync,
  saveText,
} from "./client.js";
import { services } from "../../src/catalog.js";
import { places } from "../../src/places.js";
import { serviceIcons } from "../v4/serviceIcons.js";
import {
  findings,
  infer,
  parts,
  fit,
  scenarios,
  compare,
  needs,
  crews,
  checkPrice,
  bands,
  itinerary,
  routes,
  draft,
} from "./logic.js";
import { Passport } from "./Passport.jsx";
import { Case } from "./Case.jsx";
import "./copilot.css";
const tools = [
  ["Diagnose", Stethoscope],
  ["Rescue", Truck],
  ["Family", Users],
  ["Journey", Route],
  ["Offline", WifiOff],
  ["Passport", CarFront],
  ["Prices", Wallet],
  ["Guarantee", ShieldCheck],
];
export function Field({ name, value, set, options }) {
  return (
    <label>
      {name}
      <select value={value} onChange={(e) => set(+e.target.value)}>
        {options.map((o, i) => (
          <option key={i} value={i}>
            {o}
          </option>
        ))}
      </select>
    </label>
  );
}
export function Copilot(props) {
  const [tab, go] = useState(() =>
    location.hash.startsWith("#family=") ? 2 : null,
  );
  const [draft, setDraft] = useState({
    location: props.pickup,
    service: props.service,
    vehicle: "Car",
    part: 0,
    side: 0,
  });
  const [voice, setVoice] = useState(false);
  const [active, select] = useState(() =>
    location.hash.startsWith("#family=")
      ? location.hash.slice(8)
      : sessionStorage.getItem("v6case"),
  );
  const [status, notify] = useState("");
  const dialog = useRef(null);
  useEffect(() => {
    const open = () => go(5);
    window.addEventListener("v6passport", open);
    return () => window.removeEventListener("v6passport", open);
  }, []);
  useEffect(() => {
    if (tab !== null) {
      dialog.current.showModal();
      dialog.current.querySelector("main").scrollTop = 0;
      dialog.current.querySelector("h2").focus({ preventScroll: true });
    }
  }, [tab]);
  function change(patch) {
    setDraft((old) => ({ ...old, ...patch }));
  }
  function close() {
    go(null);
    window.speechSynthesis?.cancel();
  }
  function exit(fn) {
    close();
    fn();
  }
  function useCase(key) {
    select(key);
    if (key) sessionStorage.setItem("v6case", key);
    else {
      sessionStorage.removeItem("v6case");
      history.replaceState(null, "", location.pathname + location.search);
    }
  }
  const data = {
    ...props,
    ...draft,
    active,
    useCase,
    go,
    change,
    exit,
    voice,
    setVoice,
    notify,
  };
  return (
    <>
      <button
        className="sixLaunch"
        onClick={() => {
          change({ location: props.pickup, service: props.service });
          go(0);
        }}
      >
        <AudioLines />
        <span>
          SOS Copilot<small>Diagnose, protect & plan</small>
        </span>
        <ChevronRight />
      </button>
      {tab !== null && (
        <dialog
          ref={dialog}
          className="six"
          onCancel={close}
          aria-label="SOS Copilot"
        >
          <header>
            <AudioLines />
            <strong>SOS Copilot</strong>
            <small>V6 · Simulation</small>
            <button aria-label="Close Copilot" onClick={close}>
              <X />
            </button>
          </header>
          <div className="sixShell">
            <nav aria-label="Copilot tools">
              {tools.map(([name, Icon], i) => (
                <button
                  key={name}
                  aria-pressed={tab === i}
                  onClick={() => {
                    notify("");
                    go(i);
                  }}
                >
                  <Icon />
                  {name}
                </button>
              ))}
            </nav>
            <main>
              <h2 tabIndex={-1}>
                {
                  [
                    "What happened?",
                    "Find the right help",
                    "Family rescue",
                    "Plan your drive",
                    "Low signal rescue",
                    "Vehicle passport",
                    "Check a repair quote",
                    "Rescue guarantee",
                  ][tab]
                }
              </h2>
              {status && <p role="status">{status}</p>}
              {tab === 0 && <Doctor {...data} />}
              {tab === 1 && <Rescue {...data} />}
              {(tab === 2 || tab === 7) && (
                <Case {...data} family={tab === 2} />
              )}
              {tab === 3 && <Journey {...data} />}
              {tab === 4 && <Offline {...data} />}
              {tab === 5 && <Passport {...data} />}
              {tab === 6 && <Prices {...data} />}
            </main>
          </div>
          <footer>
            <span>
              <MapPin />
              {places[draft.location][0]}
            </span>
            <button onClick={() => exit(() => props.show("emergency"))}>
              Emergency help
            </button>
          </footer>
        </dialog>
      )}
    </>
  );
}
const names = services.map((s) => s[0]);
function Doctor({ go, exit, book, change, voice, setVoice, location }) {
  const [text, write] = useState(""),
    [image, pic] = useState(""),
    [note, report] = useState(""),
    [result, set] = useState(null),
    [busy, wait] = useState(false),
    [lang, language] = useState(0),
    [listening, listen] = useState(false);
  const mic = useRef(),
    answer = useRef();
  useEffect(() => {
    if (result) answer.current?.scrollIntoView({ block: "nearest" });
  }, [result]);
  useEffect(() => () => mic.current?.abort(), []);
  const recognition =
    window.SpeechRecognition || window.webkitSpeechRecognition;
  function record() {
    if (listening) {
      mic.current?.stop();
      return;
    }
    if (!recognition) return;
    const r = (mic.current = new recognition());
    r.lang = lang ? "hi-IN" : "en-IN";
    r.onresult = (e) => {
      write(e.results[0][0].transcript.slice(0, 600));
      set(null);
    };
    r.onerror = () => report("Microphone unavailable. Type instead.");
    r.onend = () => listen(false);
    try {
      r.start();
      listen(true);
      setVoice(true);
    } catch {
      report("Voice unavailable. Type instead.");
    }
  }
  async function attach(file) {
    if (!file) return;
    wait(true);
    report("");
    set(null);
    pic("");
    try {
      if (file.type.startsWith("audio")) report(await sound(file));
      else if (__V6_HOSTED__) report("Use audio or type the warning text.");
      else {
        const frames = file.type.startsWith("video") ? [0, 0.45, 0.85] : [0],
          observations = new Set();
        for (const ratio of frames) {
          const url = await frame(file, ratio);
          if (!ratio) pic(url);
          const { text } = await api("vision", { image: url.split(",")[1] });
          if (text) observations.add(text);
        }
        const words = [...observations].join(" · ").slice(0, 400);
        report(
          words
            ? "English frame text · " + words
            : "No readable dashboard text. Describe the warning.",
        );
        if (words) write((v) => (v + " " + words).trim().slice(0, 600));
      }
    } catch (e) {
      report(e.message);
    } finally {
      wait(false);
    }
  }
  async function check() {
    wait(true);
    try {
      let reply;
      try {
        reply = await api("diagnose", { text });
      } catch {
        reply = { service: infer(text), source: "Offline keywords" };
      }
      set(reply);
      if (reply.service >= 0) {
        change({ service: reply.service, part: 0 });
        if (voice)
          speak(
            findings[reply.service] +
              (reply.service === 7
                ? ""
                : " Base fee " +
                  services[reply.service][2] +
                  " rupees. Review before booking."),
          );
      }
    } finally {
      wait(false);
    }
  }
  const id = result?.service;
  return (
    <>
      <p>
        Describe the symptoms in English, Hindi or Hinglish. Use test details
        only. The symptom checker suggests a service, not a confirmed diagnosis.
      </p>
      <textarea
        disabled={busy}
        maxLength={600}
        aria-label="Vehicle symptoms"
        placeholder="My car clicks but won’t start…"
        value={text}
        onChange={(e) => {
          write(e.target.value);
          set(null);
        }}
      />
      <div className="sixLine">
        <label className="sixFile">
          <Paperclip />
          {__V6_HOSTED__ ? "Add audio" : "Add media"}
          <input
            type="file"
            accept={__V6_HOSTED__ ? "audio/*" : "image/*,video/*,audio/*"}
            disabled={busy}
            onChange={(e) => attach(e.target.files[0])}
          />
        </label>
        <select
          aria-label="Speech language"
          value={lang}
          onChange={(e) => language(+e.target.value)}
        >
          <option value="0">English</option>
          <option value="1">हिन्दी</option>
        </select>
        <button onClick={record} disabled={!recognition || busy}>
          <Mic />
          {listening ? "Stop" : "Speak"}
        </button>
        <button
          aria-label="Read answers aloud"
          aria-pressed={voice}
          onClick={() => setVoice(!voice)}
          disabled={!window.speechSynthesis}
        >
          <Volume2 />
        </button>
      </div>
      <small>
        {__V6_HOSTED__ ? "Keyword suggestions · Photo and video text recognition available on localhost only." : "Photo or 3 video frames for local English text recognition"} Audio for
        sound peaks only.{" "}
        {recognition
          ? "Voice input may use your browser’s online service."
          : "Voice input unavailable in this browser."}
      </small>
      {image && <img className="sixPhoto" src={image} alt="Selected frame" />}
      {note && <p role="status">{note}</p>}
      <div className="sixLine">
        {["Tik tik, start nahi ho rahi", "Flat tyre", "Lost keys"].map((t) => (
          <button
            key={t}
            disabled={busy}
            onClick={() => {
              write(t);
              set(null);
            }}
          >
            {t}
          </button>
        ))}
      </div>
      <button
        className="sixMain"
        disabled={busy || !text.trim() || listening}
        onClick={check}
      >
        {busy ? "Checking symptoms…" : "Check symptoms"}
        <ArrowRight />
      </button>
      {result && (
        <section ref={answer} aria-live="polite">
          <small>{result.source}</small>
          {id < 0 ? (
            <p>Please describe what changed, or choose a service directly.</p>
          ) : (
            <>
              <h3>
                <img src={serviceIcons[id].url} alt="" />
                {names[id]}
              </h3>
              <p>{findings[id]}</p>
              {id !== 7 && (
                <p>
                  {compare({ location, service: id })[0].name} · estimated{" "}
                  {compare({ location, service: id })[0].eta} min near{" "}
                  {places[location][0]}
                </p>
              )}
              {id !== 7 && (
                <>
                  <p>From ₹{services[id][2]} · simulated base fee</p>
                  <button onClick={() => exit(() => book(id))}>
                    Review booking
                  </button>
                </>
              )}
            </>
          )}
          <button onClick={() => go(1)}>Compare providers</button>
        </section>
      )}
      <button className="sixLink" onClick={() => go(1)}>
        Choose a service manually <ChevronRight />
      </button>
    </>
  );
}
function Rescue(p) {
  const {
    service,
    location,
    change,
    side,
    part,
    vehicle,
    book,
    exit,
    useCase,
    go,
    notify,
    active,
  } = p;
  const vehicles = ["Car", "Motorcycle", "SUV", "Electric", "Truck"];
  const [sort, order] = useState(0),
    [stock, update] = useState(crews.map((c) => c.stock)),
    [busy, wait] = useState(false);
  useEffect(() => {
    const load = () =>
      api("stock")
        .then((r) => update(r.stock))
        .catch(() => {});
    load();
    const t = setInterval(load, 5000);
    return () => clearInterval(t);
  }, []);
  const rows = compare(pick(p), stock).filter((x) => x.available);
  const best = rows[0];
  useEffect(() => {
    if (p.voice && best)
      speak(
        best.name +
          " near " +
          places[location][0] +
          ". " +
          best.eta +
          " minutes. Simulated estimate " +
          best.total +
          " rupees.",
      );
  }, [service, location, part, side, vehicle, p.voice]);
  if (sort)
    rows.sort(
      (a, b) =>
        [0, a.eta - b.eta, a.total - b.total, b.trust - a.trust, b.fix - a.fix][
          sort
        ],
    );
  function pick({ service, location, side, vehicle, part }) {
    return { service, location, side, vehicle, part };
  }
  async function start(o) {
    wait(true);
    try {
      const r = await api("create", { ...pick(p), provider: o.id });
      useCase(r.key);
      notify("");
      go(2);
    } catch (e) {
      notify(e.message);
    } finally {
      wait(false);
    }
  }
  return (
    <>
      <p>
        Practice with sample roads, inventory and performance data. A protected
        simulation stays separate from account bookings.
      </p>
      <div className="sixGrid">
        <Field
          name="Service"
          options={names}
          value={service}
          set={(service) => change({ service, part: 0 })}
        />
        <Field
          name="Pickup area"
          options={places.map((x) => x[0])}
          value={location}
          set={(location) => change({ location })}
        />
        <Field
          name="Vehicle"
          options={vehicles}
          value={vehicles.indexOf(vehicle)}
          set={(i) => change({ vehicle: vehicles[i], part: 0 })}
        />
        <Field
          name="Carriageway"
          options={scenarios}
          value={side}
          set={(side) => change({ side })}
        />
        <Field
          name="Required stock"
          options={parts.map((v, i) => (i ? v + " · " + fit[i] : v))}
          value={part}
          set={(part) => change({ part })}
        />
        <Field
          name="Rank by"
          options={[
            "Recommended",
            "Quickest",
            "Lowest cost",
            "Trust score",
            "First visit success",
          ]}
          value={sort}
          set={order}
        />
      </div>
      {service === 7 && <p role="alert">{findings[7]}</p>}
      <small>
        {needs[service]} ·{" "}
        {side
          ? "Includes simulated U-turn access and tolls."
          : "Local distance estimates."}{" "}
        Stock refreshes every 5s.
      </small>
      {part > 0 && (
        <details>
          <summary>Parts desk · inventory simulation</summary>
          {crews.map((c, i) => (
            <p key={i}>
              {["North Garage", "City Roadside", "Highway Assist"][i]} ·{" "}
              {stock[i][part]} units{" "}
              {stock[i][part] < c.stock[part] && (
                <button
                  onClick={async () => {
                    try {
                      update((await api("restock", { row: i, part })).stock);
                    } catch (e) {
                      notify(e.message);
                    }
                  }}
                >
                  Simulate delivery
                </button>
              )}
            </p>
          ))}
        </details>
      )}
      {active && (
        <button className="sixLink" onClick={() => go(2)}>
          View current rescue
        </button>
      )}
      {!rows.length && (
        <p role="status">
          No compatible stock for this vehicle and service. Change the part or
          vehicle.
        </p>
      )}
      {rows.map((o) => (
        <section key={o.id}>
          <small>
            {o === best ? "Recommended · " : ""}Trust {o.trust}/100 · {o.jobs}{" "}
            simulated visits
          </small>
          <h3>
            {o.name.replace("Demo · ", "")} <b>₹{o.total}</b>
          </h3>
          <p>
            {o.eta} min · {o.km} km {part > 0 && " · " + o.stock + " in stock"}
          </p>
          {side > 0 && (
            <p>
              {o.detour
                ? "Opposite side · " +
                  o.access +
                  " km to U-turn · ₹" +
                  o.toll +
                  " toll"
                : "Same carriageway · direct access"}
            </p>
          )}
          <details>
            <summary>Why this score?</summary>
            <p>
              First visit fix {o.fix}% · On time {o.onTime}% · Price accuracy{" "}
              {o.fair}% · Repeat complaints {o.repeats}%
            </p>
            <small>
              Weighted 40%, 25%, 20% and 15% complaint-free respectively. Parts
              quoted separately.
            </small>
          </details>
          <div className="sixLine">
            <button
              className="sixMain"
              disabled={busy || !!active}
              onClick={() => start(o)}
            >
              Protected simulation
            </button>
            <button onClick={() => exit(() => book(service, o.id))}>
              Standard booking
            </button>
          </div>
        </section>
      ))}
      <small>
        Standard booking reconfirms pickup, eligibility and price with your
        account. Highway and stock scenarios apply only to protected
        simulations.
      </small>
    </>
  );
}
function Journey({ go }) {
  const [n, set] = useState(1),
    [range, limit] = useState(100);
  const plan = itinerary(n, range);
  const coverage = plan.segments.map((s) => ({
    mechanics: s.support,
    tow: Math.floor(s.support / 2),
    ev: Math.floor(s.support / 3),
  }));
  const summary = ["mechanics", "tow", "ev"]
    .map(
      (key, i) =>
        coverage.reduce((sum, c) => sum + c[key], 0) +
        " " +
        ["mechanics", "tow crews", "EV stops"][i],
    )
    .join(" · ");
  const lines = plan.segments.map(
    (s) =>
      s.name +
      " · " +
      s.km +
      " km · " +
      s.support +
      (s.support === 1 ? " provider" : " providers") +
      (s.gap ? " · sparse coverage" : "") +
      (s.refuel ? " · beyond estimated range" : ""),
  );
  const pack = [
    "FuelSOS · Simulation only · Not navigation",
    summary,
    ...lines,
    "Check tyres, battery and range before leaving.",
    "India emergency number 112. No real FuelSOS crews.",
    ...crews.map(
      (_, i) =>
        places[i][0] + " · " + compare({}).find((o) => o.id === -1 - i).name,
    ),
  ].join("\n");
  return (
    <>
      <p>
        From Yamunanagar · illustrative distances and coverage, for planning
        practice only.
      </p>
      <Field
        name="Destination"
        options={routes.map((r) => r[0])}
        value={n}
        set={set}
      />
      <label>
        Estimated range · {range} km
        <input
          type="range"
          min="10"
          max="500"
          step="10"
          value={range}
          onChange={(e) => limit(+e.target.value)}
        />
      </label>
      <h3>
        {plan.total} km · {plan.gaps} low-coverage stops
      </h3>
      <p>{summary} · simulation</p>
      <ol className="sixRoute">
        {lines.map((x) => (
          <li key={x}>{x}</li>
        ))}
      </ol>
      <p>
        {range < plan.total
          ? "Plan a range stop before " +
            plan.segments.find((x) => x.refuel).name +
            ". "
          : ""}
        Review tyre and battery records before leaving.
      </p>
      <div className="sixLine">
        <button
          className="sixMain"
          onClick={() => saveText("Journey-" + plan.title, pack)}
        >
          Download offline pack
        </button>
        <button onClick={() => go(5)}>Vehicle health</button>
      </div>
    </>
  );
}
function Offline({ location, service, change }) {
  const [landmark, edit] = useState(""),
    [note, set] = useState(""),
    [, tick] = useState(0);
  useEffect(() => {
    const rerender = () => tick((v) => v + 1);
    window.addEventListener("v6sync", rerender);
    return () => window.removeEventListener("v6sync", rerender);
  }, []);
  const text = draft(location, service, landmark);
  const queue = read("outbox", []);
  return (
    <>
      <p>
        Save a short request for this temporary simulator. No SMS or calls will be
        sent. In immediate danger contact 112 in India.
      </p>
      <Field
        name="Area"
        value={location}
        options={places.map((p) => p[0])}
        set={(location) => change({ location })}
      />
      <Field
        name="Help needed"
        value={service}
        options={names}
        set={(service) => change({ service })}
      />
      <label>
        Sample landmark
        <input
          value={landmark}
          maxLength={65}
          onChange={(e) => edit(e.target.value)}
        />
      </label>
      <section>{text}</section>
      <div className="sixLine">
        <button onClick={() => saveText("FuelSOS-SMS", text)}>
          Save SMS draft
        </button>
        <button
          className="sixMain"
          disabled={queue.length >= 10}
          onClick={() => {
            if (
              !save("outbox", [
                ...queue,
                { location, service, landmark, key: crypto.randomUUID() },
              ])
            )
              return set("Storage unavailable.");
            set("Queued on this device.");
            tick((v) => v + 1);
            sync();
          }}
        >
          Queue & sync
        </button>
      </div>
      <p role="status">
        {note} {read("outbox", []).length} pending · Last demo receipt{" "}
        {read("ticket", "—")}
      </p>
      <small>
        Retries on reconnect while V6 is open or when you reopen it.
      </small>
      <button className="sixLink" onClick={sync}>
        Retry now
      </button>
      {queue.length > 0 && (
        <button
          onClick={() => {
            save("outbox", []);
            tick((v) => v + 1);
            set("Pending drafts removed.");
          }}
        >
          Clear pending drafts
        </button>
      )}
    </>
  );
}
function Prices({ change, go }) {
  const [index, choose] = useState(0),
    [items, edit] = useState([150, 0, 0]),
    [result, set] = useState(),
    [evidence, attach] = useState(""),
    [error, warn] = useState("");
  const [approved, approve] = useState(false);
  function reset() {
    set(null);
    approve(false);
    warn("");
  }
  return (
    <>
      <p>
        Compare a quote against illustrative Yamunanagar prices. These are
        sample ranges, not surveyed market rates.
      </p>
      <Field
        name="Work"
        value={index}
        options={bands.map((b) => b[0])}
        set={(i) => {
          reset();
          choose(i);
          edit([bands[i][1], 0, 0]);
        }}
      />
      {["Labour", "Parts", "Travel & extras"].map((x, i) => (
        <label key={x}>
          {x} · ₹
          <input
            type="number"
            min="0"
            max="100000"
            value={items[i]}
            onChange={(e) => {
              reset();
              edit(items.map((a, j) => (i === j ? e.target.value : a)));
            }}
          />
        </label>
      ))}
      <label>
        Part photo · preview only
        <input
          type="file"
          accept="image/*"
          onChange={async (e) => {
            try {
              attach(await frame(e.target.files[0]));
            } catch (err) {
              warn(err.message);
            }
          }}
        />
      </label>
      {evidence && (
        <>
          <img className="sixPhoto" alt="Part evidence" src={evidence} />
          <a download="FuelSOS-evidence.jpg" href={evidence}>
            Save photo locally
          </a>
        </>
      )}
      {error && <p role="alert">{error}</p>}
      <button
        className="sixMain"
        onClick={() => {
          try {
            set(checkPrice(index, items));
            warn("");
          } catch (e) {
            warn(e.message);
          }
        }}
      >
        Check total
      </button>
      {result && (
        <section>
          <h3>
            ₹{result.sum} · {result.flag}
          </h3>
          <p>
            Example range ₹{result.min}–₹{result.max}
          </p>
          <div className="sixLine">
            <button
              onClick={() => {
                change({ service: bands[index][3], part: 0 });
                go(1);
              }}
            >
              Second opinion
            </button>
            <button disabled={approved} onClick={() => approve(true)}>
              {approved ? "Estimate approved" : "Approve demo estimate"}
            </button>
          </div>
          {approved && (
            <button
              onClick={() =>
                saveText(
                  "Demo-quote",
                  [
                    "Approved simulation only",
                    bands[index][0],
                    "Labour ₹" + items[0],
                    "Parts ₹" + items[1],
                    "Extras ₹" + items[2],
                    "Total ₹" + result.sum,
                  ].join("\n"),
                )
              }
            >
              Save breakdown
            </button>
          )}
        </section>
      )}
    </>
  );
}
