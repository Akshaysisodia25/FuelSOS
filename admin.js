export function manage({
  get,
  all,
  run,
  user,
  action,
  data,
  result,
  check,
  label,
  now,
}) {
  if (action === "manage") {
    const target = get(
      "SELECT id,role,profile FROM users WHERE id=? AND role!='admin'",
      data.id,
    );
    check(target, "Unknown account");
    if (data.operation === "verify") {
      check(
        ["provider", "partner"].includes(target.role) &&
          JSON.parse(target.profile).name,
        "Profile required",
      );
      run("UPDATE users SET approved=1 WHERE id=?", target.id);
    } else {
      check(["disable", "enable"].includes(data.operation));
      run(
        "UPDATE users SET enabled=? WHERE id=?",
        Number(data.operation === "enable"),
        target.id,
      );
      run("DELETE FROM sessions WHERE owner=?", target.id);
    }
    run(
      "INSERT INTO audit(actor,action,target,created) VALUES(?,?,?,?)",
      user.id,
      data.operation,
      target.id,
      now,
    );
  }
  if (action === "resolve") {
    const job = get("SELECT details FROM jobs WHERE id=?", data.id);
    check(job);
    const details = JSON.parse(job.details);
    check(details.dispute && !details.resolution);
    details.resolution = label(data.text);
    run(
      "UPDATE jobs SET details=? WHERE id=?",
      JSON.stringify(details),
      data.id,
    );
    run(
      "INSERT INTO audit(actor,action,target,created) VALUES(?,'resolve',?,?)",
      user.id,
      data.id,
      now,
    );
  }
  result.accounts = all(
    "SELECT id,email,role,enabled,approved,profile FROM users",
  ).map((account) => ({ ...account, profile: JSON.parse(account.profile) }));
  result.audit = all("SELECT * FROM audit ORDER BY id DESC LIMIT 60");
}
