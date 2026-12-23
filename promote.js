import { DatabaseSync } from "node:sqlite";
const db = new DatabaseSync("fuel.sqlite");
const email = process.argv[2]?.trim().toLowerCase();
if (!email) throw Error("Supply the email of a dedicated new customer account");
db.exec("BEGIN IMMEDIATE");
try {
  const account = db
    .prepare(
      "SELECT id FROM users WHERE email=? AND enabled AND role='customer' AND id NOT IN (SELECT owner FROM jobs) AND id NOT IN (SELECT owner FROM vehicles)",
    )
    .get(email);
  if (!account)
    throw Error(
      "Expected a dedicated customer account without vehicles or orders",
    );
  db.prepare("UPDATE users SET role='admin' WHERE id=?").run(account.id);
  db.prepare("DELETE FROM sessions WHERE owner=?").run(account.id);
  db.prepare(
    "INSERT INTO audit(actor,action,target,created) VALUES(0,'promote',?,?)",
  ).run(account.id, Date.now());
  db.exec("COMMIT");
} finally {
  db.close();
}
