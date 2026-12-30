import { useEffect, useRef, useState } from "react";
import { LazyMotion, domAnimation, m } from "framer-motion";
import art from "./brand.json";
import "./intro.css";

const sessionKey = "fuelsos.v6.intro";
const ease = [0.22, 1, 0.36, 1];
let seen = false;
function shouldOpen() {
  if (seen || matchMedia("(prefers-reduced-motion: reduce)").matches) return false;
  try { return !sessionStorage.getItem(sessionKey); }
  catch { return true; }
}

export function Brand({ animated = false }) {
  const Group = animated ? m.g : "g";
  function reveal(delay, x, scale = 1) {
    return animated ? {
      initial: { opacity: 0, x, scale },
      animate: { opacity: 1, x: 0, scale: 1 },
      transition: { duration: 0.48, ease, delay },
    } : {};
  }
  return (
    <svg viewBox="0 0 600 150" className="fuelSignature" aria-hidden="true" fill="#ff630b">
      <Group {...(animated ? {
        initial: { x: 225, scale: 0.78, opacity: 0 },
        animate: { x: 0, scale: 1, opacity: 1 },
        transition: { duration: 0.38, ease, x: { delay: 0.34, duration: 0.6, ease } },
      } : {})}>
        <g transform="translate(-11 164) scale(.1 -.1)">
          <path d={art.shell} fill="#ff630b"/>
          <Group {...reveal(0.12, 0, 0.46)}><path d={art.bolt} fill="white"/></Group>
        </g>
      </Group>
      <Group {...reveal(0.52, 26)}>
        <path transform="translate(169 139) scale(.1 -.1)" fill="currentColor" d={art.fuel}/>
      </Group>
      <Group {...reveal(0.64, 26)}>
        <path transform="translate(382 139) scale(.1 -.1)" fill="#ff630b" d={art.sos}/>
      </Group>
    </svg>
  );
}

export function Intro({ show }) {
  const [visible, setVisible] = useState(shouldOpen);
  const modal = useRef(null);
  useEffect(() => {
    seen = true;
    try { sessionStorage.setItem(sessionKey, "1"); } catch {}
    if (!visible) return;
    const el = modal.current;
    el.showModal();
    const done = () => setVisible(false);
    const motion = matchMedia("(prefers-reduced-motion: reduce)");
    motion.addEventListener("change", done);
    const timeout = setTimeout(done, 2200);
    return () => {
      motion.removeEventListener("change", done);
      clearTimeout(timeout);
      el.close();
    };
  }, [visible]);
  if (!visible) return null;
  const close = () => setVisible(false);
  return (
    <LazyMotion features={domAnimation}>
      <m.dialog ref={modal} className="fuelOpening" aria-label="FuelSOS introduction"
        onCancel={close} initial={{opacity:1}} animate={{opacity:0}}
        transition={{delay:1.4, duration:0.35, ease:"easeInOut"}} onAnimationComplete={close}>
        <Brand animated />
        <div>
          <button type="button" onClick={() => {close(); show("emergency");}}>Emergency help</button>
          <button type="button" onClick={close}>Skip intro ›</button>
        </div>
      </m.dialog>
    </LazyMotion>
  );
}
