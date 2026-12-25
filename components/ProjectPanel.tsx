"use client";
import { useEffect, useRef } from "react";
import { websites, type Project } from "@/content/site";
import { useStore } from "@/lib/store";
import { scroller } from "@/lib/jump";
import { Arrow } from "./Icon";

/** The full story of one project, in a dialog on the right. */
export default function ProjectPanel() {
  const project = useStore((s) => s.project), set = useStore((s) => s.set), ref = useRef<HTMLDialogElement>(null);
  const keep = useRef<Project | null>(null);
  if (project) keep.current = project;
  const p = keep.current, shot = websites.find((w) => w.id === p?.id);
  useEffect(() => {
    const d = ref.current;
    if (!d) return;
    if (project && !d.open) { d.showModal(); d.scrollTop = 0; scroller.lenis?.stop(); document.documentElement.classList.add("locked"); }
  }, [project]);
  const closed = () => { scroller.lenis?.start(); document.documentElement.classList.remove("locked"); set({ project: null }); };
  return (
    <dialog ref={ref} className="panel" aria-labelledby="panel-title" data-lenis-prevent onClose={closed} onClick={(e) => { if (e.target === ref.current) ref.current?.close(); }}>
      {p && (
        <>
          <div className="panel-bar"><button className="close" onClick={() => ref.current?.close()}>Close</button></div>
          <div className="panel-in">
            <p className="eyebrow">{p.context}</p>
            <h2 id="panel-title">{p.name}</h2>
            <p className="lead">{p.line}</p>
            {shot && <img src={shot.image} alt={`Screenshot of ${p.name}`} loading="lazy" />}
            <dl>
              <dt>My role</dt><dd>{p.role}</dd>
              <dt>What the team built</dt><dd><ul>{p.built.map((b) => <li key={b}>{b}</li>)}</ul></dd>
              <dt>Stack</dt><dd>{p.stack.join(", ")}</dd>
            </dl>
            <a className="pill" href={p.github} target="_blank" rel="noreferrer"><span>View on GitHub<b className="sr"> (opens in a new tab)</b></span><Arrow /></a>
          </div>
        </>
      )}
    </dialog>
  );
}
