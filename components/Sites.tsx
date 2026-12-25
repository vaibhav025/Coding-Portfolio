"use client";
import { headlines, websites, websitesNote } from "@/content/site";
import { S } from "@/lib/stage";
import { Head } from "./Head";
import { Arrow } from "./Icon";

export default function Sites() {
  return (
    <section id="websites" className="night" aria-labelledby="h-websites">
      <div className="wrap"><Head id="websites" {...headlines.websites} /><p className="note">{websitesNote}</p></div>
      <ul className="sites">
        {websites.map((w) => {
          const h = (v: number) => () => { S.hover[`site-${w.id}`] = v; };
          return (
            <li key={w.id} onPointerEnter={h(1)} onPointerLeave={h(0)} onFocus={h(1)} onBlur={h(0)}>
              <div className="screen" data-track={`site-${w.id}`} role="img" aria-label={`Screenshot of ${w.name}`} style={{ "--img": `url(${w.image})`, aspectRatio: w.shape } as React.CSSProperties} />
              <div className="stext">
                <h3>{w.name}</h3>
                <p className="lead">{w.line}</p>
                <p className="role">{w.role}</p>
                <ul className="tags" aria-label="Main tools">{w.tags.map((t) => <li key={t}>{t}</li>)}</ul>
                <div className="links">
                  {w.url && <a className="pill" href={w.url} target="_blank" rel="noreferrer"><span>Visit site<b className="sr"> {w.name} (opens in a new tab)</b></span><Arrow /></a>}
                  {w.code && <a className={w.url ? "ul" : "pill"} href={w.code} target="_blank" rel="noreferrer"><span>Code<b className="sr"> for {w.name} (opens in a new tab)</b></span>{!w.url && <Arrow />}</a>}
                </div>
              </div>
            </li>
          );
        })}
      </ul>
    </section>
  );
}
