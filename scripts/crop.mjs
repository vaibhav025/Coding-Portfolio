// node scripts/crop.mjs <in> <out> x y w h [scale]
import { createRequire } from "node:module";
const sharp = createRequire(import.meta.url)("sharp"), [i, o, x, y, w, h, k = 1] = process.argv.slice(2);
await sharp(i).extract({ left: +x, top: +y, width: +w, height: +h }).resize(Math.round(+w * +k)).toFile(o);
