import * as THREE from "three";
import { S, clamp, mix } from "@/lib/stage";
import { PAL } from "./util";
import type { Byte } from "./byte";

// Byte's reaching arm: shoulder, elbow, wrist and a jointed index finger. The caller says where the fingertip must be
// and how the finger leans; everything else is solved backwards from the tip, so the tip is always exactly on target.
// Hand space: +Y along the finger, wrist at 0, fingertip at 1, the folded fingers towards -Z, thumb on -X.

/** One link along +Y. e0 and e1 round its two ends, in radii: 1 closes the end with a full dome. */
function link(r0: number, r1: number, len: number, e0 = 0.34, e1 = 0.34) {
  const p: THREE.Vector2[] = [new THREE.Vector2(0.0001, 0)], n = 8, a = r0 * e0, b = r1 * e1;
  for (let i = 0; i <= n; i++) { const t = (i / n) * Math.PI * 0.5; p.push(new THREE.Vector2(r0 - a + Math.sin(t) * a, a - Math.cos(t) * a)); }
  for (let i = 1; i < 6; i++) { const t = i / 6; p.push(new THREE.Vector2(mix(r0, r1, t) * (1 + 0.03 * Math.sin(t * Math.PI)), mix(a, len - b, t))); }
  for (let i = 0; i <= n; i++) { const t = (i / n) * Math.PI * 0.5; p.push(new THREE.Vector2(r1 - b + Math.cos(t) * b, len - b + Math.sin(t) * b)); }
  p.push(new THREE.Vector2(0.0001, len));
  return new THREE.LatheGeometry(p, 40);
}
/** Rounded box, the same family of shape as Byte's head. */
function pebble(x: number, y: number, z: number, taper: number) {
  const g = new THREE.SphereGeometry(1, 56, 40), p = g.attributes.position, f = (a: number, e: number) => Math.sign(a) * Math.pow(Math.abs(a), e);
  for (let i = 0; i < p.count; i++) { const Y = f(p.getY(i), 0.7), k = mix(taper, 1, Y * 0.5 + 0.5); p.setXYZ(i, f(p.getX(i), 0.66) * x * k, Y * y, f(p.getZ(i), 0.8) * z * mix(0.92, 1, Y * 0.5 + 0.5)); }
  g.computeVertexNormals();
  return g;
}
/** A thin band of light, set into the groove between two links. */
const band = (r: number, t: number) => new THREE.TorusGeometry(r, t, 10, 48).rotateX(Math.PI / 2);

const BASE = new THREE.Vector3(-0.112, 0.41, 0), LEN = [0.225, 0.188, 0.177], RAD = [0.071, 0.064, 0.057];
const BEADS = 8, UP = new THREE.Vector3(0, 1, 0), Q0 = new THREE.Quaternion();
type Joint = { j: THREE.Group; ring: THREE.Mesh };

export class Pointer {
  group = new THREE.Group();
  hand = new THREE.Group();
  /** The glow at the fingertip, brighter on a tap. */
  tipMat = new THREE.MeshBasicMaterial({ color: "#eafff4" });
  ringMat = new THREE.MeshBasicMaterial({ color: PAL.emerald.clone() });
  skin: THREE.MeshPhysicalMaterial;
  private index: Joint[] = []; private curls: Joint[][] = []; private thumb: Joint[] = [];
  private beads: THREE.InstancedMesh; private rings: THREE.InstancedMesh; private socket = new THREE.Group();
  private v = Array.from({ length: 12 }, () => new THREE.Vector3()); private m = new THREE.Matrix4(); private q = new THREE.Quaternion(); private sc = new THREE.Vector3();
  readonly wrist = new THREE.Vector3(); readonly elbow = new THREE.Vector3(); readonly tip = new THREE.Vector3();

