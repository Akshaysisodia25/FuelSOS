import { useState, useRef, useEffect } from "react";
import {
  Fuel,
  Truck,
  Disc3,
  BatteryCharging,
  Wrench,
  KeyRound,
  PlugZap,
  TriangleAlert,
  CalendarClock,
  MapPin,
  UserRound,
  ChevronDown,
  ArrowRight,
  Search,
  X,
  House,
  ReceiptText,
  LifeBuoy,
  Clock3,
  ChevronRight,
  BriefcaseBusiness,
  Check,
} from "lucide-react";
import { services } from "./catalog.js";
import { places } from "./places.js";
import { demoOffers } from "../matching.js";
import Account, { request } from "./Account.jsx";
import { Request, Provider } from "./Offline.jsx";
export { Request, Provider };
const icons = [
  Fuel,
  Truck,
  Disc3,
  BatteryCharging,
  Wrench,
  KeyRound,
  PlugZap,
  TriangleAlert,
  CalendarClock,
];
const names = [
  "Fuel delivery",
  "Towing",
  "Flat tyre",
  "Battery",
  "Breakdown",
  "Lockout",
  "EV assistance",
  "Accident recovery",
  "Servicing",
];
const terms = [
  "petrol diesel",
  "tow truck",
  "puncture tire wheel",
  "jump start",
  "mechanic engine repair",
  "key locked",
  "electric charging",
  "crash",
  "scheduled maintenance",
];
function imagePath(name) {
  return globalThis.previewAssets?.[name] || "/" + name + ".webp";
}
const offline =
  typeof location !== "undefined" && location.protocol === "file:";
