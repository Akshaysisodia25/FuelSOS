import { services } from "./catalog.js";
import { places } from "./places.js";
export function Staff({ state, act }) {
  const { profile, role, approved } = state.user;
  const business = role === "provider";
  return (
    <>
      <h3>{business ? "Business profile" : "Assistance partner"}</h3>
      <small>{approved ? "Verified" : "Pending admin approval"}</small>
      <form
        onSubmit={(e) => {
          e.preventDefault();
          const form = new FormData(e.target);
          act("profile", {
            name: form.get("name"),
            location: +form.get("location"),
            available: form.has("available"),
            service: +form.get("service"),
            rate: +form.get("rate"),
            business: +form.get("business"),
          });
        }}
      >
        <label>
          Display name
          <input
            name="name"
            required
            maxLength={80}
            defaultValue={profile.name}
          />
        </label>
        <label>
          Base
          <select name="location" defaultValue={profile.location}>
            {places.map(([name], i) => (
              <option value={i} key={name}>
                {name}
              </option>
            ))}
          </select>
        </label>
        {business ? (
          <>
            <label>
              Service
              <select name="service" defaultValue={profile.service}>
                {services.map(([name], i) => (
                  <option value={i} key={name}>
                    {name}
                  </option>
                ))}
              </select>
            </label>
            <label>
              Rate per km (₹)
              <input
                name="rate"
                type="number"
                min={1}
                max={100}
                required
                defaultValue={profile.rate || 15}
              />
            </label>
          </>
        ) : (
          <label>
            Verified business
            <select name="business" required defaultValue={profile.business}>
              {state.team.map((item) => (
                <option key={item.id} value={item.id}>
                  {item.profile.name}
                </option>
              ))}
            </select>
          </label>
        )}
        <label className="row">
          Available
          <input
            name="available"
            type="checkbox"
            defaultChecked={profile.available}
          />
        </label>
        <button className="primary">Save profile</button>
      </form>
      {business &&
        state.team.map((item) => (
          <p key={item.id}>
            {item.profile.name} ·{" "}
            {item.profile.available ? "Available" : "Off duty"}
          </p>
        ))}
    </>
  );
}
