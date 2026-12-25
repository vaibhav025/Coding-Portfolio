import * as THREE from "three";
import { toCreasedNormals } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import { S, clamp, damp, mix, smooth } from "@/lib/stage";
import { N, TILES, W } from "@/lib/work";
import { projects } from "@/content/site";
import { PAL } from "./util";
import { F, at, px } from "./frame";
import { Face, ICON, UI, glyphTexture } from "./faces";

/**
 * The carousel. Slot 0 is the active place; the others lie on a loose ring round Byte.
 * x, y and d (width) are design pixels. Angles are radians. `aim` is how the finger leans when it points here, from
 * straight up (0) to the right (+) or left (-). cx, cy is where it touches, in tile widths from the tile's centre.
 */
type Slot = [x: number, y: number, d: number, z: number, yaw: number, pitch: number, roll: number, aim: number, cx: number, cy: number];
const DESK: Slot[] = [
  [990, 392, 252, 0.3, 0.1, 0.02, 0.0, -0.25, 0.52, -0.1],
  [1052, 712, 128, 0.12, 0.42, -0.2, -0.25, -1.0, 0, 0],
  [902, 640, 116, 0.02, 0.5, -0.12, 0.15, -0.6, 0, 0],
  [1240, 318, 94, -0.7, 0.16, 0.16, 0.12, 0.1, 0, 0],
  [1450, 236, 90, -0.95, -0.06, 0.2, -0.06, 0.82, 0, 0],
  [1664, 322, 100, -0.6, -0.32, 0.16, -0.15, -0.12, 0, 0],
  [1808, 522, 114, -0.3, -0.5, 0.02, 0.1, 0.62, 0, 0],
  [1766, 786, 128, -0.15, -0.42, -0.2, 0.3, 1.3, 0, 0],
];
// phones: three tiles round the active one, in a 390x440 picture
const PHONE: Slot[] = [
  [114, 164, 164, 0.25, 0.1, 0.02, 0.0, -0.17, 0.52, -0.1],
  [78, 352, 74, 0.1, 0.4, -0.14, 0.16, -0.95, 0, 0],
  [300, 48, 56, -0.7, -0.1, 0.14, 0.1, 0.5, 0, 0],
  [346, 392, 66, -0.35, -0.4, -0.14, -0.2, 1.1, 0, 0],
];
export const slots = () => (S.mobile ? PHONE : DESK);

/** Position on the closed ring for a fractional slot (Catmull-Rom), with a low swing in front of the arm on the way out. */
function ringAt(L: Slot[], s: number, o: number[]) {
  const n = L.length, i = Math.floor(s), f = s - i, q = (k: number) => L[(((i + k) % n) + n) % n], a = q(-1), b = q(0), c = q(1), d = q(2), f2 = f * f, f3 = f2 * f;
  for (let j = 0; j < 10; j++) o[j] = 0.5 * (2 * b[j] + (c[j] - a[j]) * f + (2 * a[j] - 5 * b[j] + 4 * c[j] - d[j]) * f2 + (3 * b[j] - a[j] - 3 * c[j] + d[j]) * f3);
  if ((((i % n) + n) % n) === n - 1) { const k = Math.sin(f * Math.PI); o[1] += (S.mobile ? 96 : 236) * k; o[3] += 0.45 * k; }
  return o;
}

