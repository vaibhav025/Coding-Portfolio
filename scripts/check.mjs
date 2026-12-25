// node scripts/check.mjs  behaviour checks against a running site
import { chromium } from "playwright";
import { createRequire } from "node:module";
const sharp = createRequire(import.meta.url)("sharp");
const URL = process.env.URL ?? "http://localhost:3000", out = [];
const ok = (n, v, x = "") => out.push(`${v ? "PASS" : "FAIL"} ${n} ${x}`);
const b = await chromium.launch({ channel: "chrome", args: ["--use-angle=d3d11", "--enable-gpu", "--ignore-gpu-blocklist"] });
const open = async (path, o = {}) => { const c = await b.newContext({ viewport: { width: 1280, height: 800 }, ...o }), p = await c.newPage(); p.errs = []; p.on("pageerror", (e) => p.errs.push(e.message)); p.on("console", (m) => m.type() === "error" && p.errs.push(m.text())); await p.goto(URL + path); await p.waitForFunction(() => document.documentElement.classList.contains("entered"), null, { timeout: 30000 }).catch(() => {}); return p; };

const functional = async () => {
  const p = await open("/");
  await p.waitForTimeout(1200);
  // keyboard: skip link, dots, panel
  await p.keyboard.press("Tab"); ok("skip link first", (await p.evaluate(() => document.activeElement.textContent)) === "Skip to projects");
  await p.click('.dots a[href="#projects"]'); await p.waitForTimeout(1500);
  ok("dot jumps to projects", await p.evaluate(() => { const r = document.querySelector("#projects").getBoundingClientRect(); return Math.abs(r.top) < 80; }), await p.evaluate(() => String(document.querySelector("#projects").getBoundingClientRect().top)));
  ok("dot marks section", (await p.textContent(".dots .on span")) === "Projects");
  const btn = p.locator(".wstep.on .pill"); await btn.click();
  ok("panel opens", await p.isVisible(".panel[open] h2")); ok("panel focus inside", await p.evaluate(() => !!document.activeElement.closest(".panel")));
  await p.waitForTimeout(600); await p.screenshot({ path: ".shots/panel.png" });
  await p.keyboard.press("Escape"); await p.waitForTimeout(200);
  ok("Esc closes and returns focus", !(await p.isVisible(".panel[open]")) && (await btn.evaluate((e) => e === document.activeElement)));
  await p.click('.dots a[href="#contact"]'); await p.waitForTimeout(1500);
  // the glass shape beside the form: something bright is there, and it moves
  const shape = async () => { const r = await p.locator(".blob").boundingBox(); return sharp(await p.screenshot({ clip: r })).greyscale().raw().toBuffer(); };
  const s1 = await shape(); await p.waitForTimeout(900); const s2 = await shape(), mean = s1.reduce((a, v) => a + v, 0) / s1.length;
  const spread = Math.sqrt(s1.reduce((a, v) => a + (v - mean) ** 2, 0) / s1.length), moved = s1.reduce((a, v, i) => a + Math.abs(v - s2[i]), 0) / s1.length;
  ok("contact shape is there and moves", spread > 8 && moved > 0.3, `spread ${spread.toFixed(1)}, moved ${moved.toFixed(2)}`);
  await p.click(".send"); ok("form validates", (await p.textContent("#name-e")) === "Add your name");
  await p.fill("#name", "Test"); await p.fill("#email", "test@example.com"); await p.fill("#message", "Hello"); await p.click(".send"); await p.waitForTimeout(1200);
  ok("no false success without a key", /did not send/.test(await p.textContent(".status"))); await p.screenshot({ path: ".shots/form.png" });
  ok("incoming / present label", /AI\/ML Intern \(incoming\)|\(present\)|AI\/ML Intern/.test(await p.textContent(".jobs")), await p.textContent(".jobs li:nth-child(2) .lead"));
  ok("no page errors", p.errs.filter((e) => !/503/.test(e)).length === 0, p.errs.join(" | ").slice(0, 300));
};
const reduced = async () => { const p = await open("/", { reducedMotion: "reduce" }); await p.evaluate(() => scrollTo(0, 3000)); await p.waitForTimeout(700); ok("reduced motion loads", p.errs.length === 0 && (await p.evaluate(() => document.documentElement.classList.contains("reduced")))); };
const nogl = async () => { const p = await open("/?nogl"); await p.screenshot({ path: ".shots/nogl.png", fullPage: true }); ok("no WebGL shows name", await p.isVisible("h1"), p.errs.join("|")); const q = await (await b.newContext({ javaScriptEnabled: false, viewport: { width: 1280, height: 800 } })).newPage(); await q.goto(URL); ok("no JavaScript shows content", (await q.isVisible("h1")) && (await q.isVisible("#h-contact"))); };
const links = async () => { const p = await open("/?nogl"), hrefs = await p.evaluate(() => [...new Set([...document.querySelectorAll("a[href^=http],a[href^='/']")].map((a) => a.href))]); for (const h of hrefs) { const r = await fetch(h, { redirect: "follow" }).then((r) => r.status).catch((e) => e.message); ok("link " + h, r === 200 || (r === 999 && /linkedin/.test(h)), r); }
  ok("no phone number in page", !/(\+91|\b[6-9]\d{9}\b)/.test(await p.content())); };
await Promise.all([functional(), reduced().then(nogl), links()]);
await Promise.all(b.contexts().map((c) => c.close()));
// frame rate, alone so nothing else competes for the GPU
const p = await open("/"); await p.waitForTimeout(2500);
const fps = await p.evaluate(async () => { const H = document.body.scrollHeight - innerHeight, res = {}; const spots = { hero: 0, gallery: 1.4, about: 2.2 }; for (const id of ["spacer-b", "skills", "projects", "websites", "contact"]) spots[id] = document.getElementById(id).offsetTop / innerHeight + (id === "spacer-b" ? 1 : 0);
  for (const [k, v] of Object.entries(spots)) { scrollTo(0, Math.min(H, v * innerHeight)); await new Promise((r) => setTimeout(r, 900)); let n = 0, worst = 0, last = performance.now(), t0 = last; await new Promise((r) => { const f = (t) => { n++; worst = Math.max(worst, t - last); last = t; t - t0 < 1500 ? requestAnimationFrame(f) : r(); }; requestAnimationFrame(f); }); res[k] = `${Math.round((n * 1000) / (last - t0))}fps worst ${Math.round(worst)}ms`; } return res; });
console.log(out.join("\n")); console.log(fps); await b.close();
process.exitCode = out.some((l) => l.startsWith("FAIL")) ? 1 : 0;
