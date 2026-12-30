// Android WebMessageListener supplies an origin. Older WebViews supply the page URL.
export const appOrigin = "https://fuelsos-v6-demo.vercel.app";
export function acceptsShell(url) {
  return url === appOrigin || url === appOrigin + "/" || url === "about:blank";
}
