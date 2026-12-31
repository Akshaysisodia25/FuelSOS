// Avoid flashing the shared fallback copy before the V6 logo mounts.
export function launchHTML(html, version) {
  if (version !== "v6") return html;
  return html.replace(
    '<div id="root">FuelSOS · Loading simulation… In danger? Call 112.</div>',
    '<div id="root"></div><noscript>Enable JavaScript to use FuelSOS. In danger? Call 112.</noscript>',
  );
}