const HALF = 0.5, R = 0.285, BEV = 0.045, DEPTH = 0.1;
export const FRONT = DEPTH / 2 + BEV;
function tileGeometry() {
  const h = HALF - BEV, r = R - BEV, s = new THREE.Shape();
  s.moveTo(-h + r, -h); s.lineTo(h - r, -h); s.absarc(h - r, -h + r, r, -Math.PI / 2, 0, false); s.lineTo(h, h - r); s.absarc(h - r, h - r, r, 0, Math.PI / 2, false);
  s.lineTo(-h + r, h); s.absarc(-h + r, h - r, r, Math.PI / 2, Math.PI, false); s.lineTo(-h, -h + r); s.absarc(-h + r, -h + r, r, Math.PI, Math.PI * 1.5, false);
  const g = new THREE.ExtrudeGeometry(s, { depth: DEPTH, bevelEnabled: true, bevelThickness: BEV, bevelSize: BEV, bevelSegments: 5, curveSegments: 12 });
  g.translate(0, 0, -DEPTH / 2);
  return toCreasedNormals(g, 0.7);
}
/** Pale accents carry more light than deep ones: this evens out how strongly each project glows. */
const gain = (c: THREE.Color) => Math.pow(0.44 / (0.2126 * c.r + 0.7152 * c.g + 0.0722 * c.b), 0.42);
const SDF = "float box(vec2 p,float b,float r){vec2 q=abs(p)-b+r;return length(max(q,0.))+min(max(q.x,q.y),0.)-r;}";
function tileMaterial(map: THREE.Texture, ui: THREE.Texture | null, acc: THREE.Color) {
  return new THREE.ShaderMaterial({
    transparent: S.reduced,
    uniforms: { uGlyph: { value: map }, uUi: { value: ui ?? map }, uAcc: { value: acc }, uEm: { value: PAL.emerald }, uMint: { value: PAL.mint }, uDeep: { value: PAL.deep }, uAct: { value: 0 }, uUiA: { value: 0 }, uHot: { value: 0 }, uFar: { value: 0 }, uA: { value: 1 }, uSheen: { value: 0 }, uPulse: { value: 0 }, uM: { value: 0 }, uGain: { value: gain(acc) } },
    vertexShader: "varying vec3 vP,vN,vV; void main(){ vP=position; vec4 m=modelViewMatrix*vec4(position,1.); vN=normalMatrix*normal; vV=-m.xyz; gl_Position=projectionMatrix*m; }",
    fragmentShader: /* glsl */ `
      varying vec3 vP,vN,vV; uniform sampler2D uGlyph,uUi; uniform vec3 uAcc,uEm,uMint,uDeep; uniform float uAct,uUiA,uHot,uFar,uA,uSheen,uPulse,uM,uGain; ${SDF}
      void main(){
        vec3 n=normalize(vN),e=normalize(vV); float fr=pow(1.-clamp(dot(n,e),0.,1.),1.6),l=clamp(n.y*.55-n.x*.40+.45,0.,1.);
        vec3 rim=mix(mix(uEm,uMint,.12),mix(uAcc,uAcc/max(uAcc.r,max(uAcc.g,uAcc.b)),.75),uAct); float hot=max(uHot,uPulse);
        // glossy sides
        vec3 c=mix(uDeep*.30,rim*.95,l*l)+rim*fr*.35; c*=mix(1.,.55,uFar)*(1.+.7*hot);
        c=mix(c,(rim*mix(.42,1.02,l)+vec3(.16)*l*l+rim*.4*hot)*uGain,uAct);
        float face=smoothstep(${(FRONT - 0.008).toFixed(4)},${(FRONT - 0.001).toFixed(4)},vP.z);
        if(face>0.){
          vec2 p=vP.xy; float d=box(p,.5,.285),aa=fwidth(d)*(1.+uFar*2.)+.0006;
          vec3 base=mix(vec3(.0016,.0066,.0048),vec3(.0085,.030,.022),smoothstep(-.55,.55,p.y-p.x*.35));
          float sheen=smoothstep(.17,.0,abs(p.x*.86+p.y*.5-uSheen))*smoothstep(-.5,.45,p.y);
          // resting tile: dark glass, a hairline, a white glyph
          float in1=smoothstep(aa,-aa,d+.072);
          vec3 o=mix(base*.42,base*1.25,in1)+rim*(smoothstep(.0065+aa,.0,abs(d+.072))*.34+smoothstep(.013+aa,.002,abs(d+.052))*(.55+.9*hot))*mix(1.,.6,uFar);
          o+=uMint*sheen*.055*in1;
          vec2 gu=(p-vec2(${ICON[0].toFixed(4)},${ICON[1].toFixed(4)})*uM)/mix(.60,${ICON[2].toFixed(4)},uM)+.5; float in2=step(0.,min(min(gu.x,gu.y),min(1.-gu.x,1.-gu.y)));
          float gl=texture2D(uGlyph,gu,uFar*1.3).a*in2,gh=texture2D(uGlyph,gu,4.6).a*in2;
          o=mix(o,vec3(.86,1.,.94)*mix(1.,.62,uFar),gl)+uMint*gh*.05*(1.-uM);
          // active tile: a lit glass frame round the interface
          float t=clamp(-d/.098,0.,1.);
          float lit=.55+.45*smoothstep(-.6,.6,p.y-p.x*.5);
          vec3 a=rim*(pow(1.-t,2.6)*.95*lit+.10+.20*pow(t,6.))+(rim*.75+vec3(.30))*smoothstep(.011+aa,.0,abs(d+.030))*lit+rim*smoothstep(.006+aa,.0,abs(d+.095))*.8;
          float scr=smoothstep(aa,-aa,box(p,.402,.20));
          vec3 s=mix(base*1.3,texture2D(uUi,p/${UI.toFixed(3)}+.5).rgb,uUiA); s=mix(s,vec3(.90,1.,.96),gl);
          float edge=-box(p,.402,.20); s+=rim*exp(-edge*26.)*.16+uMint*sheen*.045;
          a=mix(a*(1.+.35*hot)*uGain,s,scr);
          c=mix(c,mix(o,a,uAct),face);
        }
        gl_FragColor=vec4(c,uA);
        #include <colorspace_fragment>
      }`,
  });
}

