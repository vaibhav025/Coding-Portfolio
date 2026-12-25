import * as THREE from "three";
import { S } from "@/lib/stage";
import { visH } from "./util";

/**
 * Design space of the Projects chapter: pixels of the 1900x992 design (or of the 390x440 phone picture).
 * Everything is placed in these pixels plus a depth, so the layout holds at every window size, and scrolling moves
 * only the frame and never the springs inside it.
 */
export const F = { u: 1, ox: 0, oy: 0 };
export const at = (x: number, y: number, z: number, out: THREE.Vector3) =>
  out.set(((F.ox + x * F.u) / S.w - 0.5) * visH(z) * S.aspect, (0.5 - (F.oy + y * F.u) / S.stageH) * visH(z), z);
/** A length in design pixels, as world units at depth z. */
export const px = (n: number, z: number) => ((n * F.u) / S.stageH) * visH(z);
/** World position back to design pixels. */
export const back = (v: THREE.Vector3) => ({ x: ((v.x / (visH(v.z) * S.aspect) + 0.5) * S.w - F.ox) / F.u, y: ((0.5 - v.y / visH(v.z)) * S.stageH - F.oy) / F.u });

/** Damped spring, stepped finely enough to stay stable on slow frames. */
export type Sp = { x: number; v: number };
export const sp = (x = 0): Sp => ({ x, v: 0 });
export function spring(s: Sp, to: number, w: number, z: number, dt: number) {
  const n = Math.max(1, Math.ceil(dt / 0.008)), h = dt / n;
  for (let i = 0; i < n; i++) { s.v += (w * w * (to - s.x) - 2 * z * w * s.v) * h; s.x += s.v * h; }
  return s.x;
}
