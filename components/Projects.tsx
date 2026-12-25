"use client";
import { useEffect, useRef } from "react";
import gsap from "gsap";
import { headlines, projects, websites } from "@/content/site";
import { S } from "@/lib/stage";
import { useStore } from "@/lib/store";
import { N, W, cancelHop, goStep, pick, press, read, snap, strike } from "@/lib/work";
import { Arrow } from "./Icon";
import Roll, { split } from "./Roll";
import TapCursor from "./TapCursor";

const Chevron = () => <svg width="20" height="20" viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M12.5 4 6.5 10l6 6" /></svg>;
const two = (n: number) => String(n).padStart(2, "0");
const Tick = () => <svg viewBox="0 0 22 22" aria-hidden="true"><circle cx="11" cy="11" r="10" /><path d="M6.6 11.3l3 2.9 5.7-6.1" pathLength={1} /></svg>;

const FLAT = { force3D: false }; // otherwise every moving letter becomes a picture layer of its own, a thousand redraws a second
/** The step change. Every tween starts from wherever the text is now, so it can be interrupted or reversed at any point. */
function makeSwap(root: HTMLElement) {
  const steps = [...root.querySelectorAll<HTMLElement>(".wstep")];
  let calls: gsap.core.Tween[] = [];
  const later = (t: number, f: () => void) => { calls.push(gsap.delayedCall(t, f)); };
  const parts = (el: HTMLElement) => ({
    title: el.querySelectorAll(".wt .c, .wnum .c"), text: el.querySelectorAll(".wd .c"), meta: el.querySelectorAll(".wm .c, .wctx"),
    list: el.querySelector(".wlist"), items: [...el.querySelectorAll(".wlist li")],
  });
  /** Four checks, one after the other. */
  const check = (el: HTMLElement, wait: number) => parts(el).items.forEach((li, k) => later(wait + k * 0.13, () => li.classList.add("on")));

  const enter = (el: HTMLElement, dir: number) => {
    const p = parts(el), fresh = !el.classList.contains("on") && !el.classList.contains("out");
    el.classList.remove("out"); el.classList.add("on");
    if (S.reduced) { gsap.fromTo(el, { opacity: 0 }, { opacity: 1, duration: 0.2, overwrite: true }); p.items.forEach((li) => li.classList.add("on")); return; }
    if (fresh) { gsap.set([p.title, p.text, p.meta], { yPercent: 64 * dir, opacity: 0 }); gsap.set(p.list, { opacity: 0 }); }
    const to = { yPercent: 0, opacity: 1, ease: "power3.out", overwrite: true, ...FLAT };
    gsap.to(p.title, { ...to, duration: 0.46, delay: 0.05, stagger: 0.015 });
    gsap.to(p.text, { ...to, duration: 0.42, delay: 0.08, stagger: { amount: 0.12 } });
    gsap.to(p.meta, { ...to, duration: 0.42, delay: 0.1, stagger: { amount: 0.18 } });
    gsap.to(p.list, { opacity: 1, duration: 0.25, delay: 0.13, overwrite: true });
    check(el, 0.42);
  };
  const leave = (el: HTMLElement, dir: number) => {
    if (!el.classList.contains("on") && !el.classList.contains("out")) return;
    const p = parts(el), to = { yPercent: -64 * dir, opacity: 0, ease: "power2.inOut", overwrite: true, ...FLAT };
    el.classList.remove("on"); el.classList.add("out");
    p.items.forEach((li) => li.classList.remove("on"));
    if (S.reduced) { el.classList.remove("out"); return; }
    gsap.to(p.title, { ...to, duration: 0.28, stagger: 0.012 });
    gsap.to(p.text, { ...to, duration: 0.24, delay: 0.02, stagger: { amount: 0.1 } });
    gsap.to(p.meta, { ...to, duration: 0.24, delay: 0.04, stagger: { amount: 0.12 } });
    gsap.to(p.list, { opacity: 0, duration: 0.18, delay: 0.05, overwrite: true });
    later(0.44, () => el.classList.remove("out"));
  };
  const stop = () => { calls.forEach((c) => c.kill()); calls = []; };
  return {
    steps, check, stop,
    show(i: number, dir: number) { split(root); stop(); steps.forEach((el, k) => (k === i ? enter(el, dir) : leave(el, dir))); },
    /** Put everything back to plain, readable text. */
    clear() { stop(); gsap.set(steps, { clearProps: "opacity" }); gsap.set(root.querySelectorAll(".c, .wctx, .wlist"), { clearProps: "all" }); steps.forEach((el) => el.classList.remove("on", "out")); },
  };
}

