import { googleConfig, issueNonce, verifyGoogle } from "./google.js";
import { operations } from "./operations.js";
import { DatabaseSync } from "node:sqlite";
import {
  randomBytes,
  createHash,
  scryptSync,
  timingSafeEqual,
} from "node:crypto";
export function requireValid(ok, message = "Invalid input", status = 400) {
  if (!ok) throw Object.assign(Error(message), { status });
}
const digest = (value) => createHash("sha256").update(value).digest("hex");
export function label(value) {
  requireValid(
    typeof value === "string" && value.trim().length > 0 && value.length <= 80,
  );
  return value.trim();
}
export function createAPI(file = "fuel.sqlite") {
  const db = new DatabaseSync(file);
  db.exec(`
 PRAGMA busy_timeout=3000;
 CREATE TABLE IF NOT EXISTS users(id INTEGER PRIMARY KEY,email TEXT UNIQUE,secret TEXT,role TEXT,enabled INTEGER DEFAULT 1,approved INTEGER,profile TEXT DEFAULT '{}');
 CREATE TABLE IF NOT EXISTS google_identities(subject TEXT PRIMARY KEY,owner INTEGER UNIQUE REFERENCES users(id) ON DELETE CASCADE);
 CREATE TABLE IF NOT EXISTS sessions(token TEXT PRIMARY KEY,owner INTEGER,expires INTEGER);
 CREATE TABLE IF NOT EXISTS vehicles(id INTEGER PRIMARY KEY,owner INTEGER,name TEXT);
 CREATE TABLE IF NOT EXISTS jobs(id INTEGER PRIMARY KEY,owner INTEGER,provider INTEGER,partner INTEGER,state TEXT,details TEXT,code TEXT,attempts INTEGER DEFAULT 0,request TEXT, UNIQUE(owner,request));
 CREATE UNIQUE INDEX IF NOT EXISTS active_partner ON jobs(partner) WHERE state IN ('assigned','travelling','arrived');
 CREATE TABLE IF NOT EXISTS audit(id INTEGER PRIMARY KEY,actor INTEGER,action TEXT,target INTEGER,created INTEGER);
 `);
  const get = (sql, ...args) => db.prepare(sql).get(...args);
  const all = (sql, ...args) => db.prepare(sql).all(...args);
  const run = (sql, ...args) => db.prepare(sql).run(...args);
  function signIn(account, token, now) {
    requireValid(account?.enabled, "Account unavailable", 403);
    const session = randomBytes(32).toString("hex");
    run("DELETE FROM sessions WHERE expires<=? OR token=?", now, digest(token));
    run(
      "INSERT INTO sessions VALUES(?,?,?)",
      digest(session),
      account.id,
      now + 86400000,
    );
    return { session };
  }
  function command(action, data, token, identity) {
    const now = Date.now();
    if (action === "google") {
      requireValid(identity, "Invalid Google sign-in", 401);
      const { subject, email } = identity;
      let account = get(
        "SELECT users.* FROM users JOIN google_identities ON users.id=owner WHERE subject=?",
        subject,
      );
      const current = get(
        "SELECT users.* FROM users JOIN sessions ON users.id=owner WHERE token=? AND expires>? AND enabled=1",
        digest(token),
        now,
      );
      if (data.link) {
        requireValid(
          current && current.email === email,
          "Choose the Google account matching your signed-in email",
          403,
        );
        requireValid(
          !account || account.id === current.id,
          "Google account already linked",
          409,
        );
      }
      if (!account) {
        const existing = get("SELECT * FROM users WHERE email=?", email);
        requireValid(
          !existing || (data.link === true && existing.id === current?.id),
          "Sign in with your password first, then link Google from your account.",
          409,
        );
        if (existing) account = existing;
        else {
          const role = data.role ?? "customer";
          requireValid(["customer", "provider", "partner"].includes(role));
          run(
            "INSERT INTO users(email,secret,role,approved) VALUES(?,NULL,?,?)",
            email,
            role,
            Number(role === "customer"),
          );
          account = get("SELECT * FROM users WHERE email=?", email);
        }
        requireValid(
          !get("SELECT owner FROM google_identities WHERE owner=?", account.id),
          "Account already linked",
          409,
        );
        run(
          "INSERT INTO google_identities(subject,owner) VALUES(?,?)",
          subject,
          account.id,
        );
      }
      return signIn(account, token, now);
    }
    if (["register", "login"].includes(action)) {
      const email = label(data.email).toLowerCase();
      requireValid(
        /^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email) &&
          typeof data.password === "string" &&
          data.password.length >= 12 &&
          data.password.length <= 128,
        "Enter an email and a 12–128 character password",
      );
      let account = get("SELECT * FROM users WHERE email=?", email);
      if (action === "register") {
        requireValid(!account, "Email already registered", 409);
        requireValid(["customer", "provider", "partner"].includes(data.role));
        const salt = randomBytes(16).toString("hex");
        const secret =
          salt + ":" + scryptSync(data.password, salt, 64).toString("hex");
        run(
          "INSERT INTO users(email,secret,role,approved) VALUES(?,?,?,?)",
          email,
          secret,
          data.role,
          Number(data.role === "customer"),
        );
        account = get("SELECT * FROM users WHERE email=?", email);
      } else {
        const [salt, hash] = account?.secret?.split(":") || ["unknown", ""];
        const candidate = scryptSync(data.password, salt, 64);
        requireValid(
          account?.enabled &&
            hash.length === 128 &&
            timingSafeEqual(candidate, Buffer.from(hash, "hex")),
          "Invalid credentials",
          401,
        );
      }
      return signIn(account, token, now);
    }
    if (action === "logout") {
      run("DELETE FROM sessions WHERE token=?", digest(token));
      return { session: "" };
    }
    const user = get(
      "SELECT id,email,role,approved,profile FROM users JOIN sessions ON owner=id WHERE token=? AND expires>? AND enabled=1",
      digest(token),
      now,
    );
    requireValid(user, "Sign in to continue", 401);
    user.profile = JSON.parse(user.profile);
    user.googleLinked = Boolean(
      get("SELECT owner FROM google_identities WHERE owner=?", user.id),
    );
    const { id, role } = user;
    const allow = (...roles) =>
      requireValid(roles.includes(role), "Access denied", 403);
    const result = { user };
    if (action === "vehicle") {
      allow("customer");
      run("INSERT INTO vehicles(owner,name) VALUES(?,?)", id, label(data.name));
    } else if (action === "remove") {
      allow("customer");
      run("DELETE FROM vehicles WHERE owner=? AND id=?", id, data.id);
    } else
      operations({
        get,
        all,
        run,
        user,
        action,
        data,
        result,
        allow,
        check: requireValid,
        label,
        now,
      });
    result.vehicles = all("SELECT id,name FROM vehicles WHERE owner=?", id);
    return result;
  }
  function execute(action, data = {}, token = "", identity) {
    db.exec("BEGIN IMMEDIATE");
    try {
      const output = command(action, data, token, identity);
      db.exec("COMMIT");
      return output;
    } catch (error) {
      db.exec("ROLLBACK");
      throw error;
    }
  }
  return { execute, close: () => db.close() };
}
let api;
const attempts = new Map();
const commands = new Set([
  "register", "login", "logout", "google/nonce", "google", "state",
  "vehicle", "remove", "profile", "search", "book", "transition",
  "review", "dispute", "manage", "resolve",
]);
export async function serve(req, res, action, database) {
  const send = (status, value) =>
    res
      .writeHead(status, {
        "Content-Type": "application/json",
        "Cache-Control": "no-store",
      })
      .end(JSON.stringify({ ...value, simulation: true }));
  try {
    requireValid(
      req.method === "POST" &&
        req.headers["content-type"] === "application/json" &&
        req.headers["x-fuelsos"] === "simulation",
      "Invalid request",
      403,
    );
    requireValid(
      req.headers.origin ===
        "http://127.0.0.1:" + (req.socket.localPort ?? 4173) ||
        req.headers.origin ===
          "http://localhost:" + (req.socket.localPort ?? 4173),
      "Invalid origin",
      403,
    );
    requireValid(commands.has(action), "Unknown action", 404);
    if (["login", "register", "google", "google/nonce"].includes(action)) {
      const key = req.socket.remoteAddress;
      const recent = (attempts.get(key) || []).filter(
        (time) => Date.now() - time < 60000,
      );
      requireValid(recent.length < 15, "Try again in one minute", 429);
      attempts.set(key, [...recent, Date.now()]);
    }
    let raw = "";
    req.setEncoding("utf8");
    for await (const part of req) {
      raw += part;
      requireValid(raw.length <= 8192);
    }
    const data = JSON.parse(raw);
    requireValid(data && typeof data === "object" && !Array.isArray(data));
    if (action === "google/nonce") {
      requireValid(
        googleConfig().clientId,
        "Google sign-in is unavailable",
        503,
      );
      return send(200, { nonce: issueNonce(res) });
    }
    let identity;
    if (action === "google") {
      try {
        identity = await verifyGoogle(
          data.credential,
          req.headers.cookie,
          googleConfig().clientId,
        );
      } catch {
        requireValid(
          false,
          "Google sign-in failed or expired. Try again.",
          401,
        );
      }
    }
    const instance = database ?? (api ??= createAPI());
    const token =
      req.headers.cookie?.match(/(?:^|; *)fuel=([a-f0-9]{64})/)?.[1] || "";
    const { session, ...result } = instance.execute(
      action,
      data,
      token,
      identity,
    );
    if (session !== undefined)
      res.setHeader(
        "Set-Cookie",
        "fuel=" +
          session +
          "; Path=/; HttpOnly; SameSite=Strict; Max-Age=" +
          (session ? 86400 : 0),
      );
    send(200, result);
  } catch (e) {
    send(e.status || 400, {
      error: e.status ? e.message : "Unable to process request",
    });
  }
}
