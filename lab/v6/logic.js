import { services } from "../../src/catalog.js";
import { places } from "../../src/places.js";
import { demoOffers } from "../../matching.js";

export const needs = [
  "Fuel kit",
  "Flatbed",
  "Puncture kit",
  "Jump pack",
  "Scanner",
  "Lock tools",
  "EV recovery",
  "Recovery winch",
  "Service kit",
];
export const parts = [
  "None",
  "Bike tube",
  "Car battery 45 Ah",
  "SUV battery 65 Ah",
  "OBD reader",
  "EV flatbed",
];
export const fit = ["Any", "Motorcycle", "Car", "SUV", "Car / SUV", "Electric"];
export const scenarios = ["Local road", "Northbound", "Southbound"];
export const crews = [
  {
    fix: 92,
    onTime: 93,
    fair: 97,
    repeats: 4,
    jobs: 486,
    side: 1,
    access: 3.6,
    toll: 0,
    stock: [0, 2, 1, 0, 1, 0],
  },
  {
    fix: 97,
    onTime: 89,
    fair: 95,
    repeats: 2,
    jobs: 331,
    side: 2,
    access: 2.1,
    toll: 35,
    stock: [0, 1, 0, 1, 1, 1],
  },
  {
    fix: 89,
    onTime: 98,
    fair: 91,
    repeats: 5,
    jobs: 510,
    side: 1,
    access: 1.1,
    toll: 0,
    stock: [0, 0, 2, 2, 1, 1],
  },
];
export function trust(c) {
  return Math.round(
    0.4 * c.fix + 0.25 * c.onTime + 0.2 * c.fair + 0.15 * (100 - c.repeats),
  );
}
export function compare(
  { location = 0, service = 2, side = 0, part = 0, point, vehicle = "Car" },
  inventory = crews.map((c) => c.stock),
) {
  const trip = {
    location,
    service,
    point,
    amount: 1,
    unit: "L",
    fuel: "Petrol",
  };
  return demoOffers(trip)
    .offers.map((o) => {
      const i = -o.id - 1,
        c = crews[i],
        detour = side && side !== c.side ? 2 * c.access : 0;
      const km = +(o.km + detour).toFixed(1);
      const toll = detour ? c.toll : 0;
      const eta = Math.ceil(2.5 * km) + 5 + (toll ? 3 : 0);
      const total = o.total + Math.round(detour * (18 - i * 3)) + toll;
      const available =
        !part ||
        ([0, 2, 3, 3, 4, 6][part] === service &&
          inventory[i][part] > 0 &&
          fit[part].includes(vehicle));
      return {
        ...o,
        ...c,
        km,
        eta,
        toll,
        detour,
        total,
        available,
        stock: inventory[i][part],
        trust: trust(c),
        score: eta + total * 0.012 - trust(c) * 0.38,
      };
    })
    .sort(
      (a, b) => Number(b.available) - Number(a.available) || a.score - b.score,
    );
}
export const bands = [
  ["Puncture repair", 100, 250, 2],
  ["Jump-start", 250, 500, 3],
  ["Battery replacement", 4500, 6500, 3],
  ["Inspection", 250, 600, 4],
  ["Local tow", 550, 1400, 1],
  ["Lockout", 350, 800, 5],
  ["EV recovery", 450, 1500, 6],
  ["Service", 500, 2000, 8],
];
export function checkPrice(index, items) {
  const [, min, max] = bands[index];
  const sum = items.reduce((s, x) => s + Number(x), 0);
  if (
    items.some((x) => !Number.isInteger(+x) || +x < 0 || +x > 100000) ||
    sum <= 0
  )
    throw Error(
      "Enter whole rupees between 0 and 100,000 and a positive total.",
    );
  return {
    sum,
    min,
    max,
    flag:
      sum > max ? "Above range" : sum < min ? "Below range" : "Within range",
  };
}
export const symptoms = [
  /petrol|diesel|fuel|पेट्रोल|ईंधन/i,
  /tow|stuck|टोइंग/i,
  /punct|panch|punch|tyre|tire|पंक्चर|टायर/i,
  /battery|click|tik.?tik|start nahi|won.t start|बैटरी|स्टार्ट/i,
  /engine|noise|leak|धुआ|इंजन/i,
  /lock|keys?|चाबी/i,
  /charg|electric|\bev\b|चार्ज/i,
  /accident|crash|injur|hurt|fire|collision|दुर्घटना|चोट|आग/i,
  /mainten|servic|सर्विस/i,
];
export function infer(text) {
  if (/धुआँ.*आग|injured|bleeding|हादसा/i.test(text)) return 7;
  if (symptoms[7].test(text)) return 7;
  return [5, 2, 6, 0, 3, 1, 8, 4].find((i) => symptoms[i].test(text)) ?? -1;
}
export const findings = [
  "Possible fuel shortage. Fuel delivery is simulated only.",
  "Vehicle may need transport. Confirm the vehicle type and access.",
  "Possible puncture or leaking valve. Ask for tyre inspection.",
  "Battery or starter fault possible. Ask for a battery test.",
  "A mechanic should inspect the vehicle. The cause is uncertain.",
  "Possible lockout. Have proof of ownership available.",
  "Ask a qualified EV technician to assess charging or recovery.",
  "If anyone is injured or in danger, contact 112 in India first. FuelSOS cannot send emergency responders.",
  "Consider scheduling an inspection.",
];
export const routes = [
  ["Jagadhri", ["Model Town", "Sector 17", "Jagadhri"], [0, 4, 8], [4, 3, 5]],
  [
    "Chandigarh",
    ["Yamunanagar", "Saha", "Ambala", "Dera Bassi", "Chandigarh"],
    [0, 42, 63, 91, 110],
    [4, 1, 6, 2, 8],
  ],
  [
    "Manali",
    [
      "Yamunanagar",
      "Ambala",
      "Chandigarh",
      "Bilaspur",
      "Mandi",
      "Kullu",
      "Manali",
    ],
    [0, 63, 110, 227, 302, 373, 415],
    [4, 5, 8, 1, 3, 2, 1],
  ],
  [
    "Delhi",
    ["Yamunanagar", "Karnal", "Panipat", "Sonipat", "Delhi"],
    [0, 76, 111, 163, 207],
    [4, 2, 3, 1, 9],
  ],
];
export function itinerary(n, range) {
  const [title, stops, km, count] = routes[n];
  const segments = stops.map((name, i) => ({
    name,
    km: km[i],
    support: count[i],
    gap: count[i] < 2,
    refuel: i > 0 && km[i] > range && km[i - 1] <= range,
  }));
  return {
    title,
    segments,
    total: km.at(-1),
    gaps: segments.filter((x) => x.gap).length,
  };
}
export function forecast(records) {
  const readings = records
    .filter((r) => r.type === "Battery" && +r.volts > 0)
    .sort((a, b) => a.date.localeCompare(b.date));
  if (readings.length < 2) return "";
  const first = readings.at(-2),
    last = readings.at(-1),
    days = (Date.parse(last.date) - Date.parse(first.date)) / 86400000;
  if (days < 1 || days > 180) return "";
  const delta = ((+last.volts - first.volts) * Math.min(14, days)) / days;
  return (
    "If the last trend continues, the next " +
    Math.min(days, 14) +
    " days project to " +
    (+last.volts + delta).toFixed(2) +
    " V. Compare readings taken under the same conditions. This is not a battery test."
  );
}
export function health(log, now = new Date()) {
  const list = [];
  for (const name of ["Service", "Tyres", "Battery", "Insurance", "PUC"]) {
    const past = log
      .filter((v) => v.type === name)
      .sort((a, b) => b.date.localeCompare(a.date));
    const entry = past[0];
    if (!entry) continue;
    if (entry.due) {
      const days = Math.ceil(
        (Date.parse(entry.due + "T23:59:59+05:30") - now.getTime()) / 86400000,
      );
      list.push(
        name + (days <= 0 ? " due or overdue" : " due in " + days + " days"),
      );
    }
    if (
      name === "Battery" &&
      past.length > 1 &&
      entry.volts &&
      past[1].volts &&
      +entry.volts < +past[1].volts - 0.19
    )
      list.push("Battery reading trending down. Confirm with a technician.");
    if (entry.code)
      list.push("Logged fault " + entry.code + " · request an inspection");
    if (
      past.length > 1 &&
      Date.parse(entry.date) - Date.parse(past[1].date) < 30 * 86400000
    )
      list.push(name + " recorded twice within 30 days. Check for recurrence.");
  }
  return list;
}
export function draft(location, service, landmark) {
  return (
    "SIMULATION ONLY · " +
    services[service][0] +
    " · " +
    places[location][0] +
    " " +
    places[location].slice(1).join(",") +
    " " +
    landmark
  );
}
