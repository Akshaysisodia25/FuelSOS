// Runs only inside the packaged V6 document. Never send account data or trip keys.
window.deviceAction = (type, payload) => {
  const data = JSON.stringify({ type, payload });
  if (window.ReactNativeWebView) window.ReactNativeWebView.postMessage(data);
  else window.parent.postMessage(data, "*");
};
window.onRide = (op, c) => {
  if (!c?.departed || !["approve", "finish", "leave"].includes(op)) return;
  const {
    exp,
    departed,
    arrival,
    service,
    location,
    vehicle,
    extra,
    credit,
    state,
  } = c;
  window.deviceAction("ride", {
    op,
    exp,
    departed,
    arrival,
    service,
    location,
    vehicle,
    extra,
    credit,
    state,
    offer: { name: c.offer.name, total: c.offer.total },
  });
};
window.deviceGPS = window.ReactNativeWebView
  ? {
      getCurrentPosition(success, failure) {
        const timeout = setTimeout(() => window.resolveGPS?.(null), 20000);
        window.resolveGPS = (coords) => {
          clearTimeout(timeout);
          delete window.resolveGPS;
          if (coords) success({ coords });
          else failure();
        };
        window.deviceAction("gps");
      },
    }
  : navigator.geolocation;
const readyObserver = new MutationObserver(() => {
  if (document.querySelector(".worldbar")) {
    readyObserver.disconnect();
    window.deviceAction("ready");
  }
});
readyObserver.observe(document.body, { childList: true, subtree: true });
window.onAccountRide = (action, id, result) => {
  if (
    result?.user?.role !== "customer" ||
    !["book", "transition"].includes(action)
  )
    return;
  const job =
    action === "book"
      ? result.jobs?.[0]
      : result.jobs?.find((j) => j.id === id);
  if (!job) return;
  const op =
    action === "book"
      ? "approve"
      : job.state === "completed"
        ? "finish"
        : "leave";
  window.onRide(op, {
    ...job,
    exp: job.created,
    departed: job.created,
    arrival: job.time + 60000,
    extra: 0,
    credit: 0,
  });
};
