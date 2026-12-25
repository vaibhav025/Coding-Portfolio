import type Lenis from "lenis";
import { S } from "./stage";
export const scroller: { lenis: Lenis | null } = { lenis: null };

function go(y: number, instant: boolean) {
  if (scroller.lenis) scroller.lenis.scrollTo(y, instant ? { immediate: true, force: true } : { duration: 1.4 });
  else window.scrollTo({ top: y, behavior: "auto" });
}
/** Short trips scroll. Long ones fade through black so nobody has to fly through every world. */
export function jumpTo(id: string) {
  const el = document.getElementById(id);
  if (!el) return;
  const y = id === "home" ? 0 : el.getBoundingClientRect().top + window.scrollY - (id === "contact" || S.mobile ? 0 : S.top * 0.5)
    + (id === "websites" && !S.mobile ? S.h * 0.19 : 0); // the first screen has turned to face the reader by then
  const finish = () => {
    history.replaceState(null, "", id === "home" ? location.pathname + location.search : `#${id}`);
    const h = el.querySelector<HTMLElement>("h1,h2") ?? el;
    h.tabIndex = -1;
    h.focus({ preventScroll: true });
  };
  if (Math.abs(y - window.scrollY) < 2.2 * window.innerHeight) {
    go(y, S.reduced);
    finish();
    return;
  }
  const veil = document.getElementById("veil");
  veil?.classList.add("on");
  setTimeout(() => {
    go(y, true);
    S.raw = S.y = y;
    finish();
    setTimeout(() => veil?.classList.remove("on"), 120);
  }, 280);
}
