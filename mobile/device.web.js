export async function position() {
  return new Promise((resolve, reject) =>
    navigator.geolocation.getCurrentPosition(
      (p) => resolve(p.coords),
      () => reject(Error("Choose your area manually.")),
      { timeout: 12000 },
    ),
  );
}
export async function read(key) {
  return sessionStorage.getItem(key);
}
export async function save(key, value) {
  sessionStorage.setItem(key, value);
}
export async function notify() {}
export async function unlock() {}
export async function alerts() {
  throw Error("Local alerts are available in the Android app.");
}
