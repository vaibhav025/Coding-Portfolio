// Usage: node scripts/capture-site.mjs <url> <name> [width x height] [crop height]
// Photographs the opening screen of a site, unedited, and saves public/sites/<name>.jpg for the Websites section.
// The picture is the window you ask for (default 1280x1040). A crop height keeps only the top part of it.
// Pictures taller than the frame scroll slowly while the pointer is on them.
import { chromium } from "playwright";
const [url, name, size = "1280x1040", crop] = process.argv.slice(2);
if (!url || !name) throw new Error("Usage: node scripts/capture-site.mjs <url> <name> [WxH] [crop height]");
const [width, height] = size.split("x").map(Number);
const browser = await chromium.launch({ channel: "chrome" });
let page;
for (let go = 0; go < 4; go++) { // some sites hang on a loading screen now and then: start again with a clean page
  page = await (await browser.newContext({ viewport: { width, height }, deviceScaleFactor: 1.5 })).newPage();
  await page.goto(url, { waitUntil: "domcontentloaded", timeout: 25000 }).catch((e) => console.log(e.message.split("\n")[0]));
  if (await page.waitForFunction(() => document.body.innerText.trim().length > 120, null, { timeout: 9000 }).then(() => true, () => false)) break;
  console.log("still loading, trying again");
}
await page.waitForTimeout(6500); // intros and entrance animations
await page.screenshot({ path: `public/sites/${name}.jpg`, type: "jpeg", quality: 80, clip: { x: 0, y: 0, width, height: +(crop ?? height) } });
const text = await page.evaluate(() => document.body.innerText), phone = /(\+91[\s-]?)?[6-9]\d{4}[\s-]?\d{5}/.exec(text);
console.log(`saved public/sites/${name}.jpg`, phone ? "The page contains a phone number: check that the picture does not show it." : "");
await browser.close();
