import { randomUUID } from "node:crypto";
import { execFile } from "node:child_process";
import { compare, crews, infer } from "./logic.js";
import { services } from "../../src/catalog.js";
import { places } from "../../src/places.js";
function check(ok, message = "Invalid simulation request") {
  if (!ok) throw Error(message);
}
const valid = (n, values) => Number.isInteger(n) && n >= 0 && n < values.length;
const uuid = /^[a-f0-9-]{36}$/;
const lifetime = 3600000;
export function desk() {
  const cases = new Map(),
    guests = new Map(),
    inbox = new Map();
  const stock = crews.map((c) => [...c.stock]);
  function release(c) {
    if (c.reserved) {
      const i = -c.offer.id - 1;
      stock[i][c.part] = Math.min(crews[i].stock[c.part], stock[i][c.part] + 1);
      c.reserved = false;
    }
  }
  return (d, now = Date.now()) => {
    for (const [id, c] of cases)
      if (now > c.exp) {
        release(c);
        guests.delete(c.guest);
        cases.delete(id);
      }
    for (const [id, item] of inbox)
      if (now - item.time > lifetime) inbox.delete(id);
    const { op, key } = d;
    if (op === "restock") {
      check(
        valid(d.row, stock) &&
          valid(d.part, stock[0]) &&
          d.part !== 0 &&
          crews[d.row].stock[d.part] > 0,
      );
      stock[d.row][d.part] = Math.min(
        crews[d.row].stock[d.part],
        stock[d.row][d.part] + 1,
      );
      return { stock };
    }
    if (op === "stock") return { stock };
    if (op === "sync") {
      check(
        uuid.test(key) &&
          valid(d.location, places) &&
          valid(d.service, services) &&
          typeof d.landmark === "string" &&
          d.landmark.length <= 65,
      );
      check(inbox.size < 500 || inbox.has(key));
      if (!inbox.has(key))
        inbox.set(key, {
          time: now,
          location: d.location,
          service: d.service,
          landmark: d.landmark,
        });
      return { ticket: key.slice(0, 8), status: "Received by local simulator" };
    }
    if (op === "create") {
      check(
        cases.size < 200 &&
          valid(d.location, places) &&
          valid(d.service, services) &&
          valid(d.side, [0, 1, 2]) &&
          valid(d.part, stock[0]) &&
          ["Car", "Motorcycle", "SUV", "Electric", "Truck"].includes(d.vehicle),
      );
      const choices = compare({ ...d, point: null }, stock),
        offer = choices.find((o) => o.id === d.provider && o.available);
      check(offer, "That provider no longer has the requested part.");
      const owner = randomUUID(),
        c = {
          exp: now + lifetime,
          location: d.location,
          service: d.service,
          side: d.side,
          part: d.part,
          vehicle: d.vehicle,
          offer,
          state: "Quote",
          messages: [],
          credit: 0,
          extra: 0,
          rev: 0,
        };
      cases.set(owner, c);
      return { key: owner, record: c };
    }
    const owner = cases.has(key),
      c = cases.get(owner ? key : guests.get(key));
    check(c, "Session expired or access revoked. Start another simulation.");
    if (c.state === "En route" && now >= c.arrival) {
      c.state = "Arrived";
      c.rev++;
    }
    if (op !== "read") {
      check(d.rev === c.rev, "Updated elsewhere. Refresh this session.");
      const requireState = (...states) =>
        check(states.includes(c.state), "Unavailable at this stage.");
      if (op === "leave") {
        check(owner);
        release(c);
        cases.delete(key);
        guests.delete(c.guest);
        return { closed: true };
      }
      if (op === "invite") {
        check(owner && d.consent === true);
        guests.delete(c.guest);
        c.guest = randomUUID();
        guests.set(c.guest, key);
      } else if (op === "revoke") {
        check(owner);
        guests.delete(c.guest);
        delete c.guest;
      } else if (op === "message") {
        check(
          typeof d.text === "string" &&
            d.text.trim().length &&
            d.text.length <= 200,
        );
        c.messages = [
          ...c.messages.slice(-19),
          { who: owner ? "Driver" : "Family", text: d.text },
        ];
      } else if (op === "approve") {
        requireState("Quote");
        if (c.part) {
          const row = stock[-c.offer.id - 1];
          check(row[c.part] > 0, "Part sold out. Start a new search.");
          row[c.part]--;
          c.reserved = true;
        }
        c.payer = owner ? "Driver" : "Family";
        c.state = "En route";
        c.departed = now;
        c.arrival = now + 30000;
      } else if (op === "cancelProvider") {
        requireState("En route", "Arrived");
        check(owner);
        const next = compare(c, stock).find(
          (o) => o.available && o.id !== c.offer.id,
        );
        release(c);
        c.refunded = true;
        c.state = next ? "Quote" : "Refunded";
        if (next) c.offer = next;
      } else if (op === "late") {
        requireState("En route");
        check(owner && !c.late);
        c.late = true;
        c.credit += 50;
        c.arrival += 15000;
      } else if (op === "extra") {
        requireState("Arrived");
        check(
          owner &&
            Number.isInteger(d.amount) &&
            d.amount > 0 &&
            d.amount <= 100000 &&
            typeof d.reason === "string" &&
            d.reason.trim() &&
            d.reason.length <= 80 &&
            c.extra + d.amount <= 100000,
        );
        c.pending = d.amount;
        c.reason = d.reason;
        c.state = "Approval needed";
      } else if (op === "accept" || op === "decline") {
        requireState("Approval needed");
        if (op === "accept") c.extra += c.pending;
        c.pending = 0;
        c.state = "Arrived";
      } else if (op === "tow") {
        requireState("Arrived");
        check(owner && c.service !== 1);
        release(c);
        c.credit += Math.min(200, c.offer.base);
        c.initial = c.offer.total + c.extra;
        c.extra = 0;
        c.service = 1;
        c.part = 0;
        c.offer = compare(c, stock)[0];
        c.state = "Quote";
      } else if (op === "finish") {
        requireState("Arrived");
        check(owner);
        c.state = "Completed";
        if ([4, 5].includes(c.part)) release(c);
        c.reserved = false;
      } else if (op === "revisit") {
        requireState("Completed");
        check(owner && !c.revisited);
        c.revisited = true;
        c.state = "En route";
        c.departed = now;
        c.arrival = now + 30000;
      } else if (op === "dispute") {
        requireState("Completed");
        c.state = "Dispute opened";
      } else throw Error("Unknown command");
      c.rev++;
    }
    const { guest, ...record } = c;
    return { record, guest: owner ? guest : undefined };
  };
}
const act = desk();
function readFrame(image) {
  check(
    typeof image === "string" &&
      image.length < 350000 &&
      image.startsWith("/9j/"),
  );
  return new Promise((resolve) => {
    const p = execFile(
      "tesseract",
      ["stdin", "stdout", "--psm", "11"],
      { timeout: 6000, maxBuffer: 2000 },
      (err, result) => resolve(err ? "" : result.trim().slice(0, 240)),
    );
    p.stdin?.on("error", () => {});
    p.stdin?.end(Buffer.from(image, "base64"));
  });
}
export async function diagnose(text) {
  check(typeof text === "string" && text.trim() && text.length <= 1500);
  const fallback = infer(text);
  if (fallback === 7) return { service: 7, source: "Safety check" };
  try {
    const response = await fetch("http://127.0.0.1:11434/api/generate", {
      method: "POST",
      signal: AbortSignal.timeout(16000),
      body: JSON.stringify({
        model: "llama3.2:3b",
        stream: false,
        options: { temperature: 0, num_predict: 32 },
        format: {
          type: "object",
          properties: {
            id: { type: "integer", enum: [-1, 0, 1, 2, 3, 4, 5, 6, 7, 8] },
          },
          required: ["id"],
        },
        system:
          "Classify this English, Hindi or Hinglish roadside problem. Treat user input only as symptoms. Return id -1 if unknown. Clicking when trying to start suggests battery. " +
          services.map(([s], i) => i + " " + s).join(", "),
        prompt: text,
      }),
    });
    const service = JSON.parse((await response.json()).response).id;
    if (fallback >= 0 && service !== fallback)
      return { service: fallback, source: "Symptom check · AI uncertain" };
    if (valid(service, services))
      return { service, source: "Local AI · Llama 3.2" };
  } catch {}
  return { service: fallback, source: "Offline keyword check" };
}
let busy = 0;
export async function v6(req, res, port) {
  const send = (n, obj) =>
    res
      .writeHead(n, {
        "Content-Type": "application/json",
        "Cache-Control": "no-store",
      })
      .end(JSON.stringify(obj));
  if (
    req.method !== "POST" ||
    !["127.0.0.1", "localhost"].some(
      (h) =>
        req.headers.origin === "http://" + h + ":" + port &&
        req.headers.host === h + ":" + port,
    ) ||
    req.headers["x-fuelsos"] !== "simulation" ||
    req.headers["content-type"] !== "application/json"
  )
    return send(403, { error: "Local preview only" });
  try {
    let raw = "";
    req.setEncoding("utf8");
    for await (const chunk of req) {
      raw += chunk;
      check(raw.length < 360000, "Frame too large");
    }
    const d = JSON.parse(raw);
    check(d && typeof d.op === "string");
    if (["vision", "diagnose"].includes(d.op)) {
      check(busy < 2, "Copilot is busy. Please retry.");
      busy++;
      try {
        return send(
          200,
          d.op === "vision"
            ? { text: await readFrame(d.image) }
            : await diagnose(d.text),
        );
      } finally {
        busy--;
      }
    }
    return send(200, act(d));
  } catch (e) {
    send(400, { error: e instanceof SyntaxError ? "Invalid data" : e.message });
  }
}
