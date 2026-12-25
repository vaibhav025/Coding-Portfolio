import * as THREE from "three";
import { clamp } from "@/lib/stage";
import type { Project } from "@/content/site";

// Everything printed on the tiles: line glyphs, and a small live interface for each project.
type G = CanvasRenderingContext2D;
const MINT = "#D1F2EB", EM = "#50C878", DEEP = "#0B6E4F", INK = "#f0fff9";
const canvas = (n: number) => { const c = document.createElement("canvas"); c.width = c.height = n; return c; };
const dot = (g: G, x: number, y: number, r: number) => { g.beginPath(); g.arc(x, y, r, 0, 7); g.fill(); };
const ring = (g: G, x: number, y: number, r: number) => { g.beginPath(); g.arc(x, y, r, 0, 7); g.stroke(); };
const path = (g: G, d: string) => g.stroke(new Path2D(d));
const ease = (t: number) => 1 - Math.pow(1 - clamp(t), 3);

/** Original line drawings on a 100x100 grid. */
const GLYPHS: Record<string, (g: G) => void> = {
  // steps up to a flag
  sixtyfy(g) { path(g, "M12 86H32V69H52V52H72V86M72 52V14"); g.fill(new Path2D("M72 14L94 24L72 34Z")); },
  // one commit fans out
  rosetta(g) { path(g, "M26 50C48 50 44 22 68 22M26 50H68M26 50C48 50 44 78 68 78"); dot(g, 22, 50, 11); for (const y of [22, 50, 78]) ring(g, 77, y, 8); },
  // a parcel changing hands
  jugaadhub(g) { path(g, "M22 21H76M65 10L77 21L65 32M78 79H24M35 68L23 79L35 90"); g.beginPath(); g.roundRect(34, 37, 32, 27, 5); g.stroke(); path(g, "M50 38V47"); },
  // a pin on a map grid
  shelfsense(g) {
    g.save(); g.globalAlpha = 0.6; g.lineWidth = 4.5; g.beginPath(); g.roundRect(14, 14, 72, 72, 9); g.stroke(); path(g, "M38 14V86M62 14V86M14 38H86M14 62H86"); g.restore();
    const pin = new Path2D("M50 82C36 64 29 55 29 43A21 21 0 1 1 71 43C71 55 64 64 50 82Z");
    g.save(); g.globalCompositeOperation = "destination-out"; g.lineWidth = 13; g.stroke(pin); g.restore();
    g.fill(pin); g.save(); g.globalCompositeOperation = "destination-out"; dot(g, 50, 43, 7.5); g.restore();
  },
  code(g) { path(g, "M33 28L12 50L33 72M67 28L88 50L67 72M57 20L43 80"); },
  data(g) { g.beginPath(); g.ellipse(50, 24, 31, 11.5, 0, 0, 7); g.stroke(); path(g, "M19 24V76A31 11.5 0 0 0 81 76V24M19 50A31 11.5 0 0 0 81 50"); },
  spark(g) { g.fill(new Path2D("M44 16Q48 52 82 56Q48 60 44 96Q40 60 6 56Q40 52 44 16Z")); g.fill(new Path2D("M80 6Q82 22 97 24Q82 26 80 42Q78 26 63 24Q78 22 80 6Z")); },
  nodes(g) { path(g, "M50 32V48M43 60L29 71M57 60L71 71"); dot(g, 50, 55, 9); ring(g, 50, 21, 9); ring(g, 21, 77, 9); ring(g, 79, 77, 9); },
  grid(g) { g.beginPath(); g.roundRect(13, 15, 74, 70, 9); g.stroke(); path(g, "M13 36H87M43 36V85M43 60H87"); },
};
const cache: Record<string, HTMLCanvasElement> = {};
function glyph(id: string) {
  if (cache[id]) return cache[id];
  const c = cache[id] = canvas(256), g = c.getContext("2d")!;
  g.translate(28, 28); g.scale(2, 2);
  g.strokeStyle = g.fillStyle = "#fff"; g.lineWidth = 7; g.lineCap = g.lineJoin = "round";
  (GLYPHS[id] ?? GLYPHS.code)(g); // a new project works before it has a drawing of its own
  return c;
}
export function glyphTexture(id: string) {
  const t = new THREE.CanvasTexture(glyph(id));
  t.anisotropy = 8;
  return t;
}

