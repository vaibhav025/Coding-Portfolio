"use client";
import { useEffect, useRef, useState, type ComponentType } from "react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import Lenis from "lenis";
import { S, clamp, measure, windows } from "@/lib/stage";
import { N, W } from "@/lib/work";
import { useStore } from "@/lib/store";
import { jumpTo, restY, scroller } from "@/lib/jump";
import { sections } from "@/content/site";
import desk from "@/assets/hero-desk.avif";
import mid from "@/assets/hero-mid.avif";
import phone from "@/assets/hero-phone.avif";

/** A machine that would have to draw the scene without a graphics chip gets the light page. Not every browser admits it through
 *  `failIfMajorPerformanceCaveat`, so the name of the renderer is checked too. */
function hasWebGL(force: boolean) {
  try {
    const gl = document.createElement("canvas").getContext("webgl2", { failIfMajorPerformanceCaveat: !force });
    const info = gl?.getExtension("WEBGL_debug_renderer_info"), name = gl && info ? String(gl.getParameter(info.UNMASKED_RENDERER_WEBGL)) : "";
    gl?.getExtension("WEBGL_lose_context")?.loseContext();
    return !!gl && (force || !/swiftshader|llvmpipe|softpipe|basic render/i.test(name));
  } catch { return false; }
}
const SIGNS = ["pointermove", "pointerdown", "touchstart", "wheel", "scroll", "keydown"] as const;

/** Takes the black screen away and lets the page scroll. */
const endIntro = () => { document.documentElement.classList.remove("intro"); scroller.lenis?.start(); };