export function results(query) {
  const exact = names.findIndex(
    (name) => name.toLowerCase() === query.trim().toLowerCase(),
  );
  if (exact >= 0) return [exact];
  const words = query.trim().toLowerCase().split(/\s+/);
  return services
    .map(([title, detail], i) => i)
    .filter((i) =>
      words.every((w) =>
        (services[i].slice(0, 2).join(" ") + " " + terms[i])
          .toLowerCase()
          .includes(w),
      ),
    );
}
function Brand() {
  return (
    <a href="#home" className="brand">
      <Fuel size={29} strokeWidth={2.6} />
      Fuel<span>SOS</span>
    </a>
  );
}
export default function App() {
  const [pickup, setPickup] = useState(0);
  const [service, select] = useState(0);
  const [panel, show] = useState(null);
  const [query, search] = useState("");
  const [suggest, suggesting] = useState(false);
  const [user, setUser] = useState(null);
  const [preferred, prefer] = useState(null);
  const [mode, setMode] = useState("Standard");
  const [sort, sortBy] = useState("Recommended");
  const dialog = useRef();
  const input = useRef();
  const matches = results(query);
  const area = places[pickup][0];
  const offers = demoOffers({
    service,
    location: pickup,
    amount: 1,
    unit: "L",
    fuel: "Petrol",
  }).offers;
  if (sort !== "Recommended")
    offers.sort((a, b) =>
      sort === "Price" ? a.total - b.total : a.eta - b.eta,
    );
  useEffect(() => {
    if (!offline)
      request("state")
        .then((data) => setUser(data.user))
        .catch(() => setUser(null));
  }, []);
  useEffect(() => {
    if (panel !== null) dialog.current.showModal();
  }, [panel]);
  function book(index, provider = null, timing = "Standard") {
    select(index);
    prefer(provider);
    suggesting(false);
    search("");
    setMode(timing);
    show("book");
  }
  function choose(index) {
    select(index);
    search(names[index]);
    suggesting(false);
  }
  const estimate = offers.find((offer) => offer.id === preferred);
  const account = () => show("account");
  const locate = () => show("location");
  const emergency = () => show("emergency");
  return (
    <>
      <header id="home">
        <div className="wrap bar">
          <Brand />
          <button className="location" onClick={locate}>
            <MapPin size={18} />
            <span>{area}, Yamunanagar</span>
            <ChevronDown size={15} />
          </button>
          <nav>
            <button onClick={() => show("provider")}>
              <BriefcaseBusiness />
              Partner with us
            </button>
            <button onClick={() => show("orders")}>
              <ReceiptText />
              My bookings
            </button>
          </nav>
          <button className="signin" onClick={account}>
            <UserRound />
            {user ? "Account" : "Sign in"}
          </button>
        </div>
      </header>
      <main>
        <section className="hero">
          <div className="wrap banner">
            <div className="copy">
              <h1>
                Roadside help, <span>on demand.</span>
              </h1>
              <p>Find fuel, towing and repairs near you.</p>
              <form
                className="finder"
                onSubmit={(e) => {
                  e.preventDefault();
                  if (!query.trim() || !matches.length) {
                    input.current.focus();
                    suggesting(true);
                    return;
                  }
                  book(matches[0]);
                }}
              >
                <button type="button" className="pickup" onClick={locate}>
                  <MapPin />
                  {area}
                  <ChevronDown size={15} />
                </button>
                <div
                  className="search"
                  onBlur={(e) => {
                    if (!e.currentTarget.contains(e.relatedTarget))
                      suggesting(false);
                  }}
                >
                  <Search />
                  <input
                    ref={input}
                    aria-label="Search services"
                    placeholder="Search for a service"
                    value={query}
                    onChange={(e) => {
                      search(e.target.value);
                      suggesting(true);
                    }}
                    onFocus={() => suggesting(true)}
                    onClick={() => suggesting(true)}
                    onKeyDown={(e) => {
                      if (e.key === "Escape") suggesting(false);
                    }}
                  />
                  {query && (
                    <button
                      type="button"
                      aria-label="Clear search"
                      onClick={() => {
                        search("");
                        input.current.focus();
                      }}
                    >
                      <X />
                    </button>
                  )}
                  {suggest && (
                    <div className="choices">
                      {matches.map((i) => (
                        <button
                          type="button"
                          key={i}
                          onMouseDown={(e) => e.preventDefault()}
                          onClick={() => choose(i)}
                        >
                          {services[i][0]}
                        </button>
                      ))}
                      {!matches.length && (
                        <p>No services found. Try “tyre” or “fuel”.</p>
                      )}
                    </div>
                  )}
                </div>
                <button className="primary" type="submit">
                  Get help <ArrowRight />
                </button>
              </form>
              <small className="notice">
                Simulation only · No real dispatch or payments
              </small>
            </div>
            <img
              className="rescue"
              src={imagePath("rescue")}
              alt=""
              fetchPriority="high"
            />
          </div>
        </section>
        <div className="wrap">
          <section id="services">
            <div className="heading">
              <h2>What do you need?</h2>
              <button className="urgent" onClick={emergency}>
                <LifeBuoy />
                Emergency help
              </button>
            </div>
            <div className="categories">
              {names.map((name, i) => {
                const Icon = icons[i];
                return (
                  <button
                    aria-label={services[i][0]}
                    key={name}
                    onClick={() => book(i)}
                  >
                    <span>
                      <Icon />
                    </span>
                    {name}
                  </button>
                );
              })}
            </div>
          </section>
          <section id="nearby">
            <div className="heading">
              <h2>Nearby providers</h2>
              <label className="sort">
                <select
                  aria-label="Sort providers"
                  value={sort}
                  onChange={(e) => sortBy(e.target.value)}
                >
                  <option>Recommended</option>
                  <option>Fastest</option>
                  <option>Price</option>
                </select>
                <ChevronDown />
              </label>
            </div>
            <div className="context">
              <select
                aria-label="Compare service"
                value={service}
                onChange={(e) => {
                  select(+e.target.value);
                  search("");
                }}
              >
                {services.map(([name], i) => (
                  <option value={i} key={name}>
                    {name}
                  </option>
                ))}
              </select>{" "}
              · Simulated providers{service === 0 ? " · 1 L petrol" : ""}
            </div>
            {service === 7 && (
              <p>In danger or injured? Call 112 before arranging recovery.</p>
            )}
            <div className="providers">
              {offers.map((o) => (
                <button
                  key={o.id}
                  onClick={() => {
                    prefer(o.id);
                    show("estimate");
                  }}
                >
                  <img src={imagePath("shop" + -o.id)} alt="" loading="lazy" />
                  <div className="details">
                    <div className="line">
                      <h3>{o.name.replace("Demo · ", "")}</h3>
                      <small>Available</small>
                    </div>
                    <p>
                      <Clock3 />
                      {o.eta} min <span>·</span>
                      {o.km} km away
                    </p>
                    <div className="line price">
                      {names[service]}
                      <strong>
                        ₹{o.total} <ChevronRight />
                      </strong>
                    </div>
                  </div>
                </button>
              ))}
            </div>
          </section>
          <section className="safety">
            <TriangleAlert />
            <div>
              <h2>Emergency roadside assistance</h2>
              <p>
                For injuries or immediate danger, call 112. FuelSOS only
                simulates roadside help.
              </p>
            </div>
            <button onClick={emergency}>
              Emergency options <ArrowRight />
            </button>
          </section>
          <section className="how">
            <h2>How it works</h2>
            <div>
              {[
                [
                  "Set your pickup",
                  "Choose a location and the service you need.",
                ],
                [
                  "Compare providers",
                  "Check arrival times and confirm the full price.",
                ],
                [
                  "Track your booking",
                  "Follow the simulated trip and finish with an OTP.",
                ],
              ].map(([title, text], i) => (
                <div key={title}>
                  <strong>{i + 1}</strong>
                  <div>
                    <h3>{title}</h3>
                    <p>{text}</p>
                  </div>
                </div>
              ))}
            </div>
          </section>
        </div>
      </main>
      <footer>
        <div className="wrap bar">
          <Brand />
          <button onClick={() => show("provider")}>Partner with us</button>
          <button onClick={account}>My account</button>
        </div>
      </footer>
      <nav className="dock">
        <a href="#home">
          <House />
          Home
        </a>
        <a href="#services">
          <Wrench />
          Services
        </a>
        <button onClick={() => show("orders")}>
          <ReceiptText />
          Bookings
        </button>
        <button onClick={account}>
          <UserRound />
          Account
        </button>
      </nav>
      <dialog
        ref={dialog}
        onClose={() => show(null)}
        aria-label="FuelSOS assistance"
      >
        <div className="modalhead">
          <small>FuelSOS · Simulation only</small>
          <button aria-label="Close" onClick={() => dialog.current.close()}>
            <X />
          </button>
        </div>
        {panel === "estimate" && estimate ? (
          <>
            <h2>{estimate.name.replace("Demo · ", "")}</h2>
            <p>
              {area} · {estimate.km} km away · {estimate.eta} min
            </p>
            <h3>{services[service][0]}</h3>
            <p>{services[service][1]}</p>
            {service === 7 && (
              <p>For injuries or immediate danger, call 112 first.</p>
            )}
            <div className="row">
              Service fee<strong>₹{estimate.base}</strong>
            </div>
            <div className="row">
              Travel · {estimate.km} km<strong>₹{estimate.distance}</strong>
            </div>
            {service === 0 && (
              <div className="row">
                Petrol · 1 L<strong>₹{estimate.materials}</strong>
              </div>
            )}
            <div className="row">
              Estimated total<strong>₹{estimate.total}</strong>
            </div>
            <p>
              Sample provider. Confirm availability and the final price before
              booking.
            </p>
            <button
              className="primary"
              onClick={() => book(service, preferred)}
            >
              Continue <ArrowRight />
            </button>
          </>
        ) : panel === "location" ? (
          <>
            <h2>Choose your pickup</h2>
            <p>Yamunanagar, Haryana</p>
            {places.map(([name], i) => (
              <button
                className="place"
                key={name}
                onClick={() => {
                  setPickup(i);
                  dialog.current.close();
                }}
              >
                <MapPin />
                {name}
                {pickup === i && <Check />}
              </button>
            ))}
          </>
        ) : panel === "emergency" ? (
          <>
            <h2>Emergency help</h2>
            <p>
              For a serious accident or immediate danger, call{" "}
              <strong>112</strong> now. FuelSOS cannot contact emergency
              responders.
            </p>
            <button
              className="primary"
              onClick={() => book(service === 8 ? 1 : service, null, "Urgent")}
            >
              Simulate urgent assistance
            </button>
          </>
        ) : (
          panel !== null &&
          (offline ? (
            panel === "book" ? (
              <Request initial={service} pickup={pickup} />
            ) : panel === "provider" ? (
              <Provider />
            ) : (
              <p>Start the local server to use accounts and bookings.</p>
            )
          ) : (
            <Account
              initial={panel}
              pickup={pickup}
              service={service}
              preferred={preferred}
              mode={mode}
              onUser={setUser}
            />
          ))
        )}
      </dialog>
    </>
  );
}