/** A thin camera-facing line through a list of points. The camera never moves, so facing it means lying flat in x and y. */
export class Ribbon {
  mesh: THREE.Mesh; m: THREE.ShaderMaterial; private pos: THREE.BufferAttribute; private a = new THREE.Vector3(); private b = new THREE.Vector3();
  constructor(private n: number, acc: THREE.Color) {
    const g = new THREE.BufferGeometry(), idx: number[] = [], uv = new Float32Array((n + 1) * 4);
    this.pos = new THREE.BufferAttribute(new Float32Array((n + 1) * 6), 3); this.pos.setUsage(THREE.DynamicDrawUsage);
    for (let i = 0; i <= n; i++) { uv.set([i / n, 0, i / n, 1], i * 4); if (i < n) idx.push(i * 2, i * 2 + 1, i * 2 + 2, i * 2 + 1, i * 2 + 3, i * 2 + 2); }
    g.setAttribute("position", this.pos); g.setAttribute("uv", new THREE.BufferAttribute(uv, 2)); g.setIndex(idx);
    this.m = new THREE.ShaderMaterial({
      transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, uniforms: { uAcc: { value: acc }, uA: { value: 0 }, uMint: { value: PAL.mint } },
      vertexShader: "varying vec2 v; void main(){v=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}",
      fragmentShader: `varying vec2 v; uniform vec3 uAcc,uMint; uniform float uA; void main(){ float w=1.-abs(v.y*2.-1.); gl_FragColor=vec4(mix(uAcc,uMint,.45)*smoothstep(0.,.8,w)*uA*(.45+.55*sin(3.1416*v.x)),1.);
        #include <colorspace_fragment>
        }`,
    });
    this.mesh = new THREE.Mesh(g, this.m); this.mesh.frustumCulled = false; this.mesh.renderOrder = 8;
  }
  set(f: (t: number, o: THREE.Vector3) => void, width: number) {
    const a = this.a, b = this.b, n = this.n; let dx = 1, dy = 0;
    f(0, a);
    for (let i = 0; i <= n; i++) {
      if (i < n) { f((i + 1) / n, b); const x = b.x - a.x, y = b.y - a.y, l = Math.hypot(x, y); if (l > 1e-6) { dx = x / l; dy = y / l; } }
      this.pos.setXYZ(i * 2, a.x - dy * width, a.y + dx * width, a.z); this.pos.setXYZ(i * 2 + 1, a.x + dy * width, a.y - dx * width, a.z);
      a.copy(b);
    }
    this.pos.needsUpdate = true;
  }
}

