// node scripts/work-sheet.mjs out.png [WxH] [cols] x,y,w,h "label|step[:tile]|js" ...   contact sheet of the Projects chapter while trying values
import { chromium } from "playwright";
import { createRequire } from "node:module";
const sharp = createRequire(import.meta.url)("sharp");
const [out, size, cols, crop, ...items] = process.argv.slice(2), [width, height] = size.split("x").map(Number), [x, y, w, h] = crop.split(",").map(Number);
const b = await chromium.launch({ channel: "chrome", args: ["--use-angle=d3d11", "--enable-gpu", "--ignore-gpu-blocklist"] });
const p = await b.newPage({ viewport: { width, height }, isMobile: width < 768, hasTouch: width < 768, deviceScaleFactor: +(process.env.DPR ?? 1) }), log = new Set();
p.on("pageerror", (e) => log.add("pageerror: " + e.message)); p.on("console", (m) => { if (m.type() === "error") log.add(m.text().slice(0, 600)); });
await p.goto((process.env.URL ?? "http://localhost:3001") + "/?debug", { waitUntil: "load" });
await p.waitForFunction(() => document.documentElement.classList.contains("entered"), null, { timeout: 60000 });
await p.waitForTimeout(600);
let last = ""; const cells = [];
for (const it of items) {
  const [label, pos, js] = it.split("|"), [step, tile] = pos.split(":");
  await p.mouse.move(2, 2);
  if (step !== last) await p.evaluate((s) => { const f = window.__folio; f.measure(); f.jump(f.S.marks.projects.top - f.S.top + ((s - 0.5) / document.querySelectorAll(".wstep").length) * f.W.len); }, +step);
  if (js) await p.evaluate(js);
  await p.waitForTimeout(step !== last ? 1700 : tile ? 300 : 700); last = step;
  let miss = "";
  if (tile) {
    const t = await p.evaluate((k) => window.__folio.W.tiles[k], +tile);
    await p.mouse.move(t.x + t.r * 0.1, t.y - t.r * 0.05, { steps: 4 }); await p.waitForTimeout(1000);
    miss = await p.evaluate(() => { const { tip, goal } = window.__folio.W; return ` miss ${Math.hypot(tip.x - goal.x, tip.y - goal.y).toFixed(1)}px`; });
  }
  const img = await p.screenshot({ clip: { x, y, width: w, height: h } });
  cells.push({ img, label: label + miss });
}
await b.close();
const W = Math.min(w, Math.floor(1900 / +cols)), H = Math.round((h * W) / w), rows = Math.ceil(cells.length / +cols), parts = [];
for (const [i, c] of cells.entries()) {
  const left = (i % +cols) * W, top = Math.floor(i / +cols) * H;
  parts.push({ input: await sharp(c.img).resize(W, H).toBuffer(), left, top }, { input: Buffer.from(`<svg width="${W}" height="30"><rect width="${W}" height="30" fill="#000" opacity=".6"/><text x="8" y="21" font-family="Arial" font-size="16" fill="#fff">${c.label}</text></svg>`), left, top });
}
await sharp({ create: { width: W * +cols, height: H * rows, channels: 3, background: "#000" } }).composite(parts).png().toFile(out);
console.log(cells.map((c) => c.label).join("\n")); console.log([...log].join("\n") || "no errors");
