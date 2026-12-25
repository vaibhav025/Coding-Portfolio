// Usage: node scripts/shots.mjs [WxH] [name=position ...]
// position: a section id with an optional offset in screens (about+0.2), or a number of screens (1.5)
import { chromium } from "playwright";
import { mkdirSync } from "node:fs";
const args = process.argv.slice(2), size = /^\d+x\d+$/.test(args[0]) ? args.shift() : "1111x858";
const [width, height] = size.split("x").map(Number), out = `.shots/${size}`;
mkdirSync(out, { recursive: true });
const all = ["hero=0", "ab=0.75", "gallery=1.4", "about=about", "exp=experience+0.1", "bc=spacer-b-0.02", "white=spacer-b+0.17", "studio=spacer-b+1.1", "skills=skills+0.3", "proj1=projects+0.02", "proj3=projects+2.05", "sites=websites+0.45", "sites2=websites+1.3", "cd1=spacer-c+0.12", "cd2=spacer-c+0.4", "ach=achievements", "contact=contact"];
const shots = args.length ? args : all;
const browser = await chromium.launch({ channel: "chrome", args: ["--use-angle=d3d11", "--enable-gpu", "--ignore-gpu-blocklist"] });
const log = [];
// two pages share the work; more would starve the GPU and distort the result
const half = Math.ceil(shots.length / 2);
await Promise.all([shots.slice(0, half), shots.slice(half)].filter((l) => l.length).map(async (list, worker) => {
const page = await browser.newPage({ viewport: { width, height }, isMobile: width < 768, hasTouch: width < 768 });
page.on("console", (m) => { if (["error", "warning"].includes(m.type())) log.push(`${m.type()}: ${m.text().slice(0, 700)}`); });
page.on("pageerror", (e) => log.push("pageerror: " + e.message));
await page.goto((process.env.URL ?? "http://localhost:3000") + "/?debug", { waitUntil: "load" });
await page.waitForFunction(() => document.documentElement.classList.contains("entered"), null, { timeout: 40000 }).catch(() => log.push("never entered"));
await page.waitForTimeout(900);
for (const s of list) {
  const [name, pos] = s.split("="), m = /^([a-z-]*?[a-z])?([+-]?[\d.]+)?$/.exec(pos);
  await page.evaluate(([id, off]) => { const f = window.__folio; f.measure(); f.jump((id ? f.S.marks[id].top : 0) + (+off || 0) * innerHeight); }, [m[1], m[2]]);
  await page.waitForTimeout(name === "white" ? 600 : 1100);
  await page.screenshot({ path: `${out}/${name}.png` });
}
if (!worker) console.log(await page.evaluate(() => { const g = document.querySelector("canvas")?.getContext("webgl2"), e = g?.getExtension("WEBGL_debug_renderer_info"); return e ? g.getParameter(e.UNMASKED_RENDERER_WEBGL) : "no gl"; }));
}));
console.log([...new Set(log)].join("\n") || "console clean");
await browser.close();
