import { manage } from "./admin.js";
import { jobs } from "./jobs.js";
import { places } from "./src/places.js";
import { services } from "./src/catalog.js";
export function operations({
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
  const { role, id } = user;
  const staff = ["partner", "provider"].includes(role);
  if (["manage", "resolve"].includes(action)) allow("admin");
  if (role === "admin")
    manage({ get, all, run, user, action, data, result, check, label, now });
  if (action === "profile") {
    allow("provider", "partner");
    const profile = {
      name: label(data.name),
      available: data.available === true,
      location: data.location,
    };
    check(Number.isInteger(profile.location) && places[profile.location]);
    if (role === "provider") {
      check(
        Number.isInteger(data.service) &&
          services[data.service] &&
          Number.isInteger(data.rate) &&
          data.rate >= 1 &&
          data.rate <= 100,
      );
      Object.assign(profile, { service: data.service, rate: data.rate });
    } else {
      check(
        get(
          "SELECT id FROM users WHERE role='provider' AND id=? AND enabled=1",
          data.business,
        ),
      );
      profile.business = data.business;
    }
    if (
      user.profile.name !== profile.name ||
      user.profile.business !== profile.business ||
      user.profile.service !== profile.service
    )
      user.approved = 0;
    user.profile = profile;
    run(
      "UPDATE users SET profile=?,approved=? WHERE id=?",
      JSON.stringify(profile),
      user.approved,
      id,
    );
  }
  jobs({ get, all, run, user, action, data, result, allow, check, label, now });
  if (staff) {
    const accounts = all(
      "SELECT id,role,profile,approved FROM users WHERE enabled=1 AND role IN ('provider','partner')",
    ).map((item) => ({ ...item, profile: JSON.parse(item.profile) }));
    result.team = accounts.filter(
      (item) =>
        item.approved &&
        item.profile.name &&
        (role === "partner"
          ? item.role === "provider"
          : item.profile.business === id),
    );
  }
}
