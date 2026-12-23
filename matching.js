import { places, pickupPlace } from "./src/places.js";
import { estimate } from "./src/catalog.js";
export function rank(providers, trip, radii = [2, 5, 10, 20]) {
  const [, lat, lon] = pickupPlace(trip);
  const options = [];
  for (const provider of providers) {
    const { profile, approved, enabled, rating, reliability, id } = provider;
    if (
      !approved ||
      !enabled ||
      !profile.available ||
      profile.service !== trip.service
    )
      continue;
    const [, y, x] = places[profile.location];
    const direct = Math.hypot(
      (lat - y) * 111.2,
      (lon - x) * 111.2 * Math.cos((lat * Math.PI) / 180),
    );
    const km = Math.max(0.5, Math.round((provider.roadKm ?? direct) * 10) / 10);
    if (km > radii.at(-1)) continue;
    const eta = Math.ceil(km * 2.5) + 5;
    const { base, materials } = estimate(
      trip.service,
      km,
      trip.amount,
      trip.unit,
      trip.fuel,
    );
    const distance = Math.round(km * profile.rate);
    const total = base + distance + materials;
    const score =
      (0.35 * eta) / 55 +
      (0.25 * total) / (total + 500) +
      (0.15 * rating) / -5 +
      (0.05 * km) / 20 -
      0.2 * reliability;
    options.push({
      id,
      name: profile.name,
      km,
      eta,
      base,
      distance,
      materials,
      total,
      score,
      rating,
      reliability,
    });
  }
  const radius =
    radii.find((r) => options.filter((o) => o.km <= r).length >= 3) ??
    radii.at(-1);
  return {
    radius,
    offers: options
      .filter((o) => o.km <= radius)
      .sort((a, b) => a.score - b.score || a.id - b.id),
  };
}

export function demoOffers(trip) {
  const { service } = trip;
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
  return rank(samples, trip);
}
