// node scripts/make-resume.mjs  writes public/Vaibhav-Singla-Resume.pdf from content/site.ts
import { chromium } from "playwright";
import { readFileSync } from "node:fs";
import { site, experience, projects, skills, achievements, education, leadership } from "../content/site.ts";
// A résumé is written more formally than the site, so these three lines are its own.
const summary = "Information Technology undergraduate building AI-powered web applications with TypeScript, React, Next.js and LLM APIs. 2x hackathon winner and 7x finalist. Looking for AI/ML and software development internships.";
const jobs = { "Free Toyam": "Building automation pipelines and internal AI/ML-driven workflows to streamline recurring operational tasks." };
const lines = { rosetta: "AI commit explainer for cross-functional teams." };
const font = (f) => `url(data:font/woff2;base64,${readFileSync(`public/fonts/${f}.woff2`).toString("base64")})`;
const link = (u) => `<a href="${u}">${u.replace(/^https:\/\/(www\.)?/, "")}</a>`;
const item = (t, r, s, b = []) => `<div class="i"><div class="h"><b>${t}</b><span>${r}</span></div>${s ? `<p>${s}</p>` : ""}${b.length ? `<ul>${b.map((x) => `<li>${x}</li>`).join("")}</ul>` : ""}</div>`;
const html = `<!doctype html><html lang="en"><title>${site.name}, résumé</title><style>
@font-face{font-family:Inter;src:${font("inter")};font-weight:400 600}@font-face{font-family:"Inter Tight";src:${font("inter-tight")};font-weight:400 800}
@page{size:A4;margin:9mm 14mm}*{box-sizing:border-box;margin:0;padding:0}body{font:400 8.4pt/1.36 Inter;color:#13241d}a{color:#0B6E4F;text-decoration:none}
h1{font:600 24pt/1 "Inter Tight";letter-spacing:-.03em;color:#013220}.sub{margin:5pt 0 3pt;font-size:10pt;color:#0B6E4F}.c{display:flex;flex-wrap:wrap;gap:2pt 12pt}
h2{font:600 9.5pt/1 "Inter Tight";color:#0B6E4F;border-top:.6pt solid #b7d3c8;padding-top:6pt;margin:9pt 0 5pt}.i{margin-bottom:5.5pt;break-inside:avoid}.h{display:flex;justify-content:space-between;gap:12pt}b{font-weight:600;color:#013220}ul{padding-left:11pt}li{margin-top:1pt}.k{display:grid;grid-template-columns:118pt 1fr;gap:2pt}
</style><h1>${site.name}</h1><p class="sub">${site.tagline}</p><p class="c"><span>${site.location}</span><a href="mailto:${site.email}">${site.email}</a>${link(site.linkedin)}${link(site.github)}</p>
<h2>Summary</h2><p>${summary}</p>
<h2>Experience</h2>${experience.map((j) => item(`${j.role}, ${j.org}${j.start > new Date().toISOString().slice(0, 10) ? " (incoming)" : ""}`, j.dates, "", j.body ? [jobs[j.org] ?? j.body] : [])).join("")}
<h2>Projects</h2>${projects.map((p) => item(p.name, link(p.github), `${lines[p.id] ?? p.line} ${p.role}. ${p.context}.`, [...p.built.slice(0, 3), `Stack: ${p.stack.join(", ")}`])).join("")}
<h2>Skills</h2><div class="k">${skills.map((s) => `<b>${s.name}</b><span>${s.tools.join(", ")}</span>`).join("")}</div>
<h2>Education</h2>${education.map((e) => item(e.title, "", e.note)).join("")}
<h2>Achievements and leadership</h2><ul>${[...achievements, ...leadership].map((a) => `<li><b>${a.title}</b>. ${a.note}</li>`).join("")}</ul></html>`;
const b = await chromium.launch({ channel: "chrome" }), p = await b.newPage();
await p.setContent(html); await p.evaluate(() => document.fonts.ready);
await p.pdf({ path: "public/Vaibhav-Singla-Resume.pdf", preferCSSPageSize: true, printBackground: true, tagged: true });
await b.close();
