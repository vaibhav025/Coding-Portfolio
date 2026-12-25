// Usage: node scripts/sheet.mjs <out> <columns> <tile width> <image ...>  joins images into one sheet
import { createRequire } from "node:module";
const sharp = createRequire(import.meta.url)("sharp");
const [out, cols, w, ...files] = process.argv.slice(2);
const tiles = await Promise.all(files.map((f) => sharp(f).resize(+w).toBuffer({ resolveWithObject: true })));
const h = Math.max(...tiles.map((t) => t.info.height)) + 6;
await sharp({ create: { width: +cols * (+w + 6), height: Math.ceil(tiles.length / +cols) * h, channels: 3, background: "#f0f" } })
  .composite(tiles.map((t, i) => ({ input: t.data, left: (i % +cols) * (+w + 6), top: Math.floor(i / +cols) * h }))).png().toFile(out);
