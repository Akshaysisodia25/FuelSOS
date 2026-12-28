export async function api(op, values = {}) {
  const r = await fetch("/api/v6", {
    method: "POST",
    headers: { "Content-Type": "application/json", "X-FuelSOS": "simulation" },
    body: JSON.stringify({ ...values, op }),
  });
  const data = await r.json();
  if (!r.ok) throw Error(data.error || "Simulator unavailable");
  return data;
}
export function saveText(name, text) {
  const a = document.createElement("a");
  a.href = URL.createObjectURL(
    new Blob([text], { type: "text/plain;charset=utf-8" }),
  );
  a.download = name + ".txt";
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 5000);
}
export function read(key, fallback) {
  try {
    return JSON.parse(localStorage.getItem("v6." + key)) ?? fallback;
  } catch {
    return fallback;
  }
}
export function save(key, data) {
  try {
    localStorage.setItem("v6." + key, JSON.stringify(data));
    return true;
  } catch {
    return false;
  }
}
export function speak(text, lang = "en-IN") {
  if (!window.speechSynthesis) return;
  speechSynthesis.cancel();
  const line = new SpeechSynthesisUtterance(text);
  line.lang = lang;
  speechSynthesis.speak(line);
}
export async function sync() {
  const queue = read("outbox", []);
  for (const item of queue) {
    try {
      const reply = await api("sync", item);
      save("ticket", reply.ticket);
      save(
        "outbox",
        read("outbox", []).filter((q) => q.key !== item.key),
      );
    } catch {
      break;
    }
  }
  window.dispatchEvent(new Event("v6sync"));
}
if ("serviceWorker" in navigator)
  navigator.serviceWorker.register("/v6-worker.js").catch(() => {});
window.addEventListener("online", sync);
if (navigator.onLine) sync();
export async function frame(file, ratio = 0) {
  if (!file || file.size > 18000000) throw Error("Choose a file under 18 MB.");
  const video = file.type.startsWith("video"),
    el = document.createElement(video ? "video" : "img"),
    url = URL.createObjectURL(file);
  try {
    await new Promise((resolve, reject) => {
      el.onerror = () => reject(Error("Unable to read this format."));
      if (video) {
        el.muted = true;
        el.preload = "auto";
        el.onloadeddata = resolve;
      } else el.onload = resolve;
      el.src = url;
    });
    if (video && ratio && Number.isFinite(el.duration) && el.duration > 0.2) {
      await new Promise((resolve, reject) => {
        const t = setTimeout(
          () => reject(Error("Cannot seek through video. Try a still photo.")),
          5000,
        );
        el.onseeked = () => {
          clearTimeout(t);
          resolve();
        };
        el.currentTime = el.duration * ratio;
      });
    }
    const canvas = document.createElement("canvas"),
      w = el.videoWidth || el.naturalWidth,
      h = el.videoHeight || el.naturalHeight;
    const k = Math.min(1, 640 / Math.max(w, h));
    canvas.width = w * k;
    canvas.height = h * k;
    canvas.getContext("2d").drawImage(el, 0, 0, canvas.width, canvas.height);
    return canvas.toDataURL("image/jpeg", 0.72);
  } finally {
    URL.revokeObjectURL(url);
  }
}
export async function sound(file) {
  if (file.size > 12000000) throw Error("Audio limit is 12 MB.");
  const ac = new AudioContext();
  try {
    const decoded = await ac.decodeAudioData(await file.arrayBuffer());
    const samples = decoded.getChannelData(0),
      stride = Math.round(decoded.sampleRate * 0.05);
    const blocks = [];
    for (
      let i = 0;
      i < Math.min(samples.length, decoded.sampleRate * 20);
      i += stride
    ) {
      let power = 0;
      for (let j = i; j < Math.min(i + stride, samples.length); j++)
        power += samples[j] ** 2;
      blocks.push(Math.sqrt(power / stride));
    }
    const mean = blocks.reduce((s, v) => s + v, 0) / blocks.length;
    const peaks = blocks.filter(
      (x, i) =>
        x > mean * 2 && x > 0.025 && x > blocks[i - 1] && x > blocks[i + 1],
    ).length;
    return mean < 0.001
      ? "Quiet recording. Describe the issue."
      : peaks > 2
        ? peaks + " distinct sound peaks. Is there repeated clicking?"
        : "Steady sound. Describe when it occurs.";
  } finally {
    await ac.close();
  }
}
