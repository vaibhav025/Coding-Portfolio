// The Projects chapter: which step is on, what Byte points at, and the taps.
// One mutable object, read by the page and by the 3D scene, like S in stage.ts.
import gsap from "gsap";
import { projects, tech } from "@/content/site";
import { S, clamp } from "./stage";
import { scroller } from "./jump";
import { useStore } from "./store";

export const N = projects.length;
/** Projects first, then the tech tiles. Only as many are drawn as there are places: see the slots in three/tiles.ts. */
export const TILES = [...projects, ...tech].map(({ id, name, short }) => ({ id, name, short }));

export const W = {
  gap: 1e6, // px until the stage pins, negative once it has
  len: 1, // px the stage stays pinned for
  v: 0, // scroll position in steps, 0..N
  active: 0, dir: 1,
  want: -1, // phones: the step asked for by a swipe, an arrow, a number or a tile
  since: 9, // seconds since the last step change
  seen: false, // the first tap has been played
  // what Byte points at: a tap beats a hovered tile, which beats a hovered rail number, which beats the active tile
  hover: -1, rail: -1, lock: -1, hold: 0, focus: 0,
  mx: -1, my: -1, mouse: false,
  near: 0, // 0..1, the pointer is over the 3D side
  back: 0, // 1 finger drawn back, below 0 pressing in
  pulse: 0, // spark
  blink: false,
  twist: 0.12, // how far the hand is turned round its own finger
  flip: -1, // -1 shows the palm and the folded fingers, 1 the back of the hand
  /** Where each tile is on screen, in px. Written by the 3D scene, read by the page. */
  tiles: TILES.map(() => ({ x: 0, y: 0, r: 0, roll: 0, z: 0, shown: false, hot: 0, pulse: 0 })),
  /** Fingertip and the point it aims for, in px. For the reach test. */
  tip: { x: 0, y: 0 }, goal: { x: 0, y: 0 },
  /** What a tooltip must not cover, in px: Byte's face, and the pointing hand (from `goal` back to the wrist). */
  face: { x: 0, y: 0, r: 0 }, wrist: { x: 0, y: 0, r: 0 },
};

let tl: gsap.core.Timeline | null = null;
/** The finger draws back, taps, and only then `then` runs. A newer strike replaces a running one. */
export function strike(wait = 0, then?: () => void) {
  tl?.kill();
  if (S.reduced) { then?.(); return; }
  tl = gsap.timeline()
    .to(W, { back: 1, duration: 0.08, ease: "power2.out" })
    .to(W, { back: -0.14, duration: 0.07, ease: "power3.in" }, `+=${wait}`)
    .add(() => { W.pulse = 1; W.blink = true; W.tiles[W.focus].pulse = 1; then?.(); })
    .to(W, { back: 0, duration: 0.32, ease: "power2.out" });
}

/** Scroll position at which step i rests, `f` of the way through its share of the scroll. */
const stepY = (i: number, f = 0.5) => window.scrollY + W.gap + ((i + f) / N) * W.len;
const pinned = () => W.gap <= 1 && -W.gap <= W.len + 1;
let hopTo = -1; // while a jump is under way the target step is already the active one

export function goStep(i: number) {
  if (S.mobile) {
    W.want = clamp(i, 0, N - 1);
    const el = document.querySelector<HTMLElement>(".wrail"), top = document.getElementById("projects");
    if (!el || !top || el.getBoundingClientRect().top > S.top) return;
    const y = top.getBoundingClientRect().top + window.scrollY - S.top; // the reader was further down: show the new project from its start
    if (scroller.lenis) scroller.lenis.scrollTo(y, { duration: 0.7 }); else window.scrollTo(0, y);
    return;
  }
  const y = stepY(i);
  // While the stage is pinned nothing on screen depends on the exact scroll position, so the page can move at once.
  if (scroller.lenis && !pinned()) { hopTo = i; scroller.lenis.scrollTo(y, { duration: 0.9 }); }
  else if (scroller.lenis) scroller.lenis.scrollTo(y, { immediate: true, force: true });
  else window.scrollTo(0, y);
}

/** Click or tap on tile k. */
export function press(k: number) {
  W.lock = W.focus = k;
  // let the hand arrive before it taps, if it was still somewhere else
  const far = Math.hypot(W.tip.x - W.tiles[k].x, W.tip.y - W.tiles[k].y) > W.tiles[k].r * 1.6;
  strike(far && !S.reduced ? 0.12 : 0, () => {
    W.lock = -1;
    if (k >= N) return; // tech tiles only bounce
    if (k === W.active) useStore.getState().set({ project: projects[k] });
    else goStep(k);
  });
}

/** Front-most tile under a point, or -1. `slack` widens the target for fingers. */
export function pick(x: number, y: number, slack = 1.06) {
  let best = -1;
  W.tiles.forEach((t, i) => {
    if (!t.shown) return;
    const c = Math.cos(t.roll), s = Math.sin(t.roll), dx = x - t.x, dy = y - t.y, r = t.r * slack;
    if (Math.abs(dx * c - dy * s) > r || Math.abs(dx * s + dy * c) > r) return;
    if (best < 0 || t.z > W.tiles[best].z) best = i;
  });
  return best;
}

/** Reads the scroll position. Returns the step that should be on. */
export function read(pin: HTMLElement) {
  const r = pin.getBoundingClientRect();
  W.gap = r.top - S.top;
  W.len = Math.max(1, r.height - S.stageH);
  W.v = clamp(-W.gap / W.len) * N;
  const i = Math.min(N - 1, Math.floor(W.v));
  if (hopTo >= 0) { if (i === hopTo) hopTo = -1; else return hopTo; }
  return i;
}
export const cancelHop = () => { hopTo = -1; };

/** Who gets the finger. Called once a frame. */
export function aim(dt: number) {
  W.since += dt;
  W.pulse = Math.max(0, W.pulse - dt * 2.6);
  const want = W.lock >= 0 ? W.lock : W.hover >= 0 ? W.hover : W.rail;
  if (want >= 0) { W.focus = want; W.hold = 0.2; }
  else if ((W.hold -= dt) <= 0) W.focus = W.active;
}

/**
 * Soft snap. Only once the reader has stopped scrolling, only when they stopped close to a step's edge, and any
 * new input cancels it: the page eases to the nearest place where the step is safely on.
 */
export function snap(down: boolean) {
  if (!scroller.lenis || S.mobile) return;
  const past = -W.gap - W.len, h = S.h; // px beyond the pinned range
  let y = -1;
  if (W.gap > 1 && W.gap < h * (down ? 0.32 : 0.1)) y = stepY(0, 0.05);
  else if (past > 1 && past < h * (down ? 0.08 : 0.3)) y = stepY(N - 1, 0.94);
  else if (pinned()) {
    const i = Math.min(N - 1, Math.floor(W.v)), f = W.v - i, lo = i ? 0.2 : 0.03, hi = i < N - 1 ? 0.8 : 0.97;
    if (f < lo) y = stepY(i, lo); else if (f > hi) y = stepY(i, hi);
  }
  if (y >= 0 && Math.abs(y - window.scrollY) > 4) scroller.lenis.scrollTo(y, { duration: 0.75, easing: (t) => 1 - Math.pow(1 - t, 3) });
}
