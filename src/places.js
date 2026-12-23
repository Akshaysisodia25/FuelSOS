export const places = [
  ["Model Town", 30.133, 77.287],
  ["Jagadhri", 30.168, 77.301],
  ["Workshop Road", 30.121, 77.276],
  ["Sector 17", 30.151, 77.295],
  ["Yamunanagar station", 30.121, 77.293],
];

export const pickupPlace = (trip) => trip.point ?? places[trip.location];
const distance = ([, lat, lng], [, y, x]) =>
  Math.hypot((lat - y) * 111.2, (lng - x) * 96.2);
export function validPoint(point) {
  return (
    Array.isArray(point) &&
    point.length === 3 &&
    typeof point[0] === "string" &&
    point[0].trim().length > 0 &&
    point[0].length <= 48 &&
    Number.isFinite(point[1]) &&
    Number.isFinite(point[2]) &&
    distance(point, places[0]) <= 18
  );
}
export function nearest(point) {
  return places.reduce(
    (best, p, i) =>
      distance(point, p) < distance(point, places[best]) ? i : best,
    0,
  );
}