export default function Root() {
  const [Stage, setStage] = useState<ComponentType | null>(null);
  const { ready, entered, skipped, webgl, set } = useStore(), bursting = useRef(false);

  useEffect(() => {
    gsap.registerPlugin(ScrollTrigger);
    const q = new URLSearchParams(location.search), html = document.documentElement;
    S.debug = q.has("debug");
    S.reduced = matchMedia("(prefers-reduced-motion: reduce)").matches;
    const nav = navigator as Navigator & { deviceMemory?: number };
    S.low = q.has("low") || matchMedia("(max-width: 767px), (pointer: coarse)").matches || (nav.deviceMemory ?? 8) < 4 || (nav.hardwareConcurrency ?? 8) < 4;
    html.classList.toggle("reduced", S.reduced);
    history.scrollRestoration = "manual";
    const hash = location.hash.slice(1), deep = sections.some((s) => s.id === hash && s.id !== "home");
    if (!deep) window.scrollTo(0, 0);

    let lenis: Lenis | null = null;
    if (!S.reduced) {
      lenis = new Lenis({ lerp: 0.115, wheelMultiplier: 1, autoRaf: false, anchors: false });
      lenis.on("scroll", ScrollTrigger.update);
      scroller.lenis = lenis;
      if (html.classList.contains("intro")) lenis.stop();
    }
    const read = (time: number) => {
      lenis?.raf(time * 1000); S.raw = window.scrollY;
      const st = useStore.getState();
      if (!st.ready || !st.webgl) S.y = S.raw; // the 3D world smooths it once it runs
    };
    gsap.ticker.lagSmoothing(500, 33);

    // Turning a phone or tablet changes the height of everything above the reader: remember the place, and go back to it.
    let place: { id: string; f: number; step: number } | null = null;
    const remember = () => {
      const m = S.marks, id = sections.map((s) => s.id).reverse().find((k) => m[k] && m[k].top <= S.raw + S.h * 0.4) ?? "home";
      return { id, f: m[id] ? Math.max(0, (S.raw - m[id].top) / m[id].height) : 0, step: W.active };
    };
    const remeasure = () => {
      const was = S.mobile, p = place; place = null;
      measure(); ScrollTrigger.refresh();
      const k = p && S.marks[p.id];
      if (!p || !k || !(was || S.mobile)) return;
      let y = k.top + p.f * k.height;
      if (S.mobile) W.active = p.step; // the pinned page may have read another step while the layout was changing
      if (p.id === "projects" && !html.classList.contains("no-webgl")) y = k.top - S.top + (S.mobile ? 0 : ((p.step + 0.5) / N) * (k.height - S.stageH)); // the start of the same project
      lenis?.resize();
      if (lenis) lenis.scrollTo(y, { immediate: true, force: true }); else window.scrollTo(0, y);
      S.raw = S.y = y;
    };
    /** The light page: the hero stays a picture, and every section gets a plain background. */
    const light = () => {
      const near = sections.map((s) => document.getElementById(s.id)!).reverse().find((e) => e.getBoundingClientRect().top < innerHeight * 0.5), was = near?.getBoundingClientRect().top ?? 0;
      set({ webgl: false, ready: true }); html.classList.add("no-webgl");
      if (near && window.scrollY > 0) window.scrollBy(0, near.getBoundingClientRect().top - was); // some spaces have closed up: stay with the same section
      remeasure();
    };
    // Quiet entrances for text blocks, and the drawn lines. Set up with the first sign of a visitor: nothing moves before that.
    let ctx: gsap.Context | null = null;
    const entrances = () => { ctx = gsap.context(() => {
      gsap.to(".hero-text > *", { opacity: 0, ease: "none", scrollTrigger: { start: 0, end: () => S.h * 0.3, scrub: true } });
      if (S.reduced) return;
      gsap.utils.toArray<HTMLElement>("[data-reveal]").forEach((el) => {
        gsap.from(el, { y: 28, opacity: 0, duration: 0.9, ease: "power3.out", scrollTrigger: { trigger: el, start: "top 88%", toggleActions: "play none none reverse" } });
      });
      gsap.utils.toArray<HTMLElement>("[data-draw]").forEach((el) => {
        gsap.fromTo(el, { scaleY: 0 }, { scaleY: 1, ease: "none", scrollTrigger: { trigger: el, start: "top 75%", end: "bottom 60%", scrub: 0.8 } });
      });
    }); };
    // The page is complete and readable without the 3D world, which is large. So that is fetched and built at the first
    // sign of a visitor, or a few seconds after loading for someone who only looks. The hero is a picture of itself until then.
    // With the intro it starts as soon as Byte is drawn, so the drawing itself stays smooth.
    let gone = false, begun = false, wait = 0, late = 0;
    const intro = html.classList.contains("intro");
    const start = async () => {
      if (!(!q.has("nogl") && hasWebGL(q.has("gl") || S.debug))) { light(); return; }
      set({ webgl: true, progress: 0.3 });
      const fonts = ["700 100px Archivo", "400 56px 'Inter Tight'", "italic 400 56px Newsreader"].map((f) => document.fonts.load(f));
      try {
        const [stage] = await Promise.all([import("@/three/Stage"), Promise.race([Promise.all(fonts), new Promise((r) => setTimeout(r, 4000))])]);
        if (gone) return;
        measure(); set({ progress: 0.7 }); setStage(() => stage.default);
      } catch { if (!gone) light(); }
    };
    const boot = () => {
      if (begun) return;
      begun = true; clearTimeout(wait); html.classList.add("live");
      measure(); S.raw = S.y = window.scrollY; gsap.ticker.add(read, false, true); // reading positions earlier would only slow the first load
      SIGNS.forEach((e) => window.removeEventListener(e, boot));
      setTimeout(() => { if (!gone) { entrances(); start(); } }, 0); // let the visitor's own action through first
    };
    if (intro) {
      wait = window.setTimeout(boot, Math.max(0, 1300 - performance.now()));
      late = window.setTimeout(() => { if (!useStore.getState().ready) set({ skipped: true }); }, Math.max(0, 9000 - performance.now())); // a slow connection: show the page, the 3D world joins later
    }
    const arm = () => { wait = window.setTimeout(boot, 4000); };
    if (S.debug || deep || q.has("nogl")) boot();
    else if (!intro) {
      requestAnimationFrame(() => requestAnimationFrame(() => { if (!begun && !gone) SIGNS.forEach((e) => window.addEventListener(e, boot, { passive: true })); })); // not on our own scroll to the top
      if (document.readyState === "complete") arm(); else window.addEventListener("load", arm, { once: true });
    }
    const lost = () => light();
    window.addEventListener("stage-lost", lost);
    let timer = 0;
    const later = () => { if (!begun) return; clearTimeout(timer); timer = window.setTimeout(remeasure, 120); };
    // Phones resize the window when the address bar moves; only a new width matters there.
    let lastW = innerWidth;
    const onResize = () => { if (S.mobile && innerWidth === lastW) return; lastW = innerWidth; if (begun) place ??= remember(); later(); };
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
        const top = m[lead]?.top ?? 1e9;
        if (k && y >= top + (lead === "spacer-a" ? S.h * 0.65 : lead === "spacer-c" ? S.h * 0.95 : lead.startsWith("spacer") ? S.h * 0.35 : 0)) i = k;
      });
      const w = windows(), v = S.y, h = S.h;
      const c = v < 0.35 * h ? "explore"
        : v < (m.about?.top ?? 1e6) - 0.75 * h ? "gallery"
        : v > w.bc[0] + 0.55 * (w.bc[1] - w.bc[0]) && v < (m.skills?.top ?? 0) - 0.75 * h ? "studio" : "none";
      if (i !== sec || c !== chip) { sec = i; chip = c; st.set({ section: i, chip: c as typeof st.chip }); }
    };
    gsap.ticker.add(watch);

    if (S.debug) (window as unknown as Record<string, unknown>).__folio = { S, W, windows, measure, jump: (y: number) => { lenis?.scrollTo(y, { immediate: true, force: true }); window.scrollTo(0, y); S.raw = S.y = y; } };
    return () => {
      gone = true; clearTimeout(wait); clearTimeout(late); window.removeEventListener("load", arm); window.removeEventListener("stage-lost", lost); SIGNS.forEach((e) => window.removeEventListener(e, boot));
      ctx?.revert(); lenis?.destroy(); scroller.lenis = null; gsap.ticker.remove(read); gsap.ticker.remove(watch);
      window.removeEventListener("resize", onResize); window.removeEventListener("pointermove", move); ro.disconnect();
    };
  }, [set]);

  // Skip intro: the page is there at once, with the picture of the hero until the 3D world is ready.
  useEffect(() => {
    if (!skipped || bursting.current) return;
    document.getElementById("intro")?.classList.add("fade"); endIntro();
  }, [skipped]);

  // The entrance: the black screen with Byte on it breaks into tiles, and behind it the hero assembles itself.
  useEffect(() => {
    if (!ready || entered || bursting.current) return;
    const html = document.documentElement, hash = location.hash.slice(1), deep = sections.some((s) => s.id === hash && s.id !== "home");
    const poster = document.getElementById("poster"), intro = document.getElementById("intro");
    const finish = () => { html.classList.add("entered"); set({ entered: true }); };
    measure(); ScrollTrigger.refresh();
    if (!html.classList.contains("intro") || !webgl) {
      S.intro = 1; S.shatter = 1;
      if (deep) { const y = restY(hash); scroller.lenis ? scroller.lenis.scrollTo(y, { immediate: true, force: true }) : window.scrollTo(0, y); S.raw = S.y = y; }
      if (webgl) poster?.classList.add("fade");
      finish();
      if (!html.classList.contains("intro")) return;
      setTimeout(() => set({ skipped: true }), Math.max(0, 1900 - performance.now())); // the light page: let Byte finish
      return;
    }
    set({ progress: 1 });
    const t = setTimeout(() => {
      bursting.current = true; intro?.classList.add("go");
      gsap.timeline()
        .add(() => { endIntro(); if (poster) poster.style.display = "none"; }, 0.3) // the tiles behind it look the same by now
        .to(S, { shatter: 1, duration: 1.15, ease: "power2.out" }, 0.35)
        .to(S, { intro: 1, duration: 1.5, ease: "none" }, 0.7)
        .add(finish, 1.3);
    }, Math.max(350, 1900 - performance.now()));
    return () => clearTimeout(t);
  }, [ready, entered, skipped, webgl, set]);

  return (
    <div id="stage" aria-hidden="true">
      {Stage && webgl && <Stage />}
      <picture id="poster">
        <source media="(max-width: 1023px) and (orientation: portrait)" srcSet={phone.src} width={phone.width} height={phone.height} />
        <source media="(max-aspect-ratio: 33/20)" srcSet={mid.src} width={mid.width} height={mid.height} />
        <img src={desk.src} width={desk.width} height={desk.height} alt="" fetchPriority="high" />
      </picture>
    </div>
  );
}
export { jumpTo, clamp };
