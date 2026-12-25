"use client";
import { useEffect } from "react";
import { useStore } from "@/lib/store";
import { BYTE_EYES, BYTE_LINES } from "@/lib/byte-icon";

/** The opening: Byte draws himself on black while the 3D world loads. Shown only while <html> has the class `intro`; Root.tsx ends it. */
export default function Intro() {
  const skipped = useStore((s) => s.skipped), progress = useStore((s) => s.progress), set = useStore((s) => s.set);
  useEffect(() => {
    const key = (e: KeyboardEvent) => { if (e.key === "Escape" && document.documentElement.classList.contains("intro")) set({ skipped: true }); };
    window.addEventListener("keydown", key);
    return () => window.removeEventListener("keydown", key);
  }, [set]);
  return (
    <div id="intro">
      <svg width="100" height="100" viewBox="0 0 100 100" fill="none" stroke="currentColor" strokeWidth="1.9" aria-hidden="true">
        {BYTE_LINES.map((d) => <path key={d} d={d} pathLength={1} />)}
        <g className="eyes" fill="currentColor" stroke="none">{BYTE_EYES.map((x) => <rect key={x} x={x} y={57} width={5.4} height={10} rx={2.7} />)}</g>
      </svg>
      <div className="intro-low">
        <i aria-hidden="true"><b style={{ transform: `scaleX(${progress})` }} /></i>
        <button onClick={() => set({ skipped: true })} disabled={skipped}>Skip intro</button>
      </div>
    </div>
  );
}
