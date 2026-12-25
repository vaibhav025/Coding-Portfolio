"use client";
import { useEffect, useRef } from "react";
import gsap from "gsap";
import { S, damp } from "@/lib/stage";
import { N, TILES, W } from "@/lib/work";

/** How badly a w x h box centred on x, y covers something it should not. */
function clash(x: number, y: number, w: number, h: number, k: number) {
  const hit = (cx: number, cy: number, r: number) => Math.max(0, r + 10 - Math.hypot(Math.max(0, Math.abs(cx - x) - w / 2), Math.max(0, Math.abs(cy - y) - h / 2)));
  let bad = 8 * (Math.max(0, S.w * 0.385 - x + w / 2) + Math.max(0, x + w / 2 + 14 - S.w) + Math.max(0, S.top + 10 - y + h / 2) + Math.max(0, y + h / 2 + 10 - S.h + S.bottom));
  bad += 3 * hit(W.face.x, W.face.y, W.face.r);
  W.tiles.forEach((t, i) => { if (t.shown) bad += (i === k ? 0.6 : 1) * hit(t.x, t.y, t.r); });
  for (let i = 0; i <= 5; i++) { const q = i / 5; bad += 0.6 * hit(W.goal.x + (W.wrist.x - W.goal.x) * q, W.goal.y + (W.wrist.y - W.goal.y) * q, W.wrist.r * (q < 0.5 ? 0.45 : 1)); }
  return bad;
}
const SIDES = [[1, 0], [-1, 0], [0, -1], [0, 1]];

/** Dot, trailing ring that opens into "Tap" over a tile, and the tooltip. Mouse only, and only inside the Projects chapter. */
export default function TapCursor() {
  const box = useRef<HTMLDivElement>(null), dot = useRef<HTMLElement>(null), ring = useRef<HTMLElement>(null), tip = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const html = document.documentElement;
    let rx = 0, ry = 0, tx = 0, ty = 0, on = false, shown = -1, side = SIDES[0], age = 0, w = 0, h = 0;
    /** Centre of the tooltip on one side of the tile. */
    const spot = (s: number[], k: number, cx: number, cy: number) => {
      const t = W.tiles[k];
      if (s[0]) return [cx + s[0] * (60 + w / 2), cy - 4];
      return [Math.min(S.w - w / 2 - 16, Math.max(w / 2 + 16, (t.x + cx) / 2)), t.y + s[1] * (t.r * 1.08 + 14 + h / 2)];
    };
    const tick = (_: number, ms: number) => {
      const dt = Math.min(ms / 1000, 0.05), live = W.mouse && W.mx >= 0 && !S.mobile;
      if (live !== on) {
        on = live; html.classList.toggle("tapping", on); box.current?.classList.toggle("show", on);
        if (on) { rx = W.mx; ry = W.my; }
      }
      if (!on || !dot.current || !ring.current || !tip.current) return;
      const k = W.hover, el = tip.current;
      rx = damp(rx, W.mx, S.reduced ? 90 : 15, dt); ry = damp(ry, W.my, S.reduced ? 90 : 15, dt);
      dot.current.style.transform = `translate3d(${W.mx}px,${W.my}px,0)`;
      ring.current.style.transform = `translate3d(${rx}px,${ry}px,0)`;
      if (k !== shown) {
        shown = k; age = 0;
        box.current!.classList.toggle("tap", k >= 0); el.classList.remove("on");
        if (k >= 0) {
          const t = TILES[k], b = document.createElement("strong"), s = document.createElement("span");
          b.textContent = t.name; s.textContent = k === W.active && k < N ? "Open the project" : t.short;
          el.replaceChildren(b, s); w = el.offsetWidth; h = el.offsetHeight;
        }
      }
      if (k < 0) return;
      if (++age === 3) { // the scene has had a frame to say where the hand is going: take the side that covers the least
        let best = 1e9;
        SIDES.forEach((s, i) => { const [x, y] = spot(s, k, W.mx, W.my), bad = clash(x, y, w, h, k) + i * 5; if (bad < best) { best = bad; side = s; } });
        [tx, ty] = spot(side, k, rx, ry); tx -= side[0] * 16; ty -= side[1] * 12;
        el.classList.add("on");
      }
      const [x, y] = spot(side, k, rx, ry);
      tx = damp(tx, x, 13, dt); ty = damp(ty, y, 13, dt);
      el.style.transform = `translate3d(${tx - w / 2}px,${ty - h / 2}px,0)`;
    };
    gsap.ticker.add(tick);
    return () => { gsap.ticker.remove(tick); html.classList.remove("tapping"); };
  }, []);
  return (
    <div className="cur" ref={box} aria-hidden="true">
      <i className="cur-ring" ref={ring}><b>Tap</b></i><i className="cur-dot" ref={dot}><b /></i>
      <div className="cur-tip" ref={tip} />
    </div>
  );
}
