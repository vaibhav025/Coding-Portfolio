// node scripts/work.mjs [WxH] [shot ...]  photographs the Projects chapter
// shot: name=step[:tile][@seconds]   step 1..4, or a scroll position in screens from the section top with s (s-0.4, s3.9)
//       :tile hovers tile 0..7, @seconds waits that long after the step change instead of letting it settle
import { chromium } from "playwright";
import { mkdirSync } from "node:fs";
const args = process.argv.slice(2), size = /^\d+x\d+$/.test(args[0]) ? args.shift() : "1900x992";
const [width, height] = size.split("x").map(Number), out = `.shots/work-${size}`;
mkdirSync(out, { recursive: true });
const shots = args.length ? args : ["s1=1", "s2=2", "s3=3", "s4=4"], log = [];
const b = await chromium.launch({ channel: "chrome", args: ["--use-angle=d3d11", "--enable-gpu", "--ignore-gpu-blocklist"] });
const p = await b.newPage({ viewport: { width, height }, isMobile: width < 768, hasTouch: width < 768, deviceScaleFactor: +(process.env.DPR ?? 1), reducedMotion: process.env.REDUCED ? "reduce" : "no-preference" });
p.on("console", (m) => { if (["error", "warning"].includes(m.type())) log.push(`${m.type()}: ${m.text().slice(0, 900)}`); });
p.on("pageerror", (e) => log.push("pageerror: " + e.message));
await p.goto((process.env.URL ?? "http://localhost:3001") + "/?debug" + (process.env.Q ?? ""), { waitUntil: "load" });
await p.waitForFunction(() => document.documentElement.classList.contains("entered"), null, { timeout: 60000 }).catch(() => log.push("never entered"));
await p.waitForTimeout(700);
const to = (y) => p.evaluate((v) => { const f = window.__folio; f.measure(); f.jump(f.S.marks.projects.top - f.S.top + v); }, y);
for (const s of shots) {
  const [, name, pos, tile, wait] = /^([^=]+)=(s?-?[\d.]+)(?::(\d+))?(?:@([\d.]+))?$/.exec(s);
  await p.mouse.move(2, 2);
  if (pos[0] === "s") await to(+pos.slice(1) * height);
  else {
    const len = await p.evaluate(() => window.__folio.W.len / document.querySelectorAll(".wstep").length);
    await to((+pos - 0.5) * len);
  }
  if (wait) await p.waitForTimeout(+wait * 1000);
  else await p.waitForTimeout(1900);
  if (tile) {
    const t = await p.evaluate((k) => window.__folio.W.tiles[k], +tile);
    await p.mouse.move(t.x + t.r * 0.1, t.y - t.r * 0.05, { steps: 6 }); await p.waitForTimeout(1100);
  }
  await p.screenshot({ path: `${out}/${name}.png` });
  if (tile) { const m = await p.evaluate(() => { const { tip, goal, focus } = window.__folio.W; return `focus ${focus} miss ${Math.hypot(tip.x - goal.x, tip.y - goal.y).toFixed(1)}px`; }); console.log(name, m); }
}
console.log([...new Set(log)].join("\n") || "console clean");
await b.close();