  constructor(private byte: Byte) {
    this.tipMat.transparent = this.ringMat.transparent = S.reduced;
    const skin = this.skin = byte.twin(), add = (p: THREE.Object3D, g: THREE.BufferGeometry, m: THREE.Material = skin) => { const o = new THREE.Mesh(g, m); p.add(o); return o; };
    /** A chain of links. Every joint is a dark ball with a band of emerald light round it. */
    const finger = (at: THREE.Vector3, len: number[], rad: number[], lit: boolean) => {
      const root = new THREE.Group(); root.position.copy(at); this.hand.add(root);
      const joints: Joint[] = []; let parent: THREE.Object3D = root;
      len.forEach((l, i) => {
        const j = new THREE.Group(), last = i === len.length - 1, r = rad[i], r1 = rad[i + 1] ?? r * 0.88, gap = 0.011;
        if (i) j.position.y = len[i - 1];
        parent.add(j); parent = j;
        add(j, new THREE.SphereGeometry(r * 0.88, 28, 20));
        joints.push({ j, ring: add(j, band(r * 0.93, 0.0072), this.ringMat) });
        if (lit && last) { // the end of the finger glows
          const body = l * 0.5;
          add(j, link(r, r * 0.95, body - gap, 0.34, 0.2)).position.y = gap;
          add(j, link(r * 0.93, r * 0.84, l - body - 0.006, 0.2, 1), this.tipMat).position.y = body + 0.006;
        } else add(j, link(r, last ? r * 0.9 : r1, l - gap * 2, 0.34, last ? 1 : 0.34)).position.y = gap;
      });
      return joints;
    };
    // palm, with a raised plate on both sides, then the wrist and its cuff
    add(this.hand, pebble(0.205, 0.215, 0.112, 0.8)).position.set(0.02, 0.232, 0);
    for (const s of [-1, 1]) add(this.hand, pebble(0.112, 0.098, 0.045, 0.9)).position.set(0.022, 0.225, s * 0.082);
    add(this.hand, link(0.128, 0.142, 0.07, 0.3, 0.34)).position.y = -0.008;
    add(this.hand, band(0.1235, 0.0072), this.ringMat).position.y = -0.016;
    add(this.hand, link(0.106, 0.127, 0.088, 0.3, 0.3)).position.y = -0.11;
    this.index = finger(BASE, LEN, RAD, true);
    this.curls = [finger(new THREE.Vector3(0.035, 0.395, 0.012), [0.16, 0.156, 0.118], [0.081, 0.076, 0.069], false), finger(new THREE.Vector3(0.178, 0.352, 0.012), [0.145, 0.142, 0.108], [0.074, 0.07, 0.064], false)];
    this.thumb = finger(new THREE.Vector3(-0.14, 0.15, -0.02), [0.17, 0.15], [0.07, 0.063], false);
    this.group.add(this.hand);
    // arm: a row of beads with light between them, growing out of a socket under the head
    this.beads = new THREE.InstancedMesh(link(1, 1, 1, 0.3, 0.3).translate(0, -0.5, 0), skin, BEADS);
    this.rings = new THREE.InstancedMesh(band(0.95, 0.036), this.ringMat, BEADS);
    this.beads.frustumCulled = this.rings.frustumCulled = false;
    add(this.socket, link(1.42, 1.2, 0.62, 0.4, 0.5)).position.y = -0.35;
    add(this.socket, band(1.12, 0.06), this.ringMat).position.y = 0.3;
    this.group.add(this.beads, this.rings, this.socket);
  }

  /** Reduced motion only: the arm and hand fade instead of travelling. */
  fade(k: number) { this.skin.opacity = this.tipMat.opacity = this.ringMat.opacity = k; }

  /** Fingertip in hand space for a given bend, and the pose of every finger. `draw` > 0 draws the finger back. */
  private bend(draw: number) {
    const t = S.t, idle = Math.pow(Math.max(0, Math.sin(t * 0.73)), 14), b = 0.05 + 0.34 * clamp(draw) + 0.1 * idle, out = this.v[11].copy(BASE);
    let a = 0;
    [b * 0.8, b * 1.15, b * 0.95].forEach((f, i) => { this.index[i].j.rotation.x = -f; a += f; out.y += Math.cos(a) * LEN[i]; out.z -= Math.sin(a) * LEN[i]; });
    const c = 0.04 * Math.sin(t * 0.9) - 0.1 * idle + 0.12 * clamp(draw);
    this.curls.forEach((k, i) => { k[0].j.rotation.set(-(1.1 + i * 0.1 + c), 0, i ? -0.08 : -0.01); k[1].j.rotation.x = -(1.62 + c * 0.6); k[2].j.rotation.x = -(0.78 + c); });
    this.thumb[0].j.rotation.set(-0.18, 0.3, 0.86 + 0.05 * Math.sin(t * 0.8 + 1) - 0.1 * clamp(draw)); this.thumb[1].j.rotation.set(-0.2, 0, -0.42 - 0.1 * clamp(draw));
    // each band sits half way between the two links it joins
    for (const f of [this.index, this.thumb, ...this.curls]) for (const { j, ring } of f) ring.quaternion.copy(j.quaternion).invert().slerp(Q0, 0.5);
    return out;
  }