/** Lit from inside, but still shaded, so the little sculptures read as solid. */
const glowing = (color: THREE.Color) => new THREE.ShaderMaterial({
  transparent: true, uniforms: { uC: { value: color }, uO: { value: 0 } },
  vertexShader: "varying vec3 n,v; void main(){ vec4 m=modelViewMatrix*vec4(position,1.); n=normalMatrix*normal; v=-m.xyz; gl_Position=projectionMatrix*m; }",
  fragmentShader: `varying vec3 n,v; uniform vec3 uC; uniform float uO; void main(){ vec3 N=normalize(n); float l=clamp(dot(N,normalize(vec3(-.45,.75,.55))),0.,1.),f=pow(1.-clamp(dot(N,normalize(v)),0.,1.),2.);
    gl_FragColor=vec4(uC*(.26+.86*l)+uC*f*.5+vec3(.5)*pow(l,14.)*.5,uO);
    #include <colorspace_fragment>
    }`,
});

/** A small glowing sculpture for each project, floating above its tile. Built one unit wide. */
function ornament(id: string, mat: THREE.Material, hi: THREE.Material) {
  const g = new THREE.Group(), add = (geo: THREE.BufferGeometry, m = mat, p: THREE.Object3D = g) => { const o = new THREE.Mesh(geo, m); o.renderOrder = 4; p.add(o); return o; };
  let update = (_t: number, _on: number) => {};
  if (id === "rosetta") { // a branch graph with commits running along it
    const v = (x: number, y: number, z = 0) => new THREE.Vector3(x, y, z);
    const lines = [
      new THREE.CatmullRomCurve3([v(-0.5, -0.12), v(-0.1, -0.12), v(0.2, -0.12), v(0.5, -0.12)]),
      new THREE.CatmullRomCurve3([v(-0.3, -0.12), v(-0.16, -0.07, 0.05), v(-0.08, 0.1, 0.1), v(0.08, 0.13, 0.1), v(0.42, 0.13, 0.06)]),
      new THREE.CatmullRomCurve3([v(-0.02, 0.13, 0.1), v(0.1, 0.17, 0.05), v(0.16, 0.3, -0.02), v(0.3, 0.32, -0.05)]),
    ];
    lines.forEach((c) => add(new THREE.TubeGeometry(c, 40, 0.0085, 8)));
    const ball = new THREE.SphereGeometry(0.036, 20, 14);
    ([[-0.5, -0.12, 0], [-0.3, -0.12, 0], [0.16, -0.12, 0], [0.5, -0.12, 0], [0.1, 0.13, 0.1], [0.42, 0.13, 0.06], [0.3, 0.32, -0.05]] as const).forEach(([x, y, z], i) => add(ball, i % 3 === 2 ? hi : mat).position.set(x, y, z));
    const runs = lines.map(() => add(new THREE.SphereGeometry(0.024, 14, 10), hi));
    update = (t) => { g.rotation.set(0.12, Math.sin(t * 0.5) * 0.42, 0); runs.forEach((o, i) => lines[i].getPoint((t * 0.3 + i * 0.4) % 1, o.position)); };
  } else if (id === "jugaadhub") { // two arrows trading places
    const spin = new THREE.Group(); g.add(spin);
    for (const k of [0, 1]) {
      const h = new THREE.Group(); h.rotation.z = k * Math.PI; spin.add(h);
      const c = new THREE.EllipseCurve(0, 0, 0.36, 0.36, 0.28, Math.PI - 0.22, false, 0), pts = c.getPoints(40).map((p) => new THREE.Vector3(p.x, p.y, 0));
      add(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 44, 0.026, 12), k ? mat : hi, h);
      const cone = add(new THREE.ConeGeometry(0.082, 0.17, 24), k ? mat : hi, h); cone.position.set(-0.36, 0.0, 0); cone.rotation.z = Math.PI;
    }
    const parcel = add(new THREE.BoxGeometry(0.2, 0.2, 0.2), mat);
    g.scale.setScalar(0.62);
    update = (t) => { spin.rotation.set(-0.78, 0.12, -t * 0.9, "XYZ"); parcel.rotation.set(0.5, t * 0.7, 0); parcel.position.y = 0.06 + Math.sin(t * 1.4) * 0.03; };
  } else if (id === "sixtyfy") { // steps up to a flag, and someone climbing them
    const P = [0, 1, 2, 3].map((i) => new THREE.Vector3(-0.33 + i * 0.22, -0.2 + (i + 1) * 0.1, 0));
    const steps = P.map((_, i) => { const m = add(new THREE.BoxGeometry(0.2, (i + 1) * 0.1, 0.24).translate(0, (i + 1) * 0.05, 0)); m.position.set(P[i].x, -0.2, 0); return m; });
    const flag = new THREE.Group(); flag.position.set(P[3].x + 0.06, P[3].y, -0.05); g.add(flag);
    add(new THREE.CylinderGeometry(0.009, 0.009, 0.3, 10).translate(0, 0.15, 0), mat, flag);
    const cloth = new THREE.Shape(); cloth.moveTo(0, 0.3); cloth.lineTo(0.17, 0.235); cloth.lineTo(0, 0.17);
    add(new THREE.ExtrudeGeometry(cloth, { depth: 0.014, bevelEnabled: false }), hi, flag);
    const ball = add(new THREE.SphereGeometry(0.042, 20, 14), hi);
    update = (t, on) => {
      g.rotation.set(0.3, -0.5 + Math.sin(t * 0.45) * 0.22, 0.02); steps.forEach((m, i) => { m.scale.y = Math.max(0.01, smooth(on, i * 0.1, 0.5 + i * 0.1)); }); flag.scale.setScalar(Math.max(0.01, smooth(on, 0.6, 1)));
      const q = (t * 0.7) % 5, i = Math.min(3, Math.floor(q)), f = i < 3 ? smooth(q - i, 0.35, 1) : 0, a = P[i], b = P[Math.min(3, i + 1)];
      ball.position.set(mix(a.x, b.x, f) - 0.02, mix(a.y, b.y, f) + 0.042 + Math.sin(f * Math.PI) * 0.09, 0.05); ball.scale.setScalar(Math.max(0.01, smooth(q, 0, 0.25) * (1 - smooth(q, 4.6, 4.95)) * on));
    };
  } else { // heat, as bars, and the line of what it is doing
    const H = [0.16, 0.3, 0.22, 0.4, 0.32], bars = H.map((_, i) => { const b = add(new THREE.BoxGeometry(0.115, 1, 0.13).translate(0, 0.5, 0), i === 3 ? hi : mat); b.position.set(-0.36 + i * 0.18, -0.2, 0); return b; });
    update = (t, on) => { g.rotation.set(0.34, -0.62 + Math.sin(t * 0.45) * 0.2, 0.02); bars.forEach((b, i) => { b.scale.y = Math.max(0.01, (H[i] + 0.03 * Math.sin(t * 1.2 + i)) * smooth(on, i * 0.1, 0.5 + i * 0.1)); }); };
  }
  return { g, update: (t: number, on: number) => update(t, on) };
}

