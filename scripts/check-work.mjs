// node scripts/check-work.mjs   behaviour checks for the Projects chapter, against a running site (URL=...)
import { chromium } from "playwright";
const URL = process.env.URL ?? "http://localhost:3000", out = [];
const ok = (n, v, x = "") => out.push(`${v ? "PASS" : "FAIL"} ${n} ${v ? "" : x}`);
const b = await chromium.launch({ channel: "chrome", args: ["--use-angle=d3d11", "--enable-gpu", "--ignore-gpu-blocklist"] });
const open = async (path, o = {}) => {
  const c = await b.newContext({ viewport: { width: 1440, height: 900 }, ...o }), p = await c.newPage(); p.errs = [];
  p.on("pageerror", (e) => p.errs.push(e.message)); p.on("console", (m) => m.type() === "error" && p.errs.push(m.text()));
  await p.goto(URL + path);
  await p.waitForFunction(() => document.documentElement.classList.contains("entered"), null, { timeout: 40000 }).catch(() => p.errs.push("never entered"));
  await p.waitForTimeout(500);
  return p;
};
const W = (p) => p.evaluate(() => { const { active, focus, hover, tip, goal, tiles, face, seen } = window.__folio.W; return { active, focus, hover, tip, goal, tiles, face, seen, miss: Math.hypot(tip.x - goal.x, tip.y - goal.y) }; });
const step = (p, s) => p.evaluate((s) => { const f = window.__folio; f.measure(); f.jump(f.S.marks.projects.top - f.S.top + ((s - 0.5) / document.querySelectorAll(".wstep").length) * f.W.len); }, s);
/** Nothing half done: one step on, its four checks ticked, its letters all in place, nothing left of the others. */
const settled = (p) => p.evaluate(() => {
  const s = [...document.querySelectorAll(".wstep")], on = s.filter((e) => e.classList.contains("on")), bad = [];
  if (on.length !== 1 || s.indexOf(on[0]) !== window.__folio.W.active) bad.push("wrong step on");
  if (s.some((e) => e.classList.contains("out"))) bad.push("a step is still leaving");
  if (on[0]?.querySelectorAll(".wlist li.on").length !== 4) bad.push("checks not all ticked");
  if (s.some((e) => e !== on[0] && (getComputedStyle(e).visibility !== "hidden" || e.querySelector("li.on")))) bad.push("another step shows");
  if ([...(on[0]?.querySelectorAll(".c, .wctx, .wlist") ?? [])].some((c) => { const g = getComputedStyle(c); return +g.opacity < 0.99 || !["none", "matrix(1, 0, 0, 1, 0, 0)"].includes(g.transform); })) bad.push("letters out of place");
  return bad.join(", ");
});

