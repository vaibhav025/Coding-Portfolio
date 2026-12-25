import * as THREE from "three";
import { S, clamp, damp, mix } from "@/lib/stage";
import { PAL } from "./util";

// Head: the superellipsoid from character/byte.js, kept as a formula so the
// visor and eyes can sit exactly on its surface.
const A = [1.12, 0.98, 0.95], E = [0.68, 0.72, 0.72];
const surfaceZ = (x: number, y: number) => {
  const nx = Math.pow(Math.abs(x) / A[0], 1 / E[0]), ny = Math.pow(Math.abs(y) / A[1], 1 / E[1]);
  return A[2] * Math.pow(Math.max(0, 1 - nx * nx - ny * ny), E[2] / 2);
};
function headGeometry() {
  const g = new THREE.SphereGeometry(1, 128, 96), p = g.attributes.position;
  const f = (a: number, e: number) => Math.sign(a) * Math.pow(Math.abs(a), e);
  for (let i = 0; i < p.count; i++) p.setXYZ(i, f(p.getX(i), E[0]) * A[0], f(p.getY(i), E[1]) * A[1], f(p.getZ(i), E[2]) * A[2]);
  g.computeVertexNormals();
  // weld the shading at the sphere's seam
  const n = g.attributes.normal, row = 129;
  for (let j = 0; j <= 96; j++) {
    const a = j * row, b = a + 128, v = new THREE.Vector3().fromBufferAttribute(n, a).add(new THREE.Vector3().fromBufferAttribute(n, b)).normalize();
    n.setXYZ(a, v.x, v.y, v.z); n.setXYZ(b, v.x, v.y, v.z);
  }
  return g;
}
/** A soft rounded-rectangle pad that follows the head's curve. */
function padGeometry(hw: number, hh: number, r: number, cx: number, cy: number, lift: number, thick: number, rings = 28, seg = 160) {
  const pos: number[] = [], idx: number[] = [];
  const edge = (a: number) => {
    const c = Math.cos(a), s = Math.sin(a), n = 5 - 3 * clamp(r / Math.min(hw, hh));
    const k = Math.pow(Math.pow(Math.abs(c), n) + Math.pow(Math.abs(s), n), -1 / n);
    return [c * k * hw, s * k * hh];
  };
  for (let i = 0; i <= rings; i++) {
    const t = Math.sin(((i / rings) * Math.PI) / 2); // more rings near the edge
    for (let j = 0; j < seg; j++) {
      const [ex, ey] = edge((j / seg) * Math.PI * 2), x = cx + ex * t, y = cy + ey * t;
      pos.push(x, y, surfaceZ(x, y) + lift + thick * Math.sqrt(Math.max(0, 1 - Math.pow(t, 7))));
    }
  }
  for (let i = 0; i < rings; i++) for (let j = 0; j < seg; j++) {
    const a = i * seg + j, b = i * seg + ((j + 1) % seg), c = a + seg, d = b + seg;
    idx.push(a, c, b, b, c, d);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  g.setIndex(idx);
  g.computeVertexNormals();
  return g;
}

type Look = { color: THREE.Color; rough: number; metal: number; coat: number; irid: number; env: number; rim: THREE.Color; rimK: number; shade: number };
const LOOKS: Look[] = [
  { color: new THREE.Color("#50C878"), rough: 0.55, metal: 0, coat: 0, irid: 0, env: 0.3, rim: new THREE.Color("#D1F2EB"), rimK: 0.85, shade: 1 },
  { color: new THREE.Color("#12332a"), rough: 0.15, metal: 0.1, coat: 1, irid: 0.25, env: 0.75, rim: new THREE.Color("#9fd9c4"), rimK: 0.8, shade: 0.35 },
  { color: new THREE.Color("#D1F2EB"), rough: 0.05, metal: 0.85, coat: 1, irid: 1, env: 0.92, rim: new THREE.Color("#ffffff"), rimK: 0.28, shade: 0 },
  { color: new THREE.Color("#0b0d0c"), rough: 0.5, metal: 0, coat: 0, irid: 0, env: 0.07, rim: new THREE.Color("#b9c4c0"), rimK: 0.8, shade: 0.3 },
  { color: new THREE.Color("#07150f"), rough: 0.26, metal: 0.1, coat: 1, irid: 0.1, env: 0.42, rim: new THREE.Color("#9fd9c4"), rimK: 0.22, shade: 0.12 },
];

export class Byte {
  root = new THREE.Group();
  private body = new THREE.Group();
  private antenna = new THREE.Group();
  private hands: THREE.Mesh[] = [];
  private eyes: THREE.Mesh[] = [];
  private face = new THREE.Group();
  mat: THREE.MeshPhysicalMaterial;
  private visor: THREE.MeshPhysicalMaterial;
  private eyeMat = new THREE.MeshBasicMaterial({ color: "#50C878" });
  u = { uRim: { value: new THREE.Color() }, uRimK: { value: 1 }, uShade: { value: 0 }, uWipe: { value: 99 }, uRimPow: { value: 3 }, uDuo: { value: 0 } };
  /** 0..1: how far the right hand has been swapped for the pointing glove, which hangs from its own rig. */
  glove = 0;
  /** 0..1: the relaxed left hand slips behind the head. */
  tuck = 0;
  /** Where the eyes look, -1..1 each way, and how much it counts. */
  gaze = { x: 0, y: 0, k: 0 };
  private skins: THREE.MeshPhysicalMaterial[] = [];
  private inject: (m: THREE.Material) => void;
  private ang = 0; private angV = 0; private lift = 0; private liftV = 0;
  private lastYaw = 0; private lastX = 0; private lastY = 0;
  private handPos = [new THREE.Vector3(-1.42, -0.55, 0.15), new THREE.Vector3(1.42, -0.55, 0.15)];
  private blink = 2;

  constructor(env: THREE.Texture) {
    const inject = this.inject = (m: THREE.Material) => {
      m.onBeforeCompile = (s) => {
        Object.assign(s.uniforms, this.u);
        s.vertexShader = s.vertexShader.replace("#include <common>", "#include <common>\nvarying float vWY;")
          .replace("#include <begin_vertex>", "#include <begin_vertex>\nvWY=(modelMatrix*vec4(position,1.)).y;");
        s.fragmentShader = s.fragmentShader
          .replace("#include <common>", "#include <common>\nvarying float vWY; uniform vec3 uRim; uniform float uRimK,uShade,uWipe,uRimPow,uDuo;")
          .replace("#include <clipping_planes_fragment>", "if(vWY>uWipe) discard;\n#include <clipping_planes_fragment>")
          .replace("#include <opaque_fragment>", /* glsl */ `
            float nv=clamp(dot(normalize(normal),normalize(vViewPosition)),0.,1.);
            float side=smoothstep(-.62,.80,normal.x+normal.y*.22);
            outgoingLight*=mix(1.,.05+.95*side,uShade);
            float fr=pow(1.-nv,uRimPow);
            outgoingLight+=uRim*uRimK*fr*mix(.45+.55*side,side,uShade);
            outgoingLight+=uRim*smoothstep(.05,.0,uWipe-vWY)*1.5;
            // Projects: emerald light from the left, mint from the right
            float lf=smoothstep(.02,.95,-normal.x*.92+normal.y*.30),rt=smoothstep(.10,1.,normal.x*.90+normal.y*.34);
            outgoingLight+=uDuo*(vec3(.080,.577,.188)*(pow(1.-nv,1.9)*lf*2.3+pow(1.-nv,6.)*.5)+vec3(.638,.888,.830)*pow(1.-nv,2.3)*rt*1.05);
            #include <opaque_fragment>`);
      };
    };
    this.mat = new THREE.MeshPhysicalMaterial({ envMap: env, iridescenceIOR: 1.6, clearcoatRoughness: 0.04 });
    this.visor = new THREE.MeshPhysicalMaterial({ color: "#020c08", roughness: 0.08, clearcoat: 1, clearcoatRoughness: 0.03, envMap: env, envMapIntensity: 0.55 });
    this.mat.iridescenceThicknessMinimum = 120; this.mat.iridescenceThicknessMaximum = 420;
    inject(this.mat); inject(this.visor);
    const add = (p: THREE.Object3D, g: THREE.BufferGeometry, m: THREE.Material) => { const o = new THREE.Mesh(g, m); p.add(o); return o; };
    add(this.body, headGeometry(), this.mat);
    add(this.face, padGeometry(0.81, 0.37, 0.24, 0, 0.04, -0.035, 0.115), this.visor);
    for (const s of [-1, 1]) {
      const e = add(this.face, new THREE.CapsuleGeometry(0.092, 0.15, 10, 28), this.eyeMat);
      e.position.set(s * 0.34, 0.06, surfaceZ(0.34, 0.06) + 0.078);
      e.rotation.y = s * 0.14; e.scale.z = 0.12;
      this.eyes.push(e);
    }
    this.body.add(this.face);
    this.antenna.position.y = 0.93;
    const c = new THREE.CatmullRomCurve3([new THREE.Vector3(0, -0.05, 0), new THREE.Vector3(0.02, 0.2, 0), new THREE.Vector3(0.09, 0.38, 0), new THREE.Vector3(0.22, 0.51, 0)]);
    add(this.antenna, new THREE.TubeGeometry(c, 48, 0.045, 18), this.mat);
    add(this.antenna, new THREE.SphereGeometry(0.15, 48, 36), this.mat).position.set(0.24, 0.55, 0);
    this.body.add(this.antenna);
    this.root.add(this.body);
    for (const s of [-1, 1]) {
      const h = add(this.root, new THREE.CapsuleGeometry(0.17, 0.2, 16, 36), this.mat);
      h.position.copy(this.handPos[s < 0 ? 0 : 1]); h.rotation.z = s * 0.45;
      this.hands.push(h);
    }
  }

  /** Another material under the same light, for the arm and the glove. */
  twin() {
    const m = new THREE.MeshPhysicalMaterial({ envMap: this.mat.envMap, iridescenceIOR: 1.6, clearcoatRoughness: 0.04 });
    m.iridescenceThicknessMinimum = 120; m.iridescenceThicknessMaximum = 420;
    m.transparent = S.reduced;
    this.inject(m); this.skins.push(m);
    return m;
  }
  /** A point on the head, in the world. Valid after pose(). */
  point(x: number, y: number, z: number, out: THREE.Vector3) { this.body.updateWorldMatrix(true, false); return out.set(x, y, z).applyMatrix4(this.body.matrixWorld); }
  /** The right hand's resting place, in the world. */
  rest(out: THREE.Vector3) { return out.copy(this.handPos[0]).multiplyScalar(this.root.scale.x).add(this.root.position); }
  blinkNow() { this.blink = 0; }

  /** 0 matte emerald, 1 dark gloss, 2 mint chrome, 3 matte black, 4 dark gloss with coloured rims (Projects) */
  look(v: number) {
    const i = Math.min(LOOKS.length - 2, Math.floor(clamp(v, 0, LOOKS.length - 1))), t = clamp(v - i), a = LOOKS[i], b = LOOKS[i + 1];
    for (const m of [this.mat, ...this.skins]) {
      m.color.lerpColors(a.color, b.color, t);
      m.roughness = mix(a.rough, b.rough, t); m.metalness = mix(a.metal, b.metal, t);
      m.clearcoat = Math.max(0.001, mix(a.coat, b.coat, t)); m.iridescence = Math.max(0.001, mix(a.irid, b.irid, t));
      m.clearcoatRoughness = mix(0.7, 0.04, clamp(m.clearcoat * 4)); // a coat of almost nothing must not leave one glaring pixel
      m.envMapIntensity = mix(a.env, b.env, t);
    }
    this.u.uDuo.value = clamp(v - 3);
    this.u.uRim.value.lerpColors(a.rim, b.rim, t); this.u.uRimK.value = mix(a.rimK, b.rimK, t); this.u.uShade.value = mix(a.shade, b.shade, t);
    this.u.uRimPow.value = mix(3, 4.2, clamp(v - 2));
    this.visor.envMapIntensity = mix(mix(0.55, 0.16, clamp(v - 2)), 0.4, clamp(v - 3));
  }

  pose(p: { x: number; y: number; z: number; s: number; yaw: number; pitch: number; roll: number; stretch: number; eye: number }) {
    const dt = S.dt, t = S.t;
    const bob = Math.sin((t * Math.PI * 2) / 3.6) * 0.036, sway = Math.sin((t * Math.PI * 2) / 5.3) * 0.03;
    const yaw = p.yaw + sway + S.px * 0.035;
    this.root.position.set(p.x, p.y + bob * p.s, p.z);
    this.root.scale.setScalar(Math.max(0.0001, p.s));
    this.body.rotation.set(p.pitch + S.py * 0.035, yaw, p.roll + sway * 0.5);
    const sq = 1 / Math.sqrt(p.stretch);
    this.body.scale.set(sq, p.stretch, sq);
    // antenna: a damped spring pushed by the head's own movement
    const inv = 1 / Math.max(dt, 0.004), k = Math.max(p.s, 0.2);
    const vx = clamp(((p.x - this.lastX) * inv) / k, -8, 8), vy = clamp(((p.y + bob * p.s - this.lastY) * inv) / k, -8, 8), vyaw = clamp((yaw - this.lastYaw) * inv, -8, 8);
    this.lastX = p.x; this.lastY = p.y + bob * p.s; this.lastYaw = yaw;
    this.angV += (-90 * this.ang - 7 * this.angV + vx * 9 + vyaw * 5) * dt; this.ang = clamp(this.ang + this.angV * dt, -0.7, 0.7);
    this.liftV += (-60 * this.lift - 8 * this.liftV - vy * 5) * dt; this.lift = clamp(this.lift + this.liftV * dt, -0.35, 0.35);
    this.antenna.rotation.set(this.lift * 0.5, 0, this.ang);
    // hands trail behind
    const c = Math.cos(yaw), s = Math.sin(yaw);
    for (const i of [0, 1]) {
      const sd = i ? 1 : -1, tx = sd * 1.42 * c + 0.15 * s, tz = -sd * 1.42 * s + 0.15 * c;
      const ty = -0.55 + Math.sin((t * Math.PI * 2) / 3.6 - 0.9 - i * 0.4) * 0.05 + this.lift * 0.6;
      const h = this.handPos[i], k = i ? this.tuck : 0;
      h.x = damp(h.x, tx * (1 - 0.62 * k) - vx * 0.035, 7, dt); h.y = damp(h.y, ty, 7, dt); h.z = damp(h.z, tz - 0.9 * k, 7, dt);
      this.hands[i].position.copy(h);
      this.hands[i].rotation.set(0, yaw, sd * 0.45 + this.ang * 0.4);
      if (!i) { this.hands[0].visible = this.glove < 0.98; this.hands[0].scale.setScalar(Math.max(0.001, 1 - this.glove)); }
    }
    // eyes: blink and follow the pointer a little
    this.blink -= dt;
    if (this.blink < -0.16) this.blink = 3 + Math.random() * 3;
    const open = this.blink < 0 ? Math.abs(this.blink + 0.08) / 0.08 : 1;
    this.eyes.forEach((e, i) => {
      e.scale.y = Math.max(0.08, open);
      const g = this.gaze, x = (i ? 0.34 : -0.34) + mix(S.px * 0.035, g.x * 0.13, g.k), y = 0.06 + mix(S.py * -0.025, g.y * 0.075, g.k);
      e.position.set(x, y, surfaceZ(x, y) + 0.078);
    });
    this.eyeMat.color.copy(PAL.emerald).multiplyScalar(p.eye);
  }
}
