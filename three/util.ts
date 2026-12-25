import * as THREE from "three";
import { S, clamp, mix } from "@/lib/stage";

export const PAL = {
  mint: new THREE.Color("#D1F2EB"), emerald: new THREE.Color("#50C878"), deep: new THREE.Color("#0B6E4F"),
  evergreen: new THREE.Color("#013220"), night: new THREE.Color("#010d08"), lift: new THREE.Color("#02180f"), soft: new THREE.Color("#9fd9c4"),
};
export const FOV = 35, DIST = 5.7;
const TAN = Math.tan((FOV * Math.PI) / 360);
/** Visible height of the stage at depth z. The camera never moves, the worlds do. */
export const visH = (z = 0) => 2 * (DIST - z) * TAN;
/** Pixel position in the 1111x858 reference frames, to world position at depth z. */
export const ref = (px: number, py: number, z = 0) => new THREE.Vector3(((px - 555) / 738) * visH(z), ((431 - py) / 738) * visH(z), z);
export const refSize = (px: number, z = 0) => (px / 738) * visH(z);
/** Fraction of the stage (0..1) to world position at depth z. */
export const frac = (fx: number, fy: number, z = 0, out = new THREE.Vector3()) =>
  out.set((fx - 0.5) * visH(z) * S.aspect, (0.5 - fy) * visH(z), z);
/** Byte keeps 42% of the stage width at the reference size and 62% on phones. */
export const byteFit = () => {
  const f = mix(0.62, 0.42, clamp((S.aspect - 0.55) / 0.95));
  return Math.min(1, (f * visH(0) * S.aspect) / 2.3);
};
/** Scale for a scene drawn at the reference width, so it fits narrower stages. */
export const narrow = (min = 0.4) => clamp(S.aspect / 1.505, min, 1);

const rects: Record<string, HTMLElement | null> = {};
/** Follow a DOM placeholder: centre and size in world units on the z=0 plane. */
export function track(id: string) {
  let el = rects[id];
  if (!el || !el.isConnected) el = rects[id] = document.querySelector<HTMLElement>(`[data-track="${id}"]`);
  if (!el) return null;
  const r = el.getBoundingClientRect();
  if (!r.width || r.bottom < -S.h * 0.4 || r.top > S.h * 1.4 || r.right < -S.w * 0.6 || r.left > S.w * 1.6) return null;
  const k = visH(0) / S.stageH;
  return {
    x: (r.left + r.width / 2 - S.w / 2) * k, y: (S.top + S.stageH / 2 - r.top - r.height / 2) * k,
    w: r.width * k, h: r.height * k,
    /** -1 above the screen, 0 centred, 1 below */
    v: (r.top + r.height / 2 - S.top - S.stageH / 2) / S.stageH,
    u: (r.left + r.width / 2 - S.w / 2) / S.w,
  };
}

export function textTexture(lines: string[], o: { w: number; h: number; size: number; font?: string; fg?: string; bg?: string; pad?: number; align?: CanvasTextAlign; stretch?: boolean }) {
  const c = document.createElement("canvas");
  c.width = o.w; c.height = o.h;
  const g = c.getContext("2d")!;
  g.fillStyle = o.bg ?? "#000"; g.fillRect(0, 0, o.w, o.h);
  g.fillStyle = o.fg ?? "#fff";
  g.font = o.font ?? `700 ${o.size}px Archivo`;
  g.textBaseline = "alphabetic";
  const pad = o.pad ?? 24, lh = o.size * 0.92, total = lh * (lines.length - 1) + o.size * 0.7;
  lines.forEach((line, i) => {
    const y = (o.h - total) / 2 + o.size * 0.7 + i * lh, w = g.measureText(line).width, sx = Math.min(1, (o.w - pad * 2) / w);
    const sc = o.stretch ? (o.w - pad * 2) / w : sx;
    g.save();
    g.translate(o.align === "left" ? pad : (o.w - w * sc) / 2, y);
    g.scale(sc, 1);
    g.fillText(line, 0, 0);
    g.restore();
  });
  const t = new THREE.CanvasTexture(c);
  t.anisotropy = 8;
  return t;
}

/** A long, seamlessly repeating line of text. */
export function marqueeTexture(text: string, size = 220) {
  const c = document.createElement("canvas"), g = c.getContext("2d")!;
  g.font = `700 ${size}px Archivo`;
  const w = Math.ceil(g.measureText(text).width);
  c.width = Math.min(4096, w); c.height = Math.round(size * 0.86);
  g.scale(c.width / w, 1);
  g.fillStyle = "#000"; g.fillRect(0, 0, w, c.height);
  g.font = `700 ${size}px Archivo`; g.fillStyle = "#fff"; g.textBaseline = "alphabetic";
  g.fillText(text, 0, size * 0.78);
  const t = new THREE.CanvasTexture(c);
  t.wrapS = THREE.RepeatWrapping; t.anisotropy = 8;
  return { map: t, ratio: w / c.height };
}

let env: THREE.Texture | null = null;
/** Softboxes and dark evergreen bars. Everything glossy reflects this. */
export function environment(gl: THREE.WebGLRenderer) {
  if (env) return env;
  const s = new THREE.Scene();
  const add = (color: string, k: number, w: number, h: number, x: number, y: number, z: number, roll = 0) => {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ color: new THREE.Color(color).multiplyScalar(k), side: THREE.DoubleSide }));
    m.position.set(x, y, z); m.lookAt(0, 0, 0); m.rotateZ(roll); s.add(m);
  };
  s.add(new THREE.Mesh(new THREE.SphereGeometry(30, 32, 16), new THREE.ShaderMaterial({
    side: THREE.BackSide,
    vertexShader: "varying vec3 p; void main(){p=normalize(position);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}",
    fragmentShader: "varying vec3 p; void main(){float t=p.y*.5+.5; vec3 c=mix(vec3(.20,.38,.31),vec3(.62,.80,.74),smoothstep(.1,.8,t)); gl_FragColor=vec4(c,1.);}",
  })));
  add("#ffffff", 7, 9, 5, 0, 11, 5); // top softbox
  add("#ffffff", 5, 2.2, 8, -9, 3, 6, 0.15);
  add("#ffffff", 4, 1.6, 9, 10, 2, 4, -0.15);
  add("#D1F2EB", 2.2, 9, 3, 2, -8, 7);
  add("#50C878", 1.6, 1.4, 9, 7, -1, 8, 0.4);
  add("#013220", 1, 2.6, 13, -5.5, -2, 9, -0.5); // dark bars give the chrome its contrast
  add("#02180f", 1, 1.9, 12, 4.4, 3, 10, 0.55);
  add("#0B6E4F", 1, 8, 1.8, -3, -5, 9, 0.2);
  add("#010d08", 1, 6, 1.4, 5, -6, 8, -0.25);
  const p = new THREE.PMREMGenerator(gl);
  env = p.fromScene(s, 0.012).texture;
  p.dispose();
  return env;
}

export const NOISE = /* glsl */ `
float hash(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
float vnoise(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+vec2(1,1)),f.x),f.y);}
float fbm(vec2 p){float a=.5,s=0.;for(int i=0;i<4;i++){s+=a*vnoise(p);p=p*2.03+7.1;a*=.5;}return s;}
`;
