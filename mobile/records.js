import { places } from "./shared/src/places.js";
export function nearest({ latitude, longitude, accuracy }) {
  const options = places
    .map(([, lat, lng], i) => ({
      i,
      km: Math.hypot((latitude - lat) * 111.2, (longitude - lng) * 96.2),
    }))
    .sort((a, b) => a.km - b.km);
  if (!Number.isFinite(options[0].km) || options[0].km > 10 || accuracy > 3000)
    throw Error("Outside the demo area or low accuracy. Choose a sample area.");
  return options[0].i;
}
export function history(rows, c, state) {
  const row = {
    id: c.exp,
    at: c.departed,
    state,
    service: c.service,
    location: c.location,
    vehicle: c.vehicle,
    name: c.offer.name,
    total: c.offer.total + c.extra - c.credit,
  };
  return [row, ...rows.filter((item) => item.id !== row.id)].slice(0, 9);
}
