// Converts the letters used by the hero from Archivo Bold into three.js typeface JSON.
import { readFileSync, writeFileSync } from "node:fs";
import opentype from "opentype.js";
const file = readFileSync("public/fonts/archivo-700.ttf");
const font = opentype.parse(file.buffer.slice(file.byteOffset, file.byteOffset + file.byteLength));
const scale = 1000 / font.unitsPerEm;
const n = (v) => Math.round(v * scale);
const glyphs = {};
for (const ch of "VAIBH ") {
  const g = font.charToGlyph(ch);
  const o = g.path.commands
    .map((c) =>
      c.type === "M" ? `m ${n(c.x)} ${n(c.y)}`
      : c.type === "L" ? `l ${n(c.x)} ${n(c.y)}`
      : c.type === "Q" ? `q ${n(c.x)} ${n(c.y)} ${n(c.x1)} ${n(c.y1)}`
      : c.type === "C" ? `b ${n(c.x)} ${n(c.y)} ${n(c.x1)} ${n(c.y1)} ${n(c.x2)} ${n(c.y2)}` : "")
    .filter(Boolean).join(" ");
  glyphs[ch] = { ha: n(g.advanceWidth), x_min: 0, x_max: n(g.advanceWidth), o };
}
writeFileSync("three/archivo.json", JSON.stringify({
  glyphs, familyName: "Archivo", ascender: n(font.ascender), descender: n(font.descender),
  underlinePosition: -100, underlineThickness: 50, resolution: 1000,
  boundingBox: { xMin: 0, yMin: n(font.descender), xMax: 1000, yMax: n(font.ascender) },
}));
console.log("three/archivo.json written");
