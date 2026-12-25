// Usage: node scripts/intro.mjs [WxH]  records the loading sequence frame by frame
import { chromium } from "playwright"; import { mkdirSync } from "node:fs";
const [width, height] = (process.argv[2] ?? "1111x858").split("x").map(Number);
mkdirSync(".shots/intro", { recursive: true });
const b = await chromium.launch({ channel: "chrome", args: ["--use-angle=d3d11", "--enable-gpu", "--ignore-gpu-blocklist"] });
const p = await b.newPage({ viewport: { width, height } }); const c = await p.context().newCDPSession(p);
const { writeFileSync } = await import("node:fs"); let i = 0, t0 = 0; const times = [];
c.on("Page.screencastFrame", (f) => { c.send("Page.screencastFrameAck", { sessionId: f.sessionId }).catch(() => {}); t0 ||= f.metadata.timestamp; times.push(f.metadata.timestamp - t0); writeFileSync(`.shots/intro/${String(i++).padStart(3, "0")}.jpg`, Buffer.from(f.data, "base64")); });
await c.send("Page.startScreencast", { format: "jpeg", quality: 70, maxWidth: 700 });
await p.goto((process.env.URL ?? "http://localhost:3000") + "/"); await p.waitForFunction(() => document.documentElement.classList.contains("entered"), null, { timeout: 30000 }); await p.waitForTimeout(1500);
console.log(i, "frames", times.map((t) => t.toFixed(2)).join(" ")); await b.close();