export function makeTiles() {
  const group = new THREE.Group(), geo = tileGeometry(), plane = new THREE.PlaneGeometry(1, 1), o: number[] = [];
  const tiles = TILES.map((t, k) => {
    const p = projects[k], acc = p ? new THREE.Color(p.accent) : PAL.emerald, face = p ? new Face(p, k) : null;
    const m = tileMaterial(glyphTexture(t.id), face?.tex ?? null, acc), mesh = new THREE.Mesh(geo, m), root = new THREE.Group();
    root.add(mesh); group.add(root);
    let halo: THREE.Mesh | null = null, orn: ReturnType<typeof ornament> | null = null, mats: THREE.ShaderMaterial[] = [];
    if (p) {
      halo = new THREE.Mesh(plane, new THREE.ShaderMaterial({
        transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: { uAcc: { value: acc }, uA: { value: 0 } }, vertexShader: "varying vec2 v; void main(){v=(uv-.5)*3.;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}",
        fragmentShader: `varying vec2 v; uniform vec3 uAcc; uniform float uA; ${SDF} void main(){ float d=max(box(v,.5,.285),0.),g=exp(-d*15.)*.62+exp(-d*4.6)*.20; g*=smoothstep(1.5,.9,max(abs(v.x),abs(v.y))); gl_FragColor=vec4(uAcc*g*uA,1.);
          #include <colorspace_fragment>
          }`,
      }));
      halo.scale.setScalar(3); halo.position.z = -0.04; halo.renderOrder = 1; root.add(halo);
      const lift = acc.clone().multiplyScalar(1 / Math.max(acc.r, acc.g, acc.b)).lerp(acc, 0.35);
      mats = [glowing(lift), glowing(PAL.mint.clone().lerp(new THREE.Color("#fff"), 0.35))];
      orn = ornament(p.id, mats[0], mats[1]); group.add(orn.g);
    }
    return { root, mesh, m, halo, orn, mats, acc, face, act: 0, ui: 0, hot: 0, orna: 0, gain: gain(acc), aim: 0, cx: 0, cy: 0, seen: 0 };
  });
  return {
    group, tiles,
    /** `A` is the carousel's position in steps, `on` how far the chapter has arrived. */
    update(A: number, on: number, fade: number) {
      const L = slots(), n = L.length, m = Math.max(n, N), t = S.t; // with more projects than places, only the ones round the active one show
      tiles.forEach((k, i) => {
        const w = W.tiles[i], rel = ((((i - A + m / 2) % m) + m) % m) - m / 2, seat = m > n ? smooth(rel, -1.6, -1) * (1 - smooth(rel, n - 2, n - 1.4)) : 1, used = i < m && on > 0.01 && seat > 0.01;
        k.root.visible = w.shown = used;
        if (k.orn) k.orn.g.visible = used && k.orna > 0.01;
        if (!used) return;
        ringAt(L, m > n ? rel : i - A, o);
        const near = Math.abs(rel); // steps away from the active place
        k.act = i < N ? 1 - smooth(near, 0.05, 0.62) : 0;
        k.ui = S.reduced ? +(i === W.active) : damp(k.ui, i === W.active && near < 0.35 ? 1 : 0, i === W.active ? 5 : 3.2, S.dt);
        w.pulse = Math.max(0, w.pulse - S.dt * 2.2);
        const want = i === W.focus && (i !== W.active || W.hover === i) ? 1 : 0;
        w.hot = k.hot = damp(k.hot, want, 14, S.dt);
        const grow = smooth(on, 0.12 + (i % 4) * 0.07, 0.72 + (i % 4) * 0.07), spread = 1 + (1 - on) * 0.5, cx = S.mobile ? 195 : 1290, cy = S.mobile ? 220 : 520, k1 = 1 - k.act * 0.55;
        const x = cx + (o[0] - cx) * spread + Math.sin(t * 0.42 + i * 1.7) * 6 * k1 * (S.mobile ? 0.5 : 1) - S.px * (6 + o[3] * 7), y = cy + (o[1] - cy) * spread + Math.cos(t * 0.5 + i * 2.3) * 7 * k1 * (S.mobile ? 0.5 : 1) - S.py * (4 + o[3] * 5), z = o[3] + k.hot * 0.06;
        const s = o[2] * (1 + 0.06 * k.hot + 0.07 * Math.sin(w.pulse * Math.PI) * (i === W.active ? 0.35 : 1)) * Math.max(0.0001, grow * seat);
        at(x, y, z, k.root.position);
        k.root.scale.setScalar(px(s, z));
        k.root.rotation.set(o[5] + S.py * 0.06 + Math.sin(t * 0.37 + i) * 0.035 * k1, o[4] * (1 - 0.45 * k.hot) + S.px * 0.09 + Math.sin(t * 0.31 + i * 2) * 0.05 * k1, o[6] + Math.sin(t * 0.35 + i * 1.3) * 0.03 * k1);
        k.root.updateMatrixWorld(true);
        w.x = F.ox + x * F.u; w.y = S.top + F.oy + y * F.u; w.r = (s / 2) * F.u; w.roll = o[6]; w.z = z;
        // where the finger lands: on the right edge of the active tile, on the near side of any other
        const a = o[7], c = Math.cos(o[6]), q = Math.sin(o[6]), tx = -Math.sin(a) * 0.36, ty = -Math.cos(a) * 0.36;
        k.aim = a; k.cx = mix(tx * c + ty * q, L[0][8], k.act); k.cy = mix(-tx * q + ty * c, L[0][9], k.act);
        const u = k.m.uniforms;
        u.uAct.value = k.act; u.uUiA.value = smooth(k.ui, 0.22, 0.98); u.uM.value = smooth(k.ui, 0.04, 0.96); u.uHot.value = k.hot; u.uPulse.value = Math.sin(w.pulse * Math.PI); u.uFar.value = clamp(-o[3] * 0.95) * (1 - k.hot * 0.8) * (1 - k.act); u.uA.value = fade;
        u.uSheen.value = -0.34 + k.root.rotation.y * 0.9 + S.px * 0.1;
        if (k.face && u.uUiA.value > 0 && k.act > 0 && grow > 0) k.face.draw(i === W.active && !S.reduced ? W.since : 9, S.reduced ? 3 : t);
        if (k.halo) { const h = (k.halo.material as THREE.ShaderMaterial).uniforms.uA; h.value = (k.act * (0.85 + 0.6 * Math.sin(w.pulse * Math.PI)) + k.hot * 0.3) * k.gain * grow * fade; k.halo.visible = h.value > 0.004; }
        if (k.orn) {
          k.orna = S.reduced ? +(i === W.active) : damp(k.orna, i === W.active && near < 0.3 ? 1 : 0, i === W.active ? 4.5 : 9, S.dt);
          const e = k.orna * grow, oy = S.mobile ? 104 : 178, ow = S.mobile ? 112 : 190;
          at(x + (S.mobile ? 4 : 14), y - oy + Math.sin(t * 0.9) * 4 + (1 - k.orna) * 46, z + 0.02, k.orn.g.position);
          const base = px(ow, z) * (projects[i].id === "jugaadhub" ? 0.8 : 1);
          k.orn.g.scale.setScalar(base * mix(0.6, 1, e)); k.orn.update(t, e);
          k.mats.forEach((mm) => { mm.uniforms.uO.value = e * fade; });
        }
      });
    },
    /** Where the finger touches a tile that has come to rest in the active place, in design pixels. */
    rest() { const [x, y, d, z, , , , aim, cx, cy] = slots()[0]; return { x: x + cx * d, y: y - cy * d, z: z + 0.08, aim }; },
    /** World position of the point a finger should touch on tile i. */
    contact(i: number, out: THREE.Vector3) { const k = tiles[i]; return out.set(k.cx, k.cy, FRONT * mix(1, 0.55, k.act)).applyMatrix4(k.root.matrixWorld); },
  };
}
