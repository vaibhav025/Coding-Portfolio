"use client";
import { useEffect, useRef } from "react";
import { useStore } from "@/lib/store";
import { jumpTo } from "@/lib/jump";
import { S } from "@/lib/stage";
import { chips, sections, site } from "@/content/site";
import { decode } from "./Decode";
import { ByteIcon } from "./Icon";

export function Loader() {
  return <div id="loader" role="status" aria-label="Loading"><ByteIcon size={100} /></div>;
}
export function Bars() {
  const section = useStore((s) => s.section);
  return (
    <>
      <header className="bar top">
        <a href="#home" className="mark" onClick={(e) => { e.preventDefault(); jumpTo("home"); }} aria-label={`${site.name}, back to top`}>
          <span>{site.wordmark}</span><small>{site.tagline}</small>
        </a>
        <a href={site.resume} target="_blank" rel="noreferrer" className="cv">Résumé<b className="sr"> PDF (opens in a new tab)</b></a>
      </header>
      <div className="bar bottom">
        <nav aria-label="Sections">
          <ol className="dots">
            {sections.map((s, i) => (
              <li key={s.id}>
                <a href={`#${s.id}`} onClick={(e) => { e.preventDefault(); jumpTo(s.id); }} className={i === section ? "on" : i < section ? "past" : ""} aria-current={i === section ? "true" : undefined}>
                  <i /><span>{s.label}</span>
                </a>
              </li>
            ))}
          </ol>
        </nav>
        <p className="copy">{site.copyright}</p>
      </div>
      <div id="veil" aria-hidden="true" />
    </>
  );
}
/** The EXPLORE ring and the caption chips share one spot at the bottom of the stage. */
export function Caption() {
  const chip = useStore((s) => s.chip), entered = useStore((s) => s.entered), webgl = useStore((s) => s.webgl);
  const ref = useRef<HTMLSpanElement>(null);
  const text = chip === "gallery" ? chips.gallery : chip === "studio" ? chips.studio : "";
  useEffect(() => {
    if (!text || !ref.current) return;
    const t = decode(ref.current, text, 0.85, 0.18);
    return () => { t?.kill(); };
  }, [text]);
  if (webgl === false) return null;
  return (
    <div className="caption">
      <button className={`explore ${chip === "explore" && entered ? "show" : ""}`} tabIndex={chip === "explore" ? 0 : -1} onClick={() => {
        // go to the gallery's opening screen
        const y = S.h * 1.45; import("@/lib/jump").then(({ scroller }) => scroller.lenis ? scroller.lenis.scrollTo(y, { duration: 2.2 }) : window.scrollTo(0, y));
      }}>Explore<i aria-hidden="true" /></button>
      <p className={`chip ${text ? "show" : ""}`} aria-hidden="true"><span ref={ref} /></p>
    </div>
  );
}