  /**
   * tip: where the fingertip goes. lean: the finger's tilt from straight up. deep: how far it points away from the viewer.
   * size: wrist to fingertip. arm: length of each half of the arm. on: 0..1 while the glove grows out of the small hand.
   * flip: -1 shows the palm side, with the thumb still on the left.
   */
  solve(o: { tip: THREE.Vector3; lean: number; deep: number; twist: number; flip: number; size: number; arm: number; bow: number[]; draw: number; on: number }) {
    const [d, X, Z, sh, dir, n, W, E, C1, C2, tan] = this.v, H = Math.max(0.0001, o.size);
    const local = this.bend(o.draw);
    d.set(Math.sin(o.lean) * Math.cos(o.deep), Math.cos(o.lean) * Math.cos(o.deep), -Math.sin(o.deep)).normalize();
    // hand axes: Y along the finger, Z towards the viewer, then a twist round the finger
    Z.set(0, 0, 1).addScaledVector(d, -d.z).normalize().applyAxisAngle(d, o.twist); X.crossVectors(d, Z);
    this.m.makeBasis(X, d, Z); this.hand.quaternion.setFromRotationMatrix(this.m); this.hand.scale.set(H, H, H * o.flip);
    this.tip.copy(o.tip).addScaledVector(d, -clamp(o.draw, -1, 1) * 0.085 * H);
    W.copy(local).multiply(this.hand.scale).applyQuaternion(this.hand.quaternion); W.subVectors(this.tip, W);
    this.hand.position.copy(W); this.wrist.copy(W);
    // two-bone IK from the shoulder, with the elbow hanging towards `bow`
    this.byte.point(-0.36, -0.86, 0.2, sh);
    const a = o.arm, full = dir.subVectors(W, sh).length() || 1e-4, c = clamp(full, a * 0.25, a * 1.985); dir.multiplyScalar(1 / full);
    n.fromArray(o.bow); n.addScaledVector(dir, -n.dot(dir)).normalize();
    const h = Math.sqrt(Math.max(0, a * a - (c * c) / 4));
    E.copy(sh).addScaledVector(dir, full / 2).addScaledVector(n, h); this.elbow.copy(E);
    // the arm itself is a smooth curve pulled through those joints, so it never kinks
    C1.copy(sh).lerp(E, 1.02); C2.copy(W).addScaledVector(d, -a * 0.95).lerp(E, 0.42);
    const s = this.byte.root.scale.x, rs = 0.172 * s, re = 0.092 * H, P = (t: number, out: THREE.Vector3) => { const u = 1 - t; return out.set(0, 0, 0).addScaledVector(sh, u * u * u).addScaledVector(C1, 3 * u * u * t).addScaledVector(C2, 3 * u * t * t).addScaledVector(W, t * t * t); };
    const p0 = this.v[5], p1 = this.v[4];
    // walk the curve once, so the beads can be spaced evenly along it whatever its shape
    const L = this.len, K = L.length - 1; L[0] = 0; P(0, p0);
    for (let i = 1; i <= K; i++) { P(i / K, p1); L[i] = L[i - 1] + p1.distanceTo(p0); p0.copy(p1); }
    const from = rs * 0.45, to = L[K] - 0.1 * H, step = (to - from) / BEADS;
    let j = 0;
    const param = (l: number) => { while (j < K - 1 && L[j + 1] < l) j++; while (j > 0 && L[j] > l) j--; return (j + clamp((l - L[j]) / Math.max(1e-6, L[j + 1] - L[j]))) / K; };
    const place = (m: THREE.InstancedMesh, i: number, l: number, r: number, y: number) => {
      const t = param(l); P(Math.max(0, t - 0.012), p0); P(Math.min(1, t + 0.012), p1); tan.subVectors(p1, p0).normalize(); this.q.setFromUnitVectors(UP, tan); P(t, p0);
      m.setMatrixAt(i, this.m.compose(p0, this.q, this.sc.set(r, y, r)));
    };
    const rad = (k: number) => mix(rs, re, k) * (1 + 0.12 * Math.exp(-Math.pow((k - 0.52) / 0.12, 2))) * o.on;
    for (let i = 0; i < BEADS; i++) {
      const r = rad((i + 0.5) / BEADS), r2 = rad((i + 1) / BEADS);
      place(this.beads, i, from + step * (i + 0.5), r, step * 0.95);
      place(this.rings, i, from + step * (i + 1), r2 * 0.98, r2);
    }
    this.beads.instanceMatrix.needsUpdate = this.rings.instanceMatrix.needsUpdate = true;
    P(0, p0); P(0.03, p1); tan.subVectors(p1, p0).normalize(); this.socket.quaternion.setFromUnitVectors(UP, tan); this.socket.position.copy(sh); this.socket.scale.setScalar(Math.max(0.0001, rs * o.on));
    return full / (a * 2);
  }
  private len = new Float32Array(33);
}
