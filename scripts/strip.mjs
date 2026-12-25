// node scripts/strip.mjs out.png WxH frames ms cols "start js" "action js" [x,y,w,h]
// Frame-exact film strip: runs the page on a fake clock and photographs it every `ms`. `f` is window.__folio in both snippets.
import { chromium } from "playwright";
import { createRequire } from "node:module";
const sharp = createRequire(import.meta.url)("sharp");
const [out, size, frames, ms, cols, start, action, crop] = process.argv.slice(2), [width, height] = size.split("x").map(Number);
const b = await chromium.launch({ channel: "chrome", args: ["--use-angle=d3d11", "--enable-gpu", "--ignore-gpu-blocklist"] });
const p = await b.newPage({ viewport: { width, height }, isMobile: width < 768, hasTouch: width < 768, reducedMotion: process.env.REDUCED ? "reduce" : "no-preference" });
p.on("pageerror", (e) => console.log("pageerror", e.message));
await p.clock.install();
await p.goto((process.env.URL ?? "http://localhost:3001") + "/?debug", { waitUntil: "load" });
await p.waitForFunction(() => document.documentElement.classList.contains("entered"), null, { timeout: 60000 });
await p.waitForTimeout(500);
const run = (js) => p.evaluate(`(() => { const f = window.__folio, step = (s) => { f.measure(); f.jump(f.S.marks.projects.top - f.S.top + ((s - 0.5) / document.querySelectorAll(".wstep").length) * f.W.len); }, at = (v) => { f.measure(); f.jump(f.S.marks.projects.top - f.S.top + v * innerHeight); }; ${js} })()`);
await run(start); await p.waitForTimeout(1900);
await p.clock.pauseAt(new Date(Date.now() + 1000)).catch(() => {});
await run(action);
const [x, y, w, h] = (crop ?? `0,0,${width},${height}`).split(",").map(Number), W = Math.floor(1900 / +cols), H = Math.round((h * W) / w), cells = [];
for (let i = 0; i < +frames; i++) {
  await p.clock.runFor(+ms);
  const img = await p.screenshot({ clip: { x, y, width: w, height: h } }), left = (i % +cols) * W, top = Math.floor(i / +cols) * H;
  cells.push({ input: await sharp(img).resize(W, H).toBuffer(), left, top }, { input: Buffer.from(`<svg width="64" height="20"><rect width="64" height="20" fill="#000" opacity=".6"/><text x="5" y="15" font-family="Arial" font-size="13" fill="#fff">${(i + 1) * +ms}</text></svg>`), left, top });
}
await b.close();
await sharp({ create: { width: W * +cols, height: H * Math.ceil(+frames / +cols), channels: 3, background: "#000" } }).composite(cells).png().toFile(out);
console.log("saved", out);
