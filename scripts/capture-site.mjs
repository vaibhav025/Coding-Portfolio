// Usage: node scripts/capture-site.mjs <url> <name>
// Saves a full-page screenshot to public/sites/<name>.jpg for the Websites section.
import { chromium } from "playwright";
const [url, name] = process.argv.slice(2);
if (!url || !name) throw new Error("Usage: node scripts/capture-site.mjs <url> <name>");
const browser = await chromium.launch({ channel: "chrome" });
const page = await browser.newPage({ viewport: { width: 1280, height: 800 } });
await page.goto(url, { waitUntil: "load", timeout: 30000 });
const height = await page.evaluate(() => document.body.scrollHeight);
for (let y = 0; y < height; y += 600) {
  await page.evaluate((v) => window.scrollTo(0, v), y);
  await page.waitForTimeout(120);
}
await page.evaluate(() => window.scrollTo(0, 0));
await page.waitForTimeout(600);
await page.screenshot({
  path: `public/sites/${name}.jpg`,
  type: "jpeg",
  quality: 78,
  fullPage: true,
  clip: { x: 0, y: 0, width: 1280, height: Math.min(height, 3200) },
});
console.log(`saved public/sites/${name}.jpg (${height}px page)`);
await browser.close();
