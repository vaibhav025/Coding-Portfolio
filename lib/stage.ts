// One mutable object drives everything that moves. The render loop writes and
// reads it directly, so scrolling never causes a React render.

export type Mark = { top: number; height: number };
export const S = {
  raw: 0, // scroll position in px, as the page shows it
  y: 0, // damped scroll position, used by the 3D world
  w: 1111, h: 858, // window
  top: 62, bottom: 58, stageH: 738, // stage between the bars
  aspect: 1.505,
  mobile: false, reduced: false, low: false, debug: false,
  marks: {} as Record<string, Mark>,
  // transition progress, 0..1
  ab: 0, bc: 0, cd: 0,
  // presence of each world's extra content, 0..1
  read: 0, content: 0, skills: 0, projects: 0, sites: 0, night: 0,
  skill: 0, // active skill category
  hover: {} as Record<string, number>,
  px: 0, py: 0, // damped pointer, -1..1
  tpx: 0, tpy: 0,
  vel: 0,
  warm: 0, // frames left in which every world is drawn once behind the picture of the hero
  t: 0, dt: 0.016,
  intro: 0, // hero assembly
  shatter: 0, // tile burst
  flash: 0,
  glint: 0,
};

export const clamp = (v: number, a = 0, b = 1) => Math.min(b, Math.max(a, v));
export const mix = (a: number, b: number, t: number) => a + (b - a) * t;
export const range = (v: number, a: number, b: number) => clamp((v - a) / (b - a));
export const smooth = (v: number, a = 0, b = 1) => {
  const t = range(v, a, b);
  return t * t * (3 - 2 * t);
};
/** Frame-rate independent approach to a target. */
export const damp = (a: number, b: number, lambda: number, dt: number) => mix(b, a, Math.exp(-lambda * dt));

const IDS = ["home", "spacer-a", "about", "experience", "spacer-b", "skills", "projects", "websites", "spacer-c", "achievements", "contact"];

export function measure() {
  S.w = window.innerWidth;
  S.h = window.innerHeight;
  S.mobile = S.w < 768 || (S.w < 1024 && S.h > S.w) || S.h <= 500; // same rule as the stacked layout in globals.css
  const stage = document.getElementById("stage"); // the bars change with the screen, and with the phone's own safe areas
  S.top = stage?.offsetTop ?? 62;
  S.stageH = stage?.clientHeight || S.h - 120;
  S.bottom = S.h - S.top - S.stageH;
  S.aspect = S.w / S.stageH;
  for (const id of IDS) {
    const el = document.getElementById(id);
    if (!el) continue;
    const r = el.getBoundingClientRect();
    S.marks[id] = { top: r.top + window.scrollY, height: r.height };
  }
}

/** Scroll windows of the three transitions, in px. */
export function windows() {
  const m = S.marks, h = S.h;
  const b = m["spacer-b"]?.top ?? 1e6, c = m["spacer-c"]?.top ?? 1e6;
  return {
    ab: [0.25 * h, 1.25 * h],
    bc: [b - 0.35 * h, b + 0.85 * h],
    cd: [c - 0.35 * h, c + 0.8 * h],
  } as const;
}

export function update(dt: number) {
  S.dt = Math.min(dt, 0.05);
  if (!S.reduced) S.t += S.dt;
  const prev = S.y;
  S.y = Math.abs(S.raw - S.y) < 0.05 ? S.raw : damp(S.y, S.raw, S.reduced ? 30 : 7, S.dt);
  S.vel = damp(S.vel, (S.y - prev) / S.dt / S.h, 8, S.dt);
  S.px = damp(S.px, S.reduced ? 0 : S.tpx, 4, S.dt);
  S.py = damp(S.py, S.reduced ? 0 : S.tpy, 4, S.dt);
  const w = windows(), m = S.marks, h = S.h, y = S.y;
  S.ab = range(y, w.ab[0], w.ab[1]);
  S.bc = range(y, w.bc[0], w.bc[1]);
  S.cd = range(y, w.cd[0], w.cd[1]);
  const inOut = (id: string) => {
    const k = m[id];
    if (!k) return 0;
    return smooth(y, k.top - 0.8 * h, k.top - 0.25 * h) * (1 - smooth(y, k.top + k.height - 0.75 * h, k.top + k.height - 0.2 * h));
  };
  S.read = m.about ? smooth(y, m.about.top - 0.85 * h, m.about.top - 0.3 * h) : 0;
  S.content = m.skills ? smooth(y, m.skills.top - 0.8 * h, m.skills.top - 0.25 * h) : 0;
  S.skills = inOut("skills");
  S.projects = inOut("projects");
  S.sites = inOut("websites");
  S.night = smooth(S.cd, 0.66, 0.92);
  // One soft peak. Rate-limited so quick back-and-forth scrolling cannot strobe.
  const peak = S.reduced ? 0 : smooth(S.bc, 0.12, 0.42) * (1 - smooth(S.bc, 0.48, 0.66));
  const step = S.dt * 2.2;
  S.flash += clamp(peak - S.flash, -step, step);
}
