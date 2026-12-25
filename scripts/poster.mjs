// The hero as it looks once assembled, straight from the live canvas, for the instant first picture.
import { chromium } from "playwright"; import { createRequire } from "node:module";
const sharp = createRequire(import.meta.url)("sharp");
const b = await chromium.launch({ channel: "chrome", args: ["--use-angle=d3d11", "--enable-gpu", "--ignore-gpu-blocklist"] });
for (const [n, w, h, d] of [["desk", 1920, 1000, 1], ["mid", 1440, 900, 1.25], ["phone", 390, 844, 2]]) {
  const p = await b.newPage({ viewport: { width: w, height: h }, deviceScaleFactor: d, isMobile: w < 768, hasTouch: w < 768 });
  await p.goto("http://localhost:3000/?debug"); await p.waitForFunction(() => document.documentElement.classList.contains("entered"), null, { timeout: 40000 });
  await p.addStyleTag({ content: "main,main *,.caption,.caption *,.bar,.bar *,#veil,#poster{visibility:hidden!important}" }); await p.waitForTimeout(2500);
  const png = await (await p.$("#stage")).screenshot();
  const o = `assets/hero-${n}.avif`; await sharp(png).avif({ quality: 55, effort: 7 }).toFile(o); await sharp(png).jpeg({ quality: 85 }).toFile(`.shots/hero-${n}.jpg`);
  const m = await sharp(o).metadata(); console.log(n, m.width, m.height, (await import("node:fs")).statSync(o).size);
  await p.close();
}
await b.close();
