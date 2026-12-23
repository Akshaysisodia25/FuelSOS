import { useState, useRef, useEffect } from "react";

function useConfig() {
  const [config, set] = useState(null);
  useEffect(() => {
    if (window.location.protocol === "file:") {
      set({});
      return;
    }
    fetch("/api/google/config")
      .then((r) => (r.ok ? r.json() : {}))
      .then(set)
      .catch(() => set({}));
  }, []);
  return config;
}
const scripts = new Map();
function load(url) {
  if (!scripts.has(url))
    scripts.set(
      url,
      new Promise((resolve, reject) => {
        const tag = document.createElement("script");
        tag.src = url;
        tag.async = true;
        tag.onload = () => resolve();
        tag.onerror = () => {
          scripts.delete(url);
          reject(Error("Google unavailable"));
        };
        document.head.append(tag);
      }),
    );
  return scripts.get(url);
}
export function GoogleLogin({ request, act, link = false, role, busy }) {
  const config = useConfig(),
    id = config?.clientId;
  const host = useRef(),
    latest = useRef();
  latest.current = { role, act, busy };
  const [attempt, retry] = useState(0),
    [failed, fail] = useState(false);
  useEffect(() => {
    if (!id) return;
    let active = true;
    const target = host.current;
    async function init() {
      await load("https://accounts.google.com/gsi/client");
      if (!active) return;
      const { nonce } = await request("google/nonce");
      if (!active) return;
      const gis = window.google.accounts.id;
      gis.initialize({
        client_id: id,
        nonce,
        auto_select: false,
        callback: async ({ credential }) => {
          if (!active || latest.current.busy) return;
          await latest.current.act("google", {
            credential,
            role: latest.current.role,
            link,
          });
          if (active) retry((n) => n + 1);
        },
      });
      gis.renderButton(target, {
        type: "standard",
        theme: "outline",
        size: "large",
        text: "continue_with",
        shape: "rectangular",
      });
    }
    init().catch(() => active && fail(true));
    return () => {
      active = false;
      target.replaceChildren();
    };
  }, [id, attempt, link]);
  if (!config) return null;
  if (!id)
    return link ? null : (
      <small className="googleNote">
        Google sign-in is unavailable until setup is complete.
      </small>
    );
  return (
    <div className="googleLogin">
      {link && <small>Link Google using this same email</small>}
      <div ref={host} inert={busy} />
      {failed && (
        <button
          type="button"
          onClick={() => {
            fail(false);
            retry((n) => n + 1);
          }}
        >
          Retry Google sign-in
        </button>
      )}
    </div>
  );
}
