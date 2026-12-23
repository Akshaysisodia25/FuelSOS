import { rank } from "./matching.js";
import { places } from "./src/places.js";
import { services } from "./src/catalog.js";
import { randomInt } from "node:crypto";
export function jobs({
  get,
  all,
  run,
  user,
  action,
  data,
  result,
  allow,
  check,
  label,
  now,
}) {
  const { id, role } = user;
  // Only synthetic businesses advance automatically. Refreshes catch up after a closed tab.
  if (role === "customer") {
    for (const job of all(
      "SELECT * FROM jobs WHERE owner=? AND provider<0 AND state IN ('requested','travelling')",
      id,
    )) {
      const info = JSON.parse(job.details);
      if (info.time > now) continue;
      info.origin = -job.provider - 1;
      info.partnerName = "Simulated driver";
      info.departed = info.time;
      const arrived = now >= info.time + 60000;
      if (arrived) info.expires = now + 600000;
      if (arrived || job.state === "requested")
        run(
          "UPDATE jobs SET state=?,details=?,code=? WHERE id=?",
          arrived ? "arrived" : "travelling",
          JSON.stringify(info),
          arrived ? String(randomInt(100000, 1000000)) : null,
          job.id,
        );
    }
  }
  if (["search", "book"].includes(action)) {
    allow("customer");
    const { location, service, vehicle, mode, amount, unit, fuel, time } = data;
    check(
      Number.isInteger(location) &&
        places[location] &&
        Number.isInteger(service) &&
        services[service],
    );
    check(["Urgent", "Standard", "Scheduled"].includes(mode));
    if (service === 8) check(mode === "Scheduled", "Choose scheduled service");
    if (mode === "Scheduled")
      check(
        Number.isSafeInteger(time) && time > now,
        "Choose a future appointment",
      );
    if (service === 0)
      check(
        ["Petrol", "Diesel"].includes(fuel) &&
          ["L", "₹"].includes(unit) &&
          Number.isInteger(amount) &&
          amount > 0 &&
          amount <= (unit === "L" ? 20 : 2000),
      );
    const car = get(
      "SELECT name FROM vehicles WHERE owner=? AND id=?",
      id,
      vehicle,
    );
    check(car, "Add or select your vehicle");
    const trip = {
      location,
      service,
      vehicle: car.name,
      mode,
      time: mode === "Scheduled" ? time : now,
    };
    if (service === 0) Object.assign(trip, { amount, unit, fuel });
    const providers =
      all(`SELECT users.*,COALESCE(avg(json_extract(details,'$.stars')),3) rating,
 (1.0+sum(CASE WHEN state='completed' THEN 1 ELSE 0 END))/(2+count(jobs.id)) reliability
 FROM users LEFT JOIN jobs ON jobs.provider=users.id AND jobs.state IN ('completed','rejected')
 WHERE users.role='provider' GROUP BY users.id`).map((p) => ({
        ...p,
        profile: JSON.parse(p.profile),
      }));
    let match = rank(providers, trip);
    if (!match.offers.length) {
      const samples = ["North Garage", "City Roadside", "Highway Assist"].map(
        (name, index) => ({
          id: -1 - index,
          enabled: true,
          approved: true,
          rating: 4.8 - index * 0.2,
          reliability: 0.95 - index * 0.03,
          profile: {
            service,
            available: true,
            name: "Demo · " + name,
            location: index,
            rate: 18 - index * 3,
          },
        }),
      );
      match = rank(samples, trip);
    }
    if (action === "search") result.match = match;
    else {
      const offer = match.offers.find((o) => o.id === data.provider);
      check(
        offer && offer.total === data.total,
        "Offer changed. Search again.",
        409,
      );
      check(typeof data.key === "string" && /^[a-f0-9-]{36}$/.test(data.key));
      const details = {
        ...trip,
        offer,
        payment: "simulated paid",
        created: now,
      };
      run(
        "INSERT INTO jobs(owner,provider,state,details,request) VALUES(?,?,'requested',?,?) ON CONFLICT(owner,request) DO NOTHING",
        id,
        offer.id,
        JSON.stringify(details),
        data.key,
      );
    }
  } else if (action === "transition") {
    const job = get("SELECT * FROM jobs WHERE id=?", data.id);
    check(job, "Unknown request", 404);
    const details = JSON.parse(job.details);
    const next = data.next;
    const current = job.state;
    const demoCompletion =
      role === "customer" &&
      job.provider < 0 &&
      job.owner === id &&
      next === "completed";
    if (role === "customer" && !demoCompletion) {
      check(job.owner === id, "Access denied", 403);
      check(
        next === "cancelled" &&
          [
            "requested",
            "accepted",
            "assigned",
            "travelling",
            "arrived",
          ].includes(current),
        "Cannot cancel",
        409,
      );
    } else if (role === "provider") {
      check(user.approved && job.provider === id, "Access denied", 403);
      if (next === "assigned") {
        check(
          current === "accepted" && details.time <= now,
          "Assignment unavailable",
          409,
        );
        const partner = get(
          "SELECT profile FROM users WHERE id=? AND role='partner' AND enabled AND approved",
          data.partner,
        );
        const profile = partner && JSON.parse(partner.profile);
        check(
          profile?.available && profile.business === id,
          "Partner unavailable",
          409,
        );
        check(
          !get(
            "SELECT id FROM jobs WHERE partner=? AND state IN ('assigned','travelling','arrived')",
            data.partner,
          ),
          "Partner busy",
          409,
        );
        job.partner = data.partner;
        details.origin = profile.location;
        details.partnerName = profile.name;
      } else
        check(
          current === "requested" && ["accepted", "rejected"].includes(next),
          "Request changed",
          409,
        );
    } else {
      if (!demoCompletion) {
        allow("partner");
        check(user.approved && job.partner === id, "Access denied", 403);
      }
      check(
        { assigned: "travelling", travelling: "arrived", arrived: "completed" }[
          current
        ] === next && typeof next === "string",
        "Invalid transition",
        409,
      );
      if (next === "travelling") details.departed = now;
      if (next === "arrived") {
        job.code = String(randomInt(100000, 1000000));
        details.expires = now + 600000;
      }
      if (next === "completed") {
        check(
          job.attempts < 5 && details.expires > now,
          "Code expired or locked",
          409,
        );
        if (data.code !== job.code) {
          run("UPDATE jobs SET attempts=attempts+1 WHERE id=?", job.id);
          result.notice = "Incorrect code";
        }
      }
    }
    if (!result.notice) {
      if (["cancelled", "rejected"].includes(next))
        details.payment = "simulated refund";
      run(
        "UPDATE jobs SET state=?,partner=?,details=?,code=? WHERE id=?",
        next,
        job.partner,
        JSON.stringify(details),
        next === "arrived" ? job.code : null,
        job.id,
      );
      run(
        "INSERT INTO audit(actor,action,target,created) VALUES(?,?,?,?)",
        id,
        next,
        job.id,
        now,
      );
    }
  } else if (action === "review" || action === "dispute") {
    allow("customer");
    const job = get("SELECT * FROM jobs WHERE id=? AND owner=?", data.id, id);
    check(job);
    const details = JSON.parse(job.details);
    if (action === "review") {
      check(
        job.state === "completed" &&
          !details.stars &&
          Number.isInteger(data.stars) &&
          data.stars >= 1 &&
          data.stars <= 5,
      );
      details.stars = data.stars;
      details.review = label(data.text);
    } else {
      check(!details.dispute);
      details.dispute = label(data.text);
    }
    run(
      "UPDATE jobs SET details=? WHERE id=?",
      JSON.stringify(details),
      job.id,
    );
  }
  const scope = {
    customer: "owner=?",
    provider: "provider=?",
    partner: "partner=?",
    admin: "? > 0",
  }[role];
  result.jobs = user.approved
    ? all("SELECT * FROM jobs WHERE " + scope + " ORDER BY id DESC", id).map(
        (job) => {
          const details = JSON.parse(job.details);
          if (job.state === "travelling") {
            const progress = Math.min(1, (now - details.departed) / 60000);
            details.position = places[details.origin]
              .slice(1)
              .map((v, i) =>
                (v + (places[details.location][i + 1] - v) * progress).toFixed(
                  4,
                ),
              );
            details.minutes = Math.ceil(details.offer.eta * (1 - progress));
          }
          return {
            id: job.id,
            state: job.state,
            ...details,
            code: role === "customer" ? job.code : undefined,
          };
        },
      )
    : [];
}
