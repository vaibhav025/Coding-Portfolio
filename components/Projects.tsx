"use client";
import { useEffect, useRef } from "react";
import { headlines, projects, websites, type Project } from "@/content/site";
import { S, clamp } from "@/lib/stage";
import { useStore } from "@/lib/store";
import { scroller } from "@/lib/jump";
import { Arrow } from "./Icon";
import { Head } from "./Head";
import gsap from "gsap";

const hover = (id: string, v: number) => () => { S.hover[id] = v; };

export default function Projects() {
  const track = useRef<HTMLDivElement>(null), outer = useRef<HTMLDivElement>(null), bar = useRef<HTMLElement>(null), head = useRef<HTMLDivElement>(null);
  const set = useStore((s) => s.set);
  useEffect(() => {
    let x = 0;
    const tick = () => {
      if (!track.current || !outer.current) return;
      if (S.mobile || document.documentElement.classList.contains("no-webgl")) { track.current.style.transform = ""; return; }
      const r = outer.current.getBoundingClientRect(), p = clamp((S.top - r.top) / Math.max(1, r.height - S.stageH));
      // each poster rests for a moment before the next one arrives
      const n = projects.length - 1, v = p * n, i = Math.min(n - 1, Math.floor(v)), f = clamp((v - i - 0.2) / 0.6), e = f * f * (3 - 2 * f);
      x = i + e;
      S.travel = Math.sin(e * Math.PI); // the heading and Byte step aside while a poster passes
      if (head.current) head.current.style.opacity = String(clamp(1 - S.travel * 3));
      track.current.style.transform = `translate3d(${-x * 100}vw,0,0)`;
      if (bar.current) bar.current.style.transform = `scaleX(${(x + 1) / projects.length})`;
    };
    gsap.ticker.add(tick);
    return () => gsap.ticker.remove(tick);
  }, []);
  const focusSlide = (i: number) => (e: React.FocusEvent) => {
    if (S.mobile || !outer.current || !(e.target as HTMLElement).matches(":focus-visible")) return;
    const r = outer.current.getBoundingClientRect(), y = scrollY + r.top - S.top + (i / (projects.length - 1)) * (r.height - S.stageH);
    scroller.lenis ? scroller.lenis.scrollTo(y, { duration: 0.8 }) : scrollTo(0, y);
  };
  return (
    <section id="projects" className="night" aria-labelledby="h-projects">
      <div className="pin" ref={outer} style={{ "--n": projects.length } as React.CSSProperties}>
        <div className="stick">
          <div className="phead" ref={head}><Head id="projects" {...headlines.projects} /></div>
          <div className="ptrack" ref={track}>
            {projects.map((p, i) => (
              <article key={p.id} className="slide" onFocus={focusSlide(i)}>
                <div className="ptext">
                  <p className="eyebrow">{p.context}</p>
                  <h3>{p.name}</h3>
                  <p className="lead">{p.line}</p>
                  <p className="role">{p.role}</p>
                  <ul className="tags" aria-label="Main tools">{p.stack.slice(0, 5).map((t) => <li key={t}>{t}</li>)}</ul>
                  <div className="links">
                    <button className="pill" onClick={() => set({ project: p })} onPointerEnter={hover(`poster-${p.id}`, 1)} onPointerLeave={hover(`poster-${p.id}`, 0)} onFocus={hover(`poster-${p.id}`, 1)} onBlur={hover(`poster-${p.id}`, 0)}><span>See the project<b className="sr"> {p.name}</b></span><Arrow /></button>
                    <a className="ul" href={p.github} target="_blank" rel="noreferrer">Code<b className="sr"> for {p.name} (opens in a new tab)</b></a>
                  </div>
                </div>
                <div className="poster" data-track={`poster-${p.id}`} onClick={() => set({ project: p })} onPointerEnter={hover(`poster-${p.id}`, 1)} onPointerLeave={hover(`poster-${p.id}`, 0)} />
              </article>
            ))}
          </div>
          <div className="pbar" aria-hidden="true"><i ref={bar} /></div>
        </div>
      </div>
    </section>
  );
}

export function ProjectPanel() {
  const project = useStore((s) => s.project), set = useStore((s) => s.set), ref = useRef<HTMLDialogElement>(null);
  const keep = useRef<Project | null>(null);
  if (project) keep.current = project;
  const p = keep.current;
  useEffect(() => {
    const d = ref.current;
    if (!d) return;
    if (project && !d.open) { d.showModal(); d.scrollTop = 0; scroller.lenis?.stop(); document.documentElement.classList.add("locked"); }
  }, [project]);
  const closed = () => { scroller.lenis?.start(); document.documentElement.classList.remove("locked"); set({ project: null }); };
  return (
    <dialog ref={ref} className="panel" aria-labelledby="panel-title" data-lenis-prevent onClose={closed} onClick={(e) => { if (e.target === ref.current) ref.current?.close(); }}>
      {p && (
        <div className="panel-in">
          <button className="close" onClick={() => ref.current?.close()}>Close</button>
          <p className="eyebrow">{p.context}</p>
          <h2 id="panel-title">{p.name}</h2>
          <p className="lead">{p.line}</p>
          {websites.some((w) => w.id === p.id) && <img src={websites.find((w) => w.id === p.id)!.image} alt={`Screenshot of ${p.name}`} loading="lazy" />}
          <dl>
            <dt>My role</dt><dd>{p.role}</dd>
            <dt>What was built</dt><dd><ul>{p.built.map((b) => <li key={b}>{b}</li>)}</ul></dd>
            <dt>Stack</dt><dd>{p.stack.join(", ")}</dd>
          </dl>
          <a className="pill" href={p.github} target="_blank" rel="noreferrer"><span>View on GitHub<b className="sr"> (opens in a new tab)</b></span><Arrow /></a>
        </div>
      )}
    </dialog>
  );
}
