"use client";
import { useEffect, useState } from "react";
import dynamic from "next/dynamic";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import Lenis from "lenis";
import { S, clamp, measure, windows } from "@/lib/stage";
import { useStore } from "@/lib/store";
import { W } from "@/lib/work";
import { jumpTo, scroller } from "@/lib/jump";
import { sections } from "@/content/site";

const Stage = dynamic(() => import("@/three/Stage"), { ssr: false });

function hasWebGL() {
  try { return !!document.createElement("canvas").getContext("webgl2"); } catch { return false; }
}

export default function Root() {
  const [mount, setMount] = useState(false);
  const { ready, entered, webgl, set } = useStore();

  useEffect(() => {
    gsap.registerPlugin(ScrollTrigger);
    const q = new URLSearchParams(location.search), html = document.documentElement;
    S.debug = q.has("debug");
    S.reduced = matchMedia("(prefers-reduced-motion: reduce)").matches;
    const nav = navigator as Navigator & { deviceMemory?: number };
    S.low = q.has("low") || matchMedia("(max-width: 767px), (pointer: coarse)").matches || (nav.deviceMemory ?? 8) < 4 || (nav.hardwareConcurrency ?? 8) < 4;
    const gl = !q.has("nogl") && hasWebGL();
    set({ webgl: gl });
    html.classList.toggle("no-webgl", !gl);
    html.classList.toggle("reduced", S.reduced);
    history.scrollRestoration = "manual";
    const hash = location.hash.slice(1), deep = sections.some((s) => s.id === hash && s.id !== "home");
    if (!deep) window.scrollTo(0, 0);
    measure();
    S.raw = S.y = window.scrollY;

    let lenis: Lenis | null = null;
    if (!S.reduced) {
      lenis = new Lenis({ lerp: 0.115, wheelMultiplier: 1, autoRaf: false, anchors: false });
      lenis.on("scroll", ScrollTrigger.update);
      scroller.lenis = lenis;
    }
    const read = (time: number) => { lenis?.raf(time * 1000); S.raw = window.scrollY; };
    gsap.ticker.add(read, false, true);
    gsap.ticker.lagSmoothing(500, 33);

    const fonts = ["700 100px Archivo", "400 56px 'Inter Tight'", "italic 400 56px Newsreader"].map((f) => document.fonts.load(f));
    Promise.race([Promise.all(fonts), new Promise((r) => setTimeout(r, 4000))]).then(() => {
      measure();
      if (gl) setMount(true); else set({ ready: true });
    });

    const remeasure = () => { measure(); ScrollTrigger.refresh(); };
    let timer = 0;
    const later = () => { clearTimeout(timer); timer = window.setTimeout(remeasure, 120); };
    // Phones resize the window when the address bar moves; only a new width matters there.
    let lastW = innerWidth;
    const onResize = () => { if (S.mobile && innerWidth === lastW) return; lastW = innerWidth; later(); };
    window.addEventListener("resize", onResize);
    const ro = new ResizeObserver(later);
    ro.observe(document.querySelector("main")!);
    const move = (e: PointerEvent) => { if (e.pointerType === "mouse") { S.tpx = (e.clientX / S.w) * 2 - 1; S.tpy = (e.clientY / S.h) * 2 - 1; } };
    window.addEventListener("pointermove", move, { passive: true });

    // Section dots and the caption chip change only a few times per visit.
    let sec = -1, chip = "";
    const watch = () => {
      const m = S.marks, y = S.raw + S.h * 0.45, st = useStore.getState();
      let i = 0;
      sections.forEach((s, k) => {
        const lead = s.id === "about" ? "spacer-a" : s.id === "skills" ? "spacer-b" : s.id === "achievements" ? "spacer-c" : s.id;
        const top = m[lead]?.top ?? 0;
        if (k && y >= top + (lead === "spacer-a" ? S.h * 0.65 : lead === "spacer-c" ? S.h * 0.95 : lead.startsWith("spacer") ? S.h * 0.35 : 0)) i = k;
      });
      const w = windows(), v = S.y, h = S.h;
      const c = v < 0.35 * h ? "explore"
        : v < (m.about?.top ?? 1e6) - 0.75 * h ? "gallery"
        : v > w.bc[0] + 0.55 * (w.bc[1] - w.bc[0]) && v < (m.skills?.top ?? 0) - 0.75 * h ? "studio" : "none";
      if (i !== sec || c !== chip) { sec = i; chip = c; st.set({ section: i, chip: c as typeof st.chip }); }
    };
    if (!gl) gsap.ticker.add(() => { S.y = S.raw; });
    gsap.ticker.add(watch);

    // Quiet entrances for text blocks, and the drawn lines
    const ctx = gsap.context(() => {
      if (!gl) return;
      gsap.to(".hero-text > *", { opacity: 0, ease: "none", scrollTrigger: { start: 0, end: () => S.h * 0.3, scrub: true } });
      if (S.reduced) return;
      gsap.utils.toArray<HTMLElement>("[data-reveal]").forEach((el) => {
        gsap.from(el, { y: 28, opacity: 0, duration: 0.9, ease: "power3.out", scrollTrigger: { trigger: el, start: "top 88%", toggleActions: "play none none reverse" } });
      });
      gsap.utils.toArray<HTMLElement>("[data-draw]").forEach((el) => {
        gsap.fromTo(el, { scaleY: 0 }, { scaleY: 1, ease: "none", scrollTrigger: { trigger: el, start: "top 75%", end: "bottom 60%", scrub: 0.8 } });
      });
    });
    if (S.debug) (window as unknown as Record<string, unknown>).__folio = { S, W, windows, measure, jump: (y: number) => { lenis?.scrollTo(y, { immediate: true, force: true }); window.scrollTo(0, y); S.raw = S.y = y; } };
    return () => {
      ctx.revert(); lenis?.destroy(); scroller.lenis = null; gsap.ticker.remove(read); gsap.ticker.remove(watch);
      window.removeEventListener("resize", onResize); window.removeEventListener("pointermove", move); ro.disconnect();
    };
  }, [set]);

  // The entrance: tiles burst, then the hero assembles itself.
  useEffect(() => {
    if (!ready || entered) return;
    const hash = location.hash.slice(1), deep = sections.some((s) => s.id === hash && s.id !== "home");
    const loader = document.getElementById("loader");
    const finish = () => { document.documentElement.classList.add("entered"); set({ entered: true }); };
    measure(); ScrollTrigger.refresh();
    if (deep || S.reduced || S.debug || !webgl || window.scrollY > S.h * 0.5) {
      S.intro = 1; S.shatter = 1;
      if (deep) { const el = document.getElementById(hash)!; const y = el.getBoundingClientRect().top + window.scrollY; scroller.lenis ? scroller.lenis.scrollTo(y, { immediate: true, force: true }) : window.scrollTo(0, y); S.raw = S.y = y; }
      loader?.classList.add("fade"); finish();
      return;
    }
    const tl = gsap.timeline();
    tl.set(loader, { autoAlpha: 0 }, 0.15)
      .to(S, { shatter: 1, duration: 1.15, ease: "power2.out" }, 0.2)
      .to(S, { intro: 1, duration: 1.5, ease: "none" }, 0.55)
      .add(finish, 1.15);
  }, [ready, entered, webgl, set]);

  return <div id="stage" aria-hidden="true">{mount && webgl && <Stage />}</div>;
}
export { jumpTo, clamp };
