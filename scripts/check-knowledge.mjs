// npm run knowledge   checks what Byte is allowed to know, and lists every open TODO
import fs from "node:fs"; import path from "node:path";
const HEADINGS = ["One line", "Problem", "Users", "My role", "Team", "What I built", "What others built", "Tech and why", "How it works", "Hardest problem", "Result", "What I would improve", "Links"];
const TOPICS = ["about", "education", "skills", "experience", "achievements", "leadership", "contact", "faq"];
const NEVER = [
  [/(?:\+?91[\s-]?)?\b[6-9]\d{4}[\s-]?\d{5}\b/, "looks like a phone number"],
  [/\b(re_|gsk_|sk-|ghp_|AIza)[\w-]{16,}|PRIVATE KEY/, "looks like a key"],
  [/date of birth|\bborn on\b|home address/i, "private detail"], [/capacity connect|video edit/i, "left out on purpose"],
];
/** Returns { problems, todos } for one file. */
export function inspect(name, raw) {
  const problems = [], todos = [], m = raw.replace(/\r/g, "").match(/^---\n([\s\S]*?)\n---\n([\s\S]*)$/);
  if (!m) return { problems: ["no front matter"], todos };
  const meta = Object.fromEntries(m[1].split("\n").map((l) => [l.slice(0, l.indexOf(":")).trim(), l.slice(l.indexOf(":") + 1).trim()]));
  for (const k of ["title", "url", "updated"]) if (!meta[k]) problems.push(`front matter has no ${k}`);
  if (meta.updated && !/^\d{4}-\d\d-\d\d$/.test(meta.updated)) problems.push("updated is not a date like 2026-12-25");
  const sections = m[2].split(/^## /m).slice(1).map((s) => { const [h, ...b] = s.split("\n"); return { h: h.trim(), b: b.join("\n").trim() }; });
  if (!sections.length) problems.push("no sections");
  const seen = new Set();
  for (const { h, b } of sections) { if (!b) problems.push(`"${h}" is empty`); if (seen.has(h)) problems.push(`"${h}" appears twice`); seen.add(h); for (const l of b.split("\n")) if (/TODO/.test(l)) l.startsWith("TODO: ") ? todos.push(`${h}: ${l.slice(6)}`) : problems.push(`a TODO must be a line of its own: ${l}`); }
  if (name.startsWith("projects/")) for (const h of HEADINGS) if (!seen.has(h)) problems.push(`heading "${h}" is missing`);
  for (const [re, why] of NEVER) { const hit = raw.match(re); if (hit) problems.push(`${why}: ${hit[0].slice(0, 12)}…`); }
  return { problems, todos };
}
if (process.argv[1]?.endsWith("check-knowledge.mjs")) {
  const files = fs.readdirSync("knowledge", { recursive: true }).map((f) => f.split(path.sep).join("/")).filter((f) => f.endsWith(".md")).sort();
  let bad = 0, open = 0;
  for (const t of TOPICS) if (!files.includes(`${t}.md`)) { bad++; console.log(`FAIL ${t}.md is missing`); }
  for (const f of files) { const { problems, todos } = inspect(f, fs.readFileSync(`knowledge/${f}`, "utf8")); bad += problems.length; open += todos.length; console.log(`${problems.length ? "FAIL" : "PASS"} ${f}`); problems.forEach((p) => console.log(`     ${p}`)); todos.forEach((t) => console.log(`     TODO ${t}`)); }
  console.log(`\n${files.length} files, ${bad} problems, ${open} TODOs`); process.exit(bad ? 1 : 0);
}
