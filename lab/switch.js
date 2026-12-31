const menu = document.createElement("details");
menu.id = "ui-lab";
const options = {
  v1: "V1 · Cinematic",
  v2: "V2 · Marketplace",
  early: "V3 · Illustrated",
  google: "V3 · Google integration",
  v3: "V3 · Stable",
  v6: "V6 · Copilot",
  v5: "V5 · City",
  v4: "V4 · Immersive",
};
const version = new URLSearchParams(location.search).get("ui");
const active = Object.hasOwn(options, version) ? version : "v6";
const label = document.createElement("summary");
label.textContent = "UI  /  " + options[active].split(" · ")[0];
label.title = "Preview another UI version";
menu.append(label);
for (const [key, name] of Object.entries(options)) {
  const a = document.createElement("a");
  a.textContent = name;
  a.href = key === "v6" ? "/" : "/?ui=" + key;
  if (key === active) a.setAttribute("aria-current", "page");
  menu.append(a);
}
document.body.append(menu);
document.addEventListener("pointerdown", (e) => {
  if (!menu.contains(e.target)) menu.open = false;
});
document.addEventListener("keydown", (e) => {
  if (e.key === "Escape") menu.open = false;
});
