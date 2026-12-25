import { S, mix, smooth } from "@/lib/stage";
import { byteFit, narrow, track, visH } from "./util";

type P = { at: number; x: number; y: number; s: number; yaw: number; pitch?: number; roll?: number; z?: number; eye?: number; slot?: string };
// x and y are fractions of the stage, s is relative to the hero size
function keys(): P[] {
  const m = S.marks, h = S.h, phone = S.aspect < 0.95;
  const t = (id: string) => m[id]?.top ?? 0, e = (id: string) => t(id) + (m[id]?.height ?? 0);
  const b = t("spacer-b"), c = t("spacer-c");
  const k: P[] = [
    { at: 0, x: phone ? 0.5 : 0.48, y: phone ? 0.43 : 0.55, s: 1, yaw: -0.42, pitch: 0.03, roll: 0.02 },
    { at: 0.25 * h, x: phone ? 0.5 : 0.48, y: phone ? 0.44 : 0.545, s: 1.02, yaw: -0.42, pitch: 0.03, roll: 0.02 },
    { at: 0.8 * h, x: 0.477, y: 0.55, s: 1.04, yaw: 0.06, pitch: 0.03, roll: 0.05 },
    { at: 1.25 * h, x: 0.468, y: 0.545, s: 0.98, yaw: 0.27, pitch: 0.05, roll: 0.09 },
    { at: 1.75 * h, x: 0.468, y: 0.545, s: 0.98, yaw: 0.2, pitch: 0.05, roll: 0.07 },
  ];
  if (phone) k.push(
    { at: t("about") - 0.25 * h, x: 0.5, y: 0.2, s: 0.62, yaw: -0.2, slot: "about-slot" },
    { at: t("about") + 0.5 * h, x: 0.5, y: 0.2, s: 0.62, yaw: 0.25, slot: "about-slot" },
    { at: t("experience") - 0.2 * h, x: 0.5, y: -0.3, s: 0.4, yaw: 0.2 },
    { at: b - 0.4 * h, x: 0.5, y: -0.3, s: 0.4, yaw: -0.2 },
  );
  else k.push(
    { at: t("about") - 0.3 * h, x: 0.74, y: 0.55, s: 0.7, yaw: -0.5, roll: 0.03 },
    { at: t("about") + 0.2 * h, x: 0.745, y: 0.55, s: 0.7, yaw: -0.38 },
    { at: t("experience") + 0.1 * h, x: 0.785, y: 0.56, s: 0.55, yaw: -0.55, pitch: 0.08 },
    { at: e("experience") - 0.9 * h, x: 0.785, y: 0.53, s: 0.55, yaw: -0.45, pitch: -0.02 },
  );
  k.push(
    { at: b + 0.12 * h, x: 0.485, y: 0.55, s: 0.74, yaw: -0.3, roll: -0.05 },
    { at: b + 0.6 * h, x: 0.495, y: 0.585, s: 0.63, yaw: -0.4, roll: -0.02, eye: 1.7, z: 0 },
    { at: t("skills") - 0.95 * h, x: 0.495, y: 0.585, s: 0.63, yaw: -0.36, roll: -0.02, eye: 1.7 },
  );
  if (phone) k.push(
    { at: t("skills") - 0.35 * h, x: 0.86, y: 0.40, s: 0.26, yaw: -0.4, slot: "skills-slot", z: 0.5 },
    { at: t("skills") + 0.4 * h, x: 0.86, y: 0.40, s: 0.26, yaw: -0.4, slot: "skills-slot", z: 0.5 },
    { at: t("projects") - 0.3 * h, x: 0.9, y: -0.4, s: 0.2, yaw: -0.4 },
    { at: t("projects") + 0.1 * h, x: 0.9, y: -0.4, s: 0, yaw: -0.4 },
    { at: c - 0.75 * h, x: 0.5, y: 0.7, s: 0, yaw: 0 },
  );
  else k.push(
    { at: t("skills") - 0.25 * h, x: 0.93, y: 0.845, s: 0.25, yaw: -0.55, z: 0.7 },
    { at: e("skills") - 0.8 * h, x: 0.93, y: 0.845, s: 0.25, yaw: -0.55, z: 0.7 },
    { at: t("projects") + 0.1 * h, x: 0.945, y: 0.87, s: 0.19, yaw: -0.6, z: 0.7 },
    { at: e("projects") - 0.9 * h, x: 0.945, y: 0.87, s: 0.19, yaw: -0.45, z: 0.7 },
    { at: t("websites") - 0.55 * h, x: 0.945, y: 1.3, s: 0.19, yaw: -0.3, z: 0.7 },
    { at: t("websites") - 0.45 * h, x: 0.5, y: 1.3, s: 0.14, yaw: 0, z: 0.7 },
    { at: t("websites") - 0.1 * h, x: 0.555, y: 0.9, s: 0.12, yaw: 0, z: 0.7 },
    { at: e("websites") - 0.9 * h, x: 0.5, y: 0.9, s: 0.12, yaw: 0, z: 0.7 },
  );
  k.push(
    { at: c - 0.25 * h, x: 0.505, y: 0.58, s: 0.44, yaw: -0.4 },
    { at: c + 0.08 * h, x: 0.505, y: 0.58, s: 0.4, yaw: -0.42 },
    { at: c + 0.42 * h, x: 0.505, y: 0.55, s: 0.0, yaw: -0.5 },
  );
  return k;
}
const slotY = (p: P) => {
  if (!p.slot) return { x: (p.x - 0.5) * visH(0) * S.aspect, y: (0.5 - p.y) * visH(0) };
  const r = track(p.slot);
  return r ? { x: r.x + (p.x - 0.5) * r.w, y: r.y - (p.slot === "skills-slot" ? r.h * p.y : 0.1) } : { x: 0, y: visH(0) };
};
let cache: P[] = [], sig = "";
export function pose() {
  const s2 = `${S.w}x${S.h}|${S.marks.contact?.top}|${S.marks.about?.top}`;
  if (s2 !== sig) { sig = s2; cache = keys(); }
  const k = cache, y = S.y;
  let i = 0;
  while (i < k.length - 2 && y > k[i + 1].at) i++;
  const a = k[i], b = k[i + 1], t = smooth(y, a.at, b.at), A = slotY(a), B = slotY(b), f = byteFit(), z = mix(a.z ?? 0, b.z ?? 0, t);
  const persp = visH(z) / visH(0);
  const small = S.aspect < 0.95 ? 1 : narrow(0.75);
  return {
    x: mix(A.x, B.x, t) * persp, y: mix(A.y, B.y, t) * persp - (S.mobile ? 0 : S.travel * smooth(S.projects, 0.5, 1) * 1.1), z,
    s: mix(a.s, b.s, t) * f * persp * (y > 1.5 * S.h ? mix(1, small, 0.6) : 1),
    yaw: mix(a.yaw, b.yaw, t), pitch: mix(a.pitch ?? 0, b.pitch ?? 0, t), roll: mix(a.roll ?? 0, b.roll ?? 0, t),
    stretch: 1 + 0.065 * smooth(S.ab, 0, 0.3) * (1 - smooth(S.ab, 0.4, 0.8)), eye: mix(a.eye ?? 1.9, b.eye ?? 1.9, t),
  };
}
