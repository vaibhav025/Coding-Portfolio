"use client";
import { useEffect, useState } from "react";
import { experience } from "@/content/site";

/** The date in India, as YYYY-MM-DD: a time zone formatter would take a slow phone 45 ms to set up.
 * "incoming" before the start date, "present" until the end date, then neither. */
export default function Jobs() {
  const [now, setNow] = useState<string | null>(null);
  useEffect(() => setNow(new Date(Date.now() + 5.5 * 36e5).toISOString().slice(0, 10)), []);
  return (
    <ol className="jobs">
      <li className="rail" aria-hidden="true"><i data-draw /></li>
      {experience.map((j) => {
        const state = !now ? (j.start > "2026-12-31" ? "incoming" : "") : now < j.start ? "incoming" : j.end && now <= j.end ? "present" : "";
        return (
          <li key={j.org} data-reveal>
            <p className="when">{j.dates}</p>
            <h3>{j.org}</h3>
            <p className="lead">{j.role}{state && ` (${state})`}</p>
            {j.body && <p>{j.body}</p>}
          </li>
        );
      })}
    </ol>
  );
}
