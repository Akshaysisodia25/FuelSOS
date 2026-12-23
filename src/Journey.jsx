import { useState, useRef, useEffect } from "react";
export default function Journey({ paused }) {
  const host = useRef();
  const [stage, change] = useState(0);
  const [radius, setRadius] = useState(5);
  const [ready, setReady] = useState(false);
  const [eta, setEta] = useState(8);
  useEffect(() => {
    const sections = document.querySelectorAll(".chapter");
    const observer = new IntersectionObserver(
      (items) =>
        items.forEach((item) => {
          if (item.isIntersecting) change(+item.target.dataset.index);
        }),
      { rootMargin: "-45% 0px -45%" },
    );
    sections.forEach((section) => observer.observe(section));
    return () => observer.disconnect();
  }, []);
  useEffect(() => {
    if (paused || navigator.hardwareConcurrency < 4) return;
    let cleanup,
      disposed = false;
    const observer = new IntersectionObserver(async ([entry]) => {
      if (!entry.isIntersecting) {
        cleanup?.();
        cleanup = null;
        setReady(false);
        return;
      }
      const module = await import("./scene.js").catch(() => null);
      if (!module) return;
      const { render } = module;
      if (disposed || cleanup || !host.current) return;
      try {
        cleanup = render(host.current, stage, radius, setEta);
        setReady(true);
      } catch {
        setReady(false);
      }
    });
    observer.observe(host.current);
    return () => {
      disposed = true;
      observer.disconnect();
      cleanup?.();
      setReady(false);
      setEta(8);
    };
  }, [stage, radius, paused]);
  return (
    <section id="journey">
      <div ref={host} className="world">
        {!ready && (
          <div className="fallback">
            {
              [
                "You · Fuel station · Workshop",
                "Service van → Workshop Road → You",
                "Back on the road",
              ][stage]
            }
          </div>
        )}
      </div>
      <div className="chapter" data-index="0">
        <small>Simulated discovery</small>
        <h2>Find nearby help.</h2>
        <p>
          Expand the search around your vehicle. Compare available providers by
          arrival time, cost and customer ratings.
        </p>
        <div className="options">
          {[2, 5, 10].map((n) => (
            <button
              key={n}
              onClick={() => setRadius(n)}
              aria-pressed={radius === n}
            >
              {n} km
            </button>
          ))}
        </div>
        <p>
          {radius === 2
            ? "Fuel station"
            : radius === 5
              ? "Fuel station · Tyre shop"
              : "Fuel station · Tyre shop · Mechanic"}
        </p>
      </div>
      <div className="chapter" data-index="1">
        <small>Simulated dispatch</small>
        <h2>{eta ? "Help is on the way." : "Help has arrived."}</h2>
        <p>Assistance van · {eta} min away</p>
      </div>
      <div className="chapter" data-index="2">
        <small>Back on the road</small>
        <h2>Whatever the road brings, we've got you.</h2>
      </div>
    </section>
  );
}