const SIZE = 512;
/** Part of a tile covered by the interface, and where its header icon sits: x, y and size in tile widths from the centre. */
export const UI = 0.804, ICON = [(70 / SIZE - 0.5) * UI, (0.5 - 68 / SIZE) * UI, (68 / SIZE) * UI];
/** One project's interface. Redrawn at 30 frames a second, and only while its tile is the active one. */
export class Face {
  readonly tex: THREE.CanvasTexture;
  private g: G; private last = -1; private bg: CanvasGradient; private full = false;
  constructor(private p: Project, private i: number) {
    const c = canvas(SIZE);
    this.g = c.getContext("2d", { willReadFrequently: true })!; // kept in main memory: copying it out of the graphics card 30 times a second stalls the card
    this.bg = this.g.createLinearGradient(0, 0, 160, SIZE);
    this.bg.addColorStop(0, "#0c2a1f"); this.bg.addColorStop(0.45, "#061a13"); this.bg.addColorStop(1, "#04120d");
    this.tex = new THREE.CanvasTexture(c);
    this.tex.colorSpace = THREE.SRGBColorSpace; this.tex.generateMipmaps = false; this.tex.minFilter = THREE.LinearFilter;
    this.draw(9, 0, true);
  }
  /** `age` is seconds since this step began; the panel fills and the figures roll in from it. */
  draw(age: number, t: number, force = false) {
    if (!force && Math.abs(t - this.last) < 1 / 31 && !(age > 0.6 && age < 1.3)) return; // the rolling figures get every frame
    this.last = t;
    const { g, p } = this, box = (x: number, y: number, w: number, h: number, r: number) => { g.beginPath(); g.roundRect(x, y, w, h, r); };
    // once everything has rolled in, only the diagram still moves, so only its box is painted again
    const part = this.full && !force && age > 1.6;
    this.full = !force && age > 1.6;
    g.fillStyle = this.bg; if (part) g.fillRect(24, 128, 464, 230); else g.fillRect(0, 0, SIZE, SIZE);
    const panel = (x: number, y: number, w: number, h: number, r = 24) => {
      box(x, y, w, h, r); g.fillStyle = "rgba(209,242,235,.055)"; g.fill(); g.strokeStyle = "rgba(209,242,235,.13)"; g.lineWidth = 1.6; g.stroke();
    };
    g.textBaseline = "alphabetic"; g.textAlign = "left";
    if (!part) { // header
      panel(26, 24, 88, 88, 24); // the tile's own glyph shrinks into this box, see ICON
      g.fillStyle = INK; g.font = '600 43px "Inter Tight"'; g.fillText(p.name, 134, 65);
      g.fillStyle = "rgba(190,226,214,.82)"; g.font = "500 20.5px Inter"; g.fillText(`${String(this.i + 1).padStart(2, "0")}  ${p.short}`, 135, 97, 356);
    }
    // the live diagram
    panel(26, 130, 460, 226);
    g.save(); box(26, 130, 460, 226, 24); g.clip();
    (({ sixtyfy: this.road, rosetta: this.commits, jugaadhub: this.loop, shelfsense: this.heat } as Record<string, (g: G, age: number, t: number) => void>)[p.id] ?? this.list).call(this, g, age, t);
    g.restore();
    // two true figures
    if (!part) p.stats.forEach((s, k) => {
      const x = 26 + k * 236;
      panel(x, 374, 224, 114);
      g.fillStyle = "rgba(190,226,214,.78)"; g.font = "500 20.5px Inter"; g.fillText(s.label, x + 20, 407);
      g.fillStyle = INK; g.font = '600 50px "Inter Tight"';
      const w = this.roll(String(s.value), x + 20, 466, clamp((age - 0.6 - k * 0.08) / 0.6));
      if (s.unit) { g.fillStyle = "rgba(209,242,235,.72)"; g.font = "500 25px Inter"; g.fillText(s.unit, x + 26 + w, 465); }
    });
    this.tex.needsUpdate = true;
  }
  /** Figures roll up into place like an odometer. */
  private roll(n: string, x: number, y: number, k: number) {
    const { g } = this, h = 54; let w = 0;
    g.save(); g.beginPath(); g.rect(x - 4, y - 44, 200, 56); g.clip();
    [...n].forEach((c, i) => {
      const v = +c - (1 - ease(k)) * (6 + i * 3), a = Math.floor(v), f = v - a, d = (q: number) => String(((q % 10) + 10) % 10);
      g.fillText(d(a), x + w, y - f * h); if (f > 0.001) g.fillText(d(a + 1), x + w, y + (1 - f) * h);
      w += g.measureText(c).width;
    });
    g.restore();
    return w;
  }
  /** Any project without a diagram of its own: its four points, ticked one by one. */
  private list(g: G, age: number) {
    this.p.checks.forEach((c, i) => {
      const y = 172 + i * 48, k = ease((age - 0.45 - i * 0.12) / 0.45);
      g.globalAlpha = k; g.strokeStyle = EM; g.lineWidth = 2.6; ring(g, 64, y, 13); path(g, `M58 ${y}L62.5 ${y + 4.5}L70.5 ${y - 5}`);
      g.fillStyle = "rgba(232,255,246,.92)"; g.font = "500 21px Inter"; g.fillText(c, 92, y + 7, 376); g.globalAlpha = 1;
    });
  }
  /** SixtyFy: a street that grows from the first job to 60, and someone walking along it. */
  private road(g: G, age: number, t: number) {
    const H = [20, 34, 30, 54, 72, 96, 128], n = H.length, x0 = 50, w = 46, s = 59, y = 312, walk = (t * 0.11) % 1.15;
    H.forEach((h, i) => {
      const x = x0 + i * s, k = ease((age - 0.4 - i * 0.09) / 0.5), top = y - h * k, lit = clamp((walk * n - i) * 2) * (walk > 1 ? clamp((1.15 - walk) * 7) : 1);
      g.fillStyle = "#0d3325"; g.strokeStyle = i === n - 1 ? MINT : EM; g.lineWidth = 2.4; g.globalAlpha = k;
      g.beginPath(); g.roundRect(x, top, w, h * k, [7, 7, 0, 0]); g.fill(); g.stroke();
      for (let r = 0; r * 18 + 20 <= h * k; r++) for (let c = 0; c < 2; c++) { // windows light up as the walker passes
        const on = (r * 3 + c * 5 + i) % 4 !== 0;
        g.fillStyle = on ? `rgba(209,242,235,${0.16 + 0.74 * lit})` : "rgba(209,242,235,.12)"; g.fillRect(x + 10 + c * 15, top + 10 + r * 18, 10, 9);
      }
      g.globalAlpha = 1;
    });
    g.strokeStyle = "rgba(209,242,235,.5)"; g.lineWidth = 2.4; g.beginPath(); g.moveTo(42, y); g.lineTo(42 + 428 * ease((age - 0.3) / 0.6), y); g.stroke();
    panelText(g, "Today", 48, 324); g.textAlign = "right"; panelText(g, "Age 60", 464, 324); g.textAlign = "left";
    if (age > 1.2 && walk < 1) glow(g, 48 + walk * 416, y, 7);
  }
  /** Rosetta: one commit flows out to six readers. */
  private commits(g: G, age: number, t: number) {
    const who = ["Engineer", "Senior dev", "Intern", "Manager", "Client", "CMO"], x0 = 158, x1 = 318;
    panelText(g, "One commit", 48, 160);
    g.fillStyle = "rgba(80,200,120,.10)"; g.strokeStyle = EM; g.lineWidth = 2.4; g.beginPath(); g.roundRect(48, 196, 110, 94, 16); g.fill(); g.stroke();
    ([[64, 215, 58, EM], [64, 232, 40, "rgba(209,242,235,.42)"], [64, 249, 72, EM], [64, 266, 50, "rgba(209,242,235,.42)"]] as const).forEach(([x, y, w, c], i) => { g.fillStyle = c; g.beginPath(); g.roundRect(x, y, w * ease((age - 0.35 - i * 0.07) / 0.4), 7, 3.5); g.fill(); });
    who.forEach((name, i) => {
      const y = 157 + i * 34.4, k = ease((age - 0.45 - i * 0.07) / 0.5);
      g.strokeStyle = i % 2 ? "rgba(209,242,235,.55)" : "rgba(80,200,120,.8)"; g.lineWidth = 2.4;
      g.setLineDash([240 * k, 400]); g.beginPath(); g.moveTo(x0, 243); g.bezierCurveTo(x0 + 80, 243, x1 - 90, y, x1 - 9, y); g.stroke(); g.setLineDash([]);
      g.fillStyle = i % 2 ? MINT : EM; dot(g, x1, y, 7.5 * k);
      g.globalAlpha = k; g.fillStyle = "rgba(232,255,246,.92)"; g.font = "500 20px Inter"; g.fillText(name, x1 + 20, y + 7); g.globalAlpha = 1;
      const q = (t * 0.42 + i * 0.37) % 1.5;
      if (q < 1 && k > 0.95) { // a pulse on its way to the reader
        const e = q * q * (3 - 2 * q), m = 1 - e, bx = m * m * m * x0 + 3 * m * m * e * (x0 + 80) + 3 * m * e * e * (x1 - 90) + e * e * e * (x1 - 9), by = m * m * m * 243 + 3 * m * m * e * 243 + 3 * m * e * e * y + e * e * e * y;
        glow(g, bx, by, 5);
      }
    });
  }
  /** JugaadHub: list, rent, return, and round again. */
  private loop(g: G, age: number, t: number) {
    const X = [102, 256, 410], y = 214, names = ["List", "Rent", "Return"], go = clamp((age - 0.5) / 0.6), c = (t * 0.32) % 2, leg = c < 1 ? c * 2 : -1;
    g.lineWidth = 2.6; g.strokeStyle = "rgba(209,242,235,.34)"; g.beginPath(); g.moveTo(X[0], y); g.lineTo(mixN(X[0], X[2], ease(go)), y); g.stroke();
    const arc = new Path2D(`M${X[2]} ${y + 40}C${X[2]} 352 ${X[0]} 352 ${X[0]} ${y + 40}`);
    g.save(); g.setLineDash([7, 9]); g.lineDashOffset = -t * 22; g.globalAlpha = ease(go); g.strokeStyle = EM; g.stroke(arc); g.restore();
    X.forEach((x, i) => {
      const k = ease((age - 0.4 - i * 0.12) / 0.45), hot = leg >= 0 ? clamp(1 - Math.abs(leg - i) * 2.4) : i === 0 ? clamp((c - 1.7) * 4) : 0, r = (34 + hot * 4) * k;
      g.fillStyle = "#0a2119"; g.beginPath(); g.arc(x, y, r, 0, 7); g.fill();
      g.fillStyle = `rgba(80,200,120,${0.1 + hot * 0.5})`; g.fill(); g.strokeStyle = hot > 0.4 ? MINT : EM; g.lineWidth = 2.6; g.stroke();
      g.save(); g.translate(x, y); g.scale(k, k); g.strokeStyle = g.fillStyle = INK; g.lineWidth = 3.2; g.lineCap = g.lineJoin = "round";
      if (i === 0) { path(g, "M-10 -10H8M-10 0H8M-10 10H2"); } else if (i === 1) { g.beginPath(); g.roundRect(-13, -8, 26, 18, 4); g.stroke(); path(g, "M-13 -1H13"); } else { path(g, "M12 8C12 -6 0 -9 -10 -5M-4 -13L-12 -5L-3 2"); }
      g.restore();
      g.globalAlpha = k; g.textAlign = "center"; g.fillStyle = "rgba(232,255,246,.92)"; g.font = "500 22px Inter"; g.fillText(names[i], x, y + 66); g.textAlign = "left"; g.globalAlpha = 1;
    });
    if (go >= 1) { // the item on its way
      if (leg >= 0) { const f = leg - Math.floor(leg), s = Math.floor(leg) + f * f * (3 - 2 * f); glow(g, mixN(X[0], X[2], s / 2), y - 44 - Math.sin(clamp(f) * Math.PI) * 14, 8); }
      else { const e = c - 1, q = e * e * (3 - 2 * e), m = 1 - q; glow(g, m * m * m * X[2] + 3 * m * m * q * X[2] + 3 * m * q * q * X[0] + q * q * q * X[0], m * m * m * 254 + 3 * m * m * q * 352 + 3 * m * q * q * 352 + q * q * q * 254, 8); }
    }
  }
  /** ShelfSense: a pincode heatmap filling in. Every shade also carries a mark, as the product does. */
  private heat(g: G, age: number, t: number) {
    const nx = 11, ny = 5, s = 39.5, x0 = 42, y0 = 148, front = clamp((age - 0.45) / 1.0) * 15;
    for (let i = 0; i < nx; i++) for (let j = 0; j < ny; j++) {
      const h = Math.abs(Math.sin(i * 12.99 + j * 78.23) * 43758.5) % 1, v = clamp(0.5 + 0.42 * Math.sin(i * 0.62 + 0.8) * Math.cos(j * 0.9 - 0.6) + (h - 0.5) * 0.5 + 0.08 * Math.sin(t * 0.8 + h * 20)), k = ease(front - i - j * 0.5 - h);
      const x = x0 + i * s, y = y0 + j * s, w = (s - 6) * (0.4 + 0.6 * k);
      g.globalAlpha = 0.25 + 0.75 * k; g.fillStyle = k < 0.02 ? "rgba(209,242,235,.10)" : v < 0.3 ? "#07382a" : v < 0.55 ? DEEP : v < 0.8 ? "#2E9C64" : v < 0.93 ? EM : MINT;
      g.beginPath(); g.roundRect(x + (s - 6 - w) / 2, y + (s - 6 - w) / 2, w, w, 8); g.fill();
      if (k > 0.9 && v < 0.3) { g.strokeStyle = "rgba(209,242,235,.6)"; g.lineWidth = 2.4; g.lineCap = "round"; path(g, `M${x + 12} ${y + 12}L${x + 21.5} ${y + 21.5}M${x + 21.5} ${y + 12}L${x + 12} ${y + 21.5}`); }
    }
    g.globalAlpha = 1;
    const sx = 26 + ((t * 0.16) % 1.35) * 460, l = g.createLinearGradient(sx - 90, 0, sx, 0); // the sweep of a new check
    l.addColorStop(0, "rgba(209,242,235,0)"); l.addColorStop(1, "rgba(209,242,235,.17)");
    if (age > 1.6) { g.fillStyle = l; g.fillRect(sx - 90, 130, 90, 226); g.fillStyle = "rgba(209,242,235,.7)"; g.fillRect(sx - 1.2, 130, 2.4, 226); }
  }
}
const mixN = (a: number, b: number, t: number) => a + (b - a) * t;
function panelText(g: G, s: string, x: number, y: number) { g.fillStyle = "rgba(190,226,214,.78)"; g.font = "500 20.5px Inter"; g.fillText(s, x, y + 14); }
function glow(g: G, x: number, y: number, r: number) {
  const l = g.createRadialGradient(x, y, 0, x, y, r * 3.6);
  l.addColorStop(0, "rgba(236,255,247,1)"); l.addColorStop(0.25, "rgba(160,240,190,.75)"); l.addColorStop(1, "rgba(80,200,120,0)");
  g.fillStyle = l; g.beginPath(); g.arc(x, y, r * 3.6, 0, 7); g.fill();
}
