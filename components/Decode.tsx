"use client";
import { useEffect, useRef } from "react";
import gsap from "gsap";
import { S } from "@/lib/stage";

const CH = "ABCDEFGHJKLMNPQRSTUVWXYZ0123456789";
/** Writes `text` left to right with three random characters at the leading edge. */
export function decode(el: HTMLElement, text: string, duration = 0.75, delay = 0) {
  if (S.reduced) { el.textContent = text; return null; }
  const o = { n: 0 };
  el.textContent = "";
  return gsap.to(o, {
    n: text.length + 3, duration, delay, ease: "power1.inOut",
    onUpdate() {
      const n = Math.floor(o.n), done = Math.max(0, n - 3);
      let s = text.slice(0, done);
      for (let i = done; i < Math.min(n, text.length); i++) s += text[i] === " " ? " " : CH[(Math.random() * CH.length) | 0];
      el.textContent = s;
    },
    onComplete() { el.textContent = text; },
  });
}

/** Text is always in the page; the animation is drawn over an invisible copy, so nothing shifts. */
export default function Decode({ text, className = "", delay = 0 }: { text: string; className?: string; delay?: number }) {
  const ref = useRef<HTMLSpanElement>(null);
  useEffect(() => {
    const el = ref.current!;
    if (S.reduced || document.documentElement.classList.contains("no-webgl") || matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    let tw: gsap.core.Tween | null = null, seen = false;
    const io = new IntersectionObserver(([e]) => {
      if (e.isIntersecting && !seen) { seen = true; el.classList.add("live"); tw = decode(el, text, 0.45, delay * 0.6); }
      else if (!e.isIntersecting && e.boundingClientRect.top > 0) { seen = false; tw?.kill(); el.textContent = ""; }
    }, { rootMargin: "0px 0px -5% 0px" });
    io.observe(el.parentElement!);
    return () => { io.disconnect(); tw?.kill(); el.textContent = text; };
  }, [text, delay]);
  return <span className={`decode ${className}`}><span className="ghost">{text}</span><span ref={ref} className="ink" aria-hidden="true">{text}</span></span>;
}
