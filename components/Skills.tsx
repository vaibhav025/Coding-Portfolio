"use client";
import { useEffect, useRef } from "react";
import { skills } from "@/content/site";
import { S } from "@/lib/stage";
import { useStore } from "@/lib/store";

export default function Skills() {
  const active = useStore((s) => s.skill), set = useStore((s) => s.set), list = useRef<HTMLUListElement>(null);
  const pick = (i: number) => { S.skill = i; set({ skill: i }); };
  useEffect(() => {
    // The category nearest the middle of the screen is lit
    let last = -1, raf = 0;
    const run = () => {
      raf = 0;
      let best = 0, d = 1e9;
      list.current?.querySelectorAll("li").forEach((li, i) => { const r = li.getBoundingClientRect(), k = Math.abs(r.top + r.height / 2 - innerHeight * (S.mobile ? 0.62 : 0.5)); if (k < d) { d = k; best = i; } });
      if (best !== last) { last = best; pick(best); }
    };
    const on = () => { if (!raf) raf = requestAnimationFrame(run); };
    addEventListener("scroll", on, { passive: true });
    return () => { removeEventListener("scroll", on); cancelAnimationFrame(raf); };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  return (
    <ul className="skills" ref={list}>
      {skills.map((s, i) => (
        <li key={s.name} className={i === active ? "on" : ""} onPointerEnter={(e) => e.pointerType === "mouse" && pick(i)}>
          <h3><button onFocus={() => pick(i)} onClick={() => pick(i)} aria-pressed={i === active}>{s.name}</button></h3>
          <p>{s.tools.join(", ")}</p>
        </li>
      ))}
    </ul>
  );
}
