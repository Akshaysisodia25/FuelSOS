import { Pickup } from "./Pickup.jsx";
import { useState, useRef, useEffect } from "react";
import { Scene, ServiceArt } from "./Artwork.jsx";
import { Discovery } from "./Discovery.jsx";
import {
  Fuel,
  MapPin,
  UserRound,
  ChevronDown,
  ArrowRight,
  Search,
  X,
  House,
  ReceiptText,
  LifeBuoy,
  BriefcaseBusiness,
  Check,
  Wrench,
  TriangleAlert,
} from "lucide-react";
import { services } from "./catalog.js";
import { places } from "./places.js";
import { demoOffers } from "../matching.js";
import Account, { request } from "./Account.jsx";
import { Request, Provider } from "./Offline.jsx";
export { Request, Provider };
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
export default function App({ Experience } = {}) {
  const [point, setPoint] = useState(null);
  const [pickup, setPickup] = useState(0);
  const [service, select] = useState(0);
  const [panel, show] = useState(null);
  const [query, search] = useState("");
  const [suggest, suggesting] = useState(false);
  const [user, setUser] = useState(null);
  const [preferred, prefer] = useState(null);
  const [mode, setMode] = useState("Standard");

  const dialog = useRef();
  const input = useRef();
  const matches = results(query);
  const area = (point ?? places[pickup])[0];
  const offers = demoOffers({
    service,
    location: pickup,
    point,
    amount: 1,
    unit: "L",
    fuel: "Petrol",
  }).offers;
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
      {Experience ? (
        <Experience
          {...{
            area,
            names,
            show,
            user,
            select,
            service,
            point,
            pickup,
            offers,
            book,
            results,
          }}
          inspect={(id) => {
            prefer(id);
            show("estimate");
          }}
        />
      ) : (
        <>
          <header id="home">
            <div className="wrap bar">
              <Brand />
              <button className="location" onClick={locate}>
                <MapPin size={18} />
                <span>{area}, Yamunanagar</span>
                <ChevronDown size={15} />
              </button>
              <button className="quickSOS" onClick={emergency}>
                <LifeBuoy /> SOS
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
                    Roadside help<span>,</span>
                    <br />
                    <span>right near you.</span>
                  </h1>
                  <p>Choose a service, compare prices and track help live.</p>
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
                <Scene locate={locate} />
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
                    return (
                      <button
                        aria-label={services[i][0]}
                        key={name}
                        onClick={() => book(i)}
                      >
                        <ServiceArt index={i} />
                        {name}
                      </button>
                    );
                  })}
                </div>
              </section>
              <Discovery
                point={point}
                offers={offers}
                pickup={pickup}
                service={service}
                select={(index) => {
                  select(index);
                  search("");
                }}
                inspect={(id) => {
                  prefer(id);
                  show("estimate");
                }}
                names={names}
              />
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
            <button onClick={emergency} className="quickSOS">
              <LifeBuoy />
              SOS
            </button>
            <button onClick={() => show("orders")}>
              <ReceiptText />
              Bookings
            </button>
            <button onClick={account}>
              <UserRound />
              Account
            </button>
          </nav>
        </>
      )}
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
            <Pickup
              location={pickup}
              point={point}
              onPick={(i, pt) => {
                setPickup(i);
                setPoint(pt);
                dialog.current.close();
              }}
            />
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
              point={point}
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
