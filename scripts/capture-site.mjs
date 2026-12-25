// Usage: node scripts/capture-site.mjs <url> <name>
// Saves a full-page screenshot to public/sites/<name>.jpg for the Websites section.
// Optional third argument: a CSS selector or text=... to hide before the capture.
import { chromium } from "playwright";
const [url, name, hide] = process.argv.slice(2);
if (!url || !name) throw new Error("Usage: node scripts/capture-site.mjs <url> <name>");
const browser = await chromium.launch({ channel: "chrome" });
const page = await browser.newPage({ viewport: { width: 1280, height: 800 } });
await page.goto(url, { waitUntil: "domcontentloaded", timeout: 15000 });
const height = await page.evaluate(() => document.body.scrollHeight);
for (let y = 0; y < height; y += 600) {
  await page.evaluate((v) => window.scrollTo(0, v), y);
  await page.waitForTimeout(120);
}
await page.evaluate(() => window.scrollTo(0, 0));
await page.waitForTimeout(2500);
if (hide) await page.locator(hide).first().evaluate((el) => { el.style.visibility = "hidden"; }, null, { timeout: 5000 });
await page.screenshot({
  path: `public/sites/${name}.jpg`,
  type: "jpeg",
  quality: 78,
  fullPage: true,
  clip: { x: 0, y: 0, width: 1280, height: Math.min(height, 3200) },
});
console.log(`saved public/sites/${name}.jpg (${height}px page)`);
await browser.close();