export default function Projects() {
  const root = useRef<HTMLElement>(null), pin = useRef<HTMLDivElement>(null), line = useRef<HTMLElement>(null), rail = useRef<HTMLOListElement>(null);
  const set = useStore((s) => s.set);

  useEffect(() => {
    const el = root.current!, swap = makeSwap(el), html = document.documentElement;
    const tinted = [...el.querySelectorAll<HTMLElement>(".wrail, .cur")]; // not the whole section: that would restyle every letter of every step while the colour fades
    const arrows = [...el.querySelectorAll<HTMLElement>(".wgo")], nums = [...rail.current!.querySelectorAll("button")], fills = nums.map((b) => b.querySelector<HTMLElement>("i i")!);
    let mobile: boolean | null = null, idle = 9, lastY = 0, dirty = false, plain = false, ready = false, down = true, over = false, listed = false, label = -1, x = -1, y = -1;

    const mark = (i: number) => {
      for (const e of tinted) e.style.setProperty("--acc", projects[i].accent);
      nums.forEach((b, k) => { b.classList.toggle("on", k === i); if (k === i) b.setAttribute("aria-current", "step"); else b.removeAttribute("aria-current"); });
      arrows.forEach((b, k) => b.setAttribute("aria-disabled", String(i === (k ? N - 1 : 0))));
      if (S.mobile) { const r = rail.current!, b = nums[i]; r.scrollTo({ left: b.offsetLeft - (r.clientWidth - b.offsetWidth) / 2, behavior: S.reduced ? "auto" : "smooth" }); }
    };
    const change = (i: number) => {
      W.dir = i > W.active ? 1 : -1; W.active = i; W.since = 0; W.hold = 0; W.hover = W.lock = -1;
      mark(i);
      if (S.mobile) slide(i); else swap.show(i, W.dir);
      strike(0.24);
    };
    /** Phones: the words of the next project come in from the side it lies on. */
    const slide = (i: number) => {
      swap.stop();
      swap.steps.forEach((s, k) => { s.classList.toggle("on", k === i); s.querySelectorAll(".wlist li").forEach((li) => li.classList.remove("on")); });
      gsap.fromTo(copy(i), { x: S.reduced ? 0 : 44 * W.dir, opacity: 0 }, { x: 0, opacity: 1, duration: S.reduced ? 0.2 : 0.42, ease: "power3.out", overwrite: true, clearProps: "transform,opacity" });
      listed = true; swap.check(swap.steps[i], 0.3);
    };
    const copy = (i: number) => swap.steps[i].querySelector(".wcopy")!;
    const layout = () => { // called when the page switches between the stacked and the pinned form
      if (mobile !== null) swap.clear(); // the first time there is nothing to clear
      mobile = S.mobile; W.seen = false; swap.steps.forEach((s) => s.classList.remove("on", "out"));
      if (!mobile) W.active = read(pin.current!);
      swap.steps[W.active].classList.add("on"); listed = false; W.want = -1;
      mark(W.active);
    };

    const tick = (_: number, ms: number) => {
      if (!pin.current || !html.classList.contains("live")) return; // before the first sign of a visitor nothing here has been laid out, and measuring would force it
      if (html.classList.contains("no-webgl")) { if (!plain) { plain = true; swap.clear(); } return; }
      if (mobile !== S.mobile) layout();
      const dt = Math.min(ms / 1000, 0.05);
      if (S.mobile) {
        const s = swap.steps[W.active], r = s.firstElementChild!.getBoundingClientRect(), near = Math.abs(r.top + r.height / 2 - S.top - S.stageH / 2);
        W.gap = near;
        if (!listed && s.querySelector(".wlist")!.getBoundingClientRect().top < S.h * 0.86) { listed = true; swap.check(s, 0.15); }
        if (W.want >= 0) { if (W.want !== W.active) { change(W.want); W.seen = true; } W.want = -1; }
        if (!W.seen && near < S.stageH * 0.3) { W.seen = true; strike(0.25); }
        return;
      }
      if (!ready && W.gap < S.h * 2.5) { ready = true; split(el); }
      const i = read(pin.current), near = W.gap < S.h * 0.3 && -W.gap < W.len + S.h * 0.3;
      if (i !== W.active) { change(i); W.seen = true; }
      else if (!W.seen && near) { W.seen = true; swap.check(swap.steps[i], 0.35); strike(0.35); }
      if (line.current) line.current.style.transform = `scaleX(${W.v / N})`;
      fills.forEach((f, k) => { f.style.transform = `scaleX(${Math.min(1, Math.max(0, W.v - k))})`; });

      // the mouse: which tile is under it, and is it on the 3D side
      const at = W.gap + S.top, top = Math.max(S.top, at), bottom = Math.min(S.h - S.bottom, at + W.len + S.stageH);
      const inside = x >= 0 && y > top && y < bottom && Math.abs(W.gap) < S.h * 4 && !html.classList.contains("locked");
      W.mx = inside ? x : -1; W.my = inside ? y : -1;
      const free = inside && !over;
      if (W.since > 0.42 || !free) W.hover = free ? pick(x, y) : -1; // tiles on the move do not count
      const say = W.rail >= 0 ? W.rail : W.hover < N ? W.hover : -1;
      if (say !== label) { nums.forEach((b, k) => b.classList.toggle("say", k === say)); label = say; }

      // soft snap, once a scroll the reader started has come to rest
      const sy = S.raw;
      if (Math.abs(sy - lastY) > 0.5) { idle = 0; down = sy > lastY; } else idle += dt;
      lastY = sy;
      if (dirty && idle > 0.17) { dirty = false; snap(down); }
    };
    const move = (e: PointerEvent) => {
      if (e.pointerType !== "mouse") { x = y = -1; W.mouse = false; return; }
      x = e.clientX; y = e.clientY; W.mouse = true;
      if (W.mx >= 0) { W.mx = x; W.my = y; } // the dot must not wait a frame
      over = !!(e.target as Element).closest?.("a,button,dialog,.bar");
    };
    const gone = () => { x = y = -1; };
    const click = (e: MouseEvent) => {
      if ((e.target as Element).closest?.("a,button,dialog,.bar") || Math.abs(W.gap) > W.len + S.h) return;
      const k = pick(e.clientX, e.clientY, W.mouse ? 1.06 : 1.3);
      if (k >= 0) press(k);
    };
    const input = () => { dirty = !S.mobile; cancelHop(); };
    const keys = (e: KeyboardEvent) => { if (/^(Arrow(Up|Down)|Page|Home|End| $)/.test(e.key)) input(); };
    // phones: a sideways swipe turns the page. The browser keeps the vertical ones for scrolling (touch-action in the CSS).
    const box = pin.current!, drag = { id: -1, x: 0, y: 0, dx: 0 };
    const grab = (e: PointerEvent) => { if (S.mobile && !plain && e.isPrimary && e.pointerType !== "mouse" && !(e.target as Element).closest(".wrail")) Object.assign(drag, { id: e.pointerId, x: e.clientX, y: e.clientY, dx: 0 }); };
    const pull = (e: PointerEvent) => {
      if (e.pointerId !== drag.id) return;
      const dx = e.clientX - drag.x; if (Math.abs(dx) < 10 || Math.abs(dx) < Math.abs(e.clientY - drag.y)) return;
      drag.dx = dx;
      const end = dx < 0 ? W.active === N - 1 : W.active === 0;
      gsap.set(copy(W.active), { x: dx * (end ? 0.12 : 0.4), opacity: 1 - Math.min(0.5, Math.abs(dx) / 400), overwrite: true });
    };
    const drop = (e: PointerEvent) => {
      if (e.pointerId !== drag.id) return;
      const { dx } = drag, to = W.active + (dx < 0 ? 1 : -1); drag.id = -1;
      if (!dx) return;
      gsap.to(copy(W.active), { x: 0, opacity: 1, duration: 0.35, ease: "power3.out", overwrite: true, clearProps: "transform,opacity" });
      if (e.type === "pointerup" && Math.abs(dx) > 44 && to >= 0 && to < N) goStep(to);
    };
    box.addEventListener("pointerdown", grab); box.addEventListener("pointermove", pull); box.addEventListener("pointerup", drop); box.addEventListener("pointercancel", drop);
    gsap.ticker.add(tick);
    window.addEventListener("pointermove", move, { passive: true });
    html.addEventListener("pointerleave", gone);
    window.addEventListener("click", click);
    window.addEventListener("wheel", input, { passive: true });
    window.addEventListener("touchstart", cancelHop, { passive: true });
    window.addEventListener("keydown", keys);
    return () => {
      gsap.ticker.remove(tick); swap.clear();
      box.removeEventListener("pointerdown", grab); box.removeEventListener("pointermove", pull); box.removeEventListener("pointerup", drop); box.removeEventListener("pointercancel", drop);
      window.removeEventListener("pointermove", move); html.removeEventListener("pointerleave", gone); window.removeEventListener("click", click);
      window.removeEventListener("wheel", input); window.removeEventListener("touchstart", cancelHop); window.removeEventListener("keydown", keys);
    };
  }, []);

  const point = (i: number) => () => { W.rail = i; };
  return (
    <section id="projects" className="night work" aria-labelledby="h-projects" ref={root} style={{ "--n": N, "--acc": projects[0].accent } as React.CSSProperties}>
      <h2 id="h-projects" className="sr">{headlines.projects.sans} {headlines.projects.serif}</h2>
      <div className="wpin" ref={pin}>
        <div className="wstick">
          <div className="wline" aria-hidden="true"><i ref={line} /></div>
          <div className="wstack">
            {projects.map((p, i) => (
              <article key={p.id} className={i ? "wstep" : "wstep on"} aria-labelledby={`w-${p.id}`} style={{ "--acc": p.accent } as React.CSSProperties}>
                <div className="wslot" data-track={`work-${p.id}`} aria-hidden="true" />
                <img className="wshot" src={websites.find((w) => w.id === p.id)?.image} alt={`Screenshot of ${p.name}`} loading="lazy" />
                <div className="wcopy">
                  <p className="weye"><span>{headlines.projects.eyebrow}</span> <span className="wnum"><b><Roll text={two(i + 1)} /></b> / {two(N)}</span> <span className="wctx">{p.context}</span></p>
                  <h3 className="wt" id={`w-${p.id}`}><Roll text={p.name} /></h3>
                  <p className="wd"><Roll text={p.line} by="word" /></p>
                  <ul className="wlist">{p.checks.map((c) => <li key={c}><Tick /><span>{c}</span></li>)}</ul>
                  <dl className="wm">
                    <div><dt>My role</dt><dd><Roll text={p.myRole} /></dd></div>
                    <div><dt>Built with</dt><dd><Roll text={p.builtWith} /></dd></div>
                  </dl>
                  <div className="links">
                    <button className="pill" onClick={() => set({ project: p })}><span>See the project<b className="sr"> {p.name}</b></span><Arrow /></button>
                    <a className="ul" href={p.github} target="_blank" rel="noreferrer">Code<b className="sr"> for {p.name} (opens in a new tab)</b></a>
                  </div>
                </div>
              </article>
            ))}
          </div>
          <nav className="wrail" aria-label="Projects">
            <button className="wgo" aria-label="Previous project" onClick={() => goStep(W.active - 1)}><Chevron /></button>
            <ol ref={rail}>
              {projects.map((p, i) => (
                <li key={p.id}>
                  <button aria-label={p.name} onClick={() => goStep(i)} onPointerEnter={point(i)} onPointerLeave={point(-1)} onFocus={(e) => { if (e.target.matches(":focus-visible")) W.rail = i; }} onBlur={point(-1)}>
                    <span>{p.name}</span><b aria-hidden="true">{two(i + 1)}</b><i aria-hidden="true"><i /></i>
                  </button>
                </li>
              ))}
            </ol>
            <button className="wgo next" aria-label="Next project" onClick={() => goStep(W.active + 1)}><Chevron /></button>
          </nav>
          <TapCursor />
        </div>
      </div>
    </section>
  );
}