const mouse = async () => {
  const p = await open("/?debug");
  await p.click('.dots a[href="#projects"]'); await p.waitForTimeout(2300);
  ok("dot opens the chapter on step 1", (await W(p)).active === 0 && !(await settled(p)), await settled(p));
  // all eight reaches
  let worst = 0, cover = [];
  for (let k = 0; k < 8; k++) {
    const t = (await W(p)).tiles[k];
    await p.mouse.move(t.x, t.y, { steps: 3 }); await p.waitForTimeout(1000);
    const w = await W(p), r = await p.evaluate(() => { const e = document.querySelector(".cur-tip"), r = e.getBoundingClientRect(); return { x: r.x, y: r.y, w: r.width, h: r.height, on: e.classList.contains("on") && getComputedStyle(e).opacity === "1", iw: innerWidth, ih: innerHeight }; });
    worst = Math.max(worst, w.focus === k ? w.miss : 999);
    const dx = Math.max(0, Math.abs(w.face.x - r.x - r.w / 2) - r.w / 2), dy = Math.max(0, Math.abs(w.face.y - r.y - r.h / 2) - r.h / 2);
    if (!r.on || r.x < 0 || r.y < 62 || r.x + r.w > r.iw || r.y + r.h > r.ih || Math.hypot(dx, dy) < w.face.r * 0.8) cover.push(k);
  }
  ok("finger lands on all 8 tiles (worst under 4 px)", worst < 4, worst.toFixed(1)); ok("tooltip is on screen and clear of Byte's face", !cover.length, "tiles " + cover);
  await p.mouse.move(300, 880); await p.waitForTimeout(1100);
  let w = await W(p); ok("hand goes back to the active tile", w.focus === 0 && w.miss < 4, JSON.stringify([w.focus, w.miss]));
  // taps
  await p.mouse.click(w.tiles[5].x, w.tiles[5].y); await p.waitForTimeout(1200);
  ok("a tech tile only bounces", (await W(p)).active === 0 && !(await p.isVisible(".panel[open]")));
  w = await W(p); await p.mouse.click(w.tiles[2].x, w.tiles[2].y); await p.waitForTimeout(2200);
  ok("tapping a project tile goes to its step", (await W(p)).active === 2 && !(await settled(p)), JSON.stringify([(await W(p)).active, await settled(p)]));
  w = await W(p); await p.mouse.click(w.tiles[2].x, w.tiles[2].y); await p.waitForTimeout(1000);
  ok("tapping the active tile opens the project", (await p.isVisible(".panel[open]")) && /JugaadHub/.test(await p.textContent(".panel h2")));
  await p.evaluate(() => { const d = document.querySelector(".panel"); d.scrollTop = d.scrollHeight; }); await p.waitForTimeout(300);
  ok("Close stays in view when the panel is scrolled", await p.evaluate(() => { const r = document.querySelector(".panel .close").getBoundingClientRect(); return r.top >= 0 && r.bottom <= innerHeight && r.height > 0; }));
  await p.click(".panel .close"); await p.waitForTimeout(400); ok("Close closes it", !(await p.isVisible(".panel[open]")));
  // rail
  const num = p.locator(".wrail li button").first(); await num.hover(); await p.waitForTimeout(900);
  w = await W(p); ok("hovering a rail number points at that project", w.focus === 0 && w.miss < 4 && (await num.evaluate((e) => e.classList.contains("say"))), JSON.stringify([w.focus, w.miss]));
  await num.click(); await p.waitForTimeout(2200); ok("clicking it goes there", (await W(p)).active === 0 && !(await settled(p)), await settled(p));
  ok("no page errors (mouse)", !p.errs.length, p.errs.join(" | ").slice(0, 300));
};
const mash = async () => { // fast, interrupted and reversed step changes
  const p = await open("/?debug"); await step(p, 1); await p.waitForTimeout(1500);
  let seed = 7; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647, bad = [];
  for (let round = 0; round < 5; round++) {
    for (let i = 0; i < 9; i++) { await step(p, 1 + Math.floor(rnd() * 4)); await p.waitForTimeout(20 + rnd() * 380); }
    await p.waitForTimeout(1800); const s = await settled(p), w = await W(p); if (s || w.miss > 4) bad.push(`round ${round}: ${s} miss ${w.miss.toFixed(1)}`);
  }
  ok("45 rushed step changes never leave anything half done", !bad.length, bad.join(" | "));
  // a real wheel, both ways, with the soft snap
  await step(p, 1); await p.waitForTimeout(600); await p.mouse.move(900, 400);
  const walk = async (dy, n) => { for (let i = 0; i < n; i++) { await p.mouse.wheel(0, dy); await p.waitForTimeout(45); } await p.waitForTimeout(2100); };
  await walk(120, 11); const a = (await W(p)).active, s1 = await settled(p); await walk(-120, 11); const c = (await W(p)).active, s2 = await settled(p);
  ok("wheel moves forward and back cleanly", a > 0 && c < a && !s1 && !s2, JSON.stringify([a, s1, c, s2]));
  await p.evaluate(() => { const f = window.__folio; f.jump(f.S.marks.projects.top - f.S.top + f.W.len / document.querySelectorAll(".wstep").length - 40); }); await p.waitForTimeout(500); await p.mouse.wheel(0, 20); await p.waitForTimeout(1500);
  const v = await p.evaluate(() => window.__folio.W.v % 1); ok("stopping on an edge settles inside a step", v > 0.15 && v < 0.85, v);
  ok("no page errors (mash)", !p.errs.length, p.errs.join(" | ").slice(0, 300));
};
const keys = async () => {
  const p = await open("/?debug"); await step(p, 1); await p.waitForTimeout(1600);
  await p.evaluate(() => document.querySelector(".wrail li button").focus()); await p.keyboard.press("Shift+Tab"); await p.keyboard.press("Tab");
  await p.keyboard.press("Tab"); await p.waitForTimeout(900); let w = await W(p);
  ok("keyboard focus on the rail points too", w.focus === 1, w.focus); await p.keyboard.press("Enter"); await p.waitForTimeout(2200);
  ok("Enter goes to that step", (await W(p)).active === 1 && !(await settled(p)), await settled(p));
  ok("only the shown step can be reached by Tab", await p.evaluate(() => [...document.querySelectorAll(".wstep")].every((s) => (getComputedStyle(s.querySelector(".pill")).visibility === "visible") === s.classList.contains("on"))));
  const r = await open("/?debug", { reducedMotion: "reduce" }); await step(r, 1); await r.waitForTimeout(700); await step(r, 3); await r.waitForTimeout(450);
  ok("reduced motion: done within the 200 ms fade", !(await settled(r)) && (await W(r)).active === 2 && (await W(r)).miss < 2, await settled(r)); ok("no page errors (keys, reduced)", !p.errs.length && !r.errs.length, [...p.errs, ...r.errs].join(" | ").slice(0, 300));
};
const phone = async () => {
  const p = await open("/?debug", { viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true });
  await p.evaluate(() => { const f = window.__folio; f.measure(); f.jump(f.S.marks.projects.top - f.S.top); }); await p.waitForTimeout(2200);
  let w = await W(p); ok("phone: finger rests on the first tile", w.active === 0 && w.miss < 4, JSON.stringify([w.active, w.miss]));
  ok("phone: no sideways scroll", await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
  await p.touchscreen.tap(w.tiles[3].x, w.tiles[3].y); await p.waitForTimeout(260); const f = (await W(p)).focus; await p.waitForTimeout(1200);
  ok("phone: tapping a tile makes Byte point at it", f === 3, f);
  w = await W(p); await p.touchscreen.tap(w.tiles[1].x, w.tiles[1].y); await p.waitForTimeout(2600); w = await W(p);
  ok("phone: tapping a project goes to it", w.active === 1, w.active);
  const cdp = await p.context().newCDPSession(p), swipe = async (dx, dy = 0) => {
    const touch = (type, touchPoints) => cdp.send("Input.dispatchTouchEvent", { type, touchPoints });
    await touch("touchStart", [{ x: 195 - dx / 2, y: 600 }]); for (let i = 1; i <= 8; i++) { await touch("touchMove", [{ x: 195 - dx / 2 + (dx * i) / 8, y: 600 + (dy * i) / 8 }]); await p.waitForTimeout(16); } await touch("touchEnd", []); await p.waitForTimeout(1500);
  }, at = async () => [(await W(p)).active, await settled(p)].join();
  const y0 = await p.evaluate(() => scrollY); await swipe(-160, 8); ok("phone: a swipe turns to the next project", (await at()) === "2,", await at());
  await swipe(-160); ok("phone: and to the last", (await at()) === "3,", await at());
  await swipe(-160); ok("phone: the last one stays", (await at()) === "3,", await at());
  await p.tap(".wgo"); await p.waitForTimeout(1500); ok("phone: the arrow goes back", (await at()) === "2,", await at());
  ok("phone: none of that scrolls the page", (await p.evaluate(() => scrollY)) === y0);
  await swipe(12, -260); ok("phone: an upward swipe only scrolls", (await at()) === "2," && (await p.evaluate(() => scrollY)) > y0 + 100, await at());
  ok("no page errors (phone)", !p.errs.length, p.errs.join(" | ").slice(0, 300));
  const q = await open("/?nogl"); await q.evaluate(() => document.querySelector("#projects").scrollIntoView()); await q.waitForTimeout(500); await q.screenshot({ path: ".shots/work-nogl.png" });
  const plain = (g) => g.evaluate(() => [...document.querySelectorAll(".wstep")].every((s) => { const r = s.getBoundingClientRect(), i = s.querySelector("img").getBoundingClientRect(); return r.height > 300 && i.height > 100 && getComputedStyle(s).visibility === "visible" && getComputedStyle(s.querySelector(".wt [data-roll]")).opacity === "1"; }));
  ok("no WebGL: every project with its picture", await plain(q));
  const n = await (await b.newContext({ javaScriptEnabled: false, viewport: { width: 1280, height: 800 } })).newPage(); await n.goto(URL); ok("no JavaScript: the same", await n.isVisible("#w-shelfsense") && await n.isVisible("#w-sixtyfy"));
};
const parts = { mouse, mash, keys, phone }, pick = process.argv.slice(2);
await Promise.all(Object.entries(parts).filter(([k]) => !pick.length || pick.includes(k)).map(([k, f]) => f().catch((e) => ok(k + " ran to the end", false, e.message.slice(0, 300)))));
console.log(out.join("\n")); await b.close();
process.exit(out.some((l) => l.startsWith("FAIL")) ? 1 : 0);
