// The native JS runtime survives activity resumes and screen remounts.
// Only the Expo browser preview uses tab storage across page reloads.
const key = "fuelsos.expo.intro";
let shown = false;

export function shouldShowIntro(web) {
  if (shown) return false;
  if (web) {
    try {
      return !window.sessionStorage.getItem(key);
    } catch {
      return true;
    }
  }
  return true;
}

export function markIntroShown(web) {
  shown = true;
  if (web) {
    try {
      window.sessionStorage.setItem(key, "1");
    } catch {
      // The in-memory flag still prevents replays while this tab stays open.
    }
  }
}
