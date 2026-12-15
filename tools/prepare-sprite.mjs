#!/usr/bin/env node
// Clean up AI-made sprite sheets for the game (docs/ART_PROMPTS.md):
//
//   npm run sprite -- <name> --size <pixels> [--frame <pixels>] <sheet.png:frames> [<sheet.png:frames> …]
//
// Each sheet holds <frames> frames side by side. All frames of all sheets end up in one strip
// of square frames, <frame> pixels each (default: <size>), written to assets/sprites/<name>.png.
//
// - The first sheet sets the scale: its art is snapped to a grid <size> pixels tall.
//   Later sheets use the same scale, so the character stays the same size across them.
// - Every sheet is lined up by the character's feet: the bottom of the art sits on the same
//   line, and the middle of the lowest quarter (robe, feet) sits in the middle of the frame.
//   So separate images (idle, cast, dash …) don't make the character jump.
// - Each output pixel takes the most common colour of its cell; pixels are fully visible or
//   fully transparent (half-transparent AI pixels and magenta become clean).
import fs from 'node:fs';
import path from 'node:path';
import { PNG } from 'pngjs';

const args = process.argv.slice(2);
const flag = (name) => {
  const i = args.indexOf(`--${name}`);
  return i >= 0 ? Number(args[i + 1]) : undefined;
};
const positional = args.filter((a, i) => !a.startsWith('--') && !args[i - 1]?.startsWith('--'));
const [name, ...sheetArgs] = positional;
const size = flag('size') ?? 32;
const frame = flag('frame') ?? size;
if (!name || sheetArgs.length === 0 || frame < size) {
  console.error('Usage: npm run sprite -- <name> --size <pixels> [--frame <pixels>] <sheet.png:frames> [<sheet.png:frames> …]');
  console.error('Example: npm run sprite -- player --size 32 --frame 40 "assets/source/idle.png:6" "assets/source/cast.png:3"');
  process.exit(1);
}

const sheets = sheetArgs.map((arg) => {
  const m = arg.match(/^(.*):(\d+)$/);
  if (!m) {
    console.error(`"${arg}": add the number of frames after a colon, e.g. "${arg}:6"`);
    process.exit(1);
  }
  const png = PNG.sync.read(fs.readFileSync(m[1]));
  return { file: m[1], frames: Number(m[2]), png };
});

function analyse(sheet) {
  const { width: W, height: H, data } = sheet.png;
  if (W % sheet.frames !== 0) console.warn(`${sheet.file}: ${W}px doesn't split evenly into ${sheet.frames} frames; the last pixels are dropped.`);
  const fw = Math.floor(W / sheet.frames);
  const at = (x, y) => (y * W + x) * 4;
  const solid = (x, y) => {
    const i = at(x, y);
    const magenta = data[i] >= 235 && data[i + 2] >= 235 && data[i + 1] <= 40;
    return data[i + 3] >= 128 && !magenta;
  };
  let x0 = fw, y0 = H, x1 = -1, y1 = -1;
  for (let f = 0; f < sheet.frames; f++)
    for (let y = 0; y < H; y++)
      for (let x = 0; x < fw; x++)
        if (solid(f * fw + x, y)) { x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y); }
  if (x1 < 0) { console.error(`${sheet.file}: no visible pixels.`); process.exit(1); }
  // Horizontal anchor: the middle of the art in the lowest quarter (robe and feet), over all frames.
  const xs = [];
  const footTop = y1 - Math.floor((y1 - y0 + 1) / 4);
  for (let f = 0; f < sheet.frames; f++)
    for (let y = footTop; y <= y1; y++)
      for (let x = x0; x <= x1; x++) if (solid(f * fw + x, y)) xs.push(x);
  xs.sort((a, b) => a - b);
  return { ...sheet, W, H, data, fw, at, solid, box: { x0, y0, x1, y1 }, anchorX: xs[Math.floor(xs.length / 2)] + 0.5, baseY: y1 + 1 };
}

const analysed = sheets.map(analyse);
const first = analysed[0];
const cell = (first.box.y1 - first.box.y0 + 1) / size; // source pixels per art pixel
const totalFrames = analysed.reduce((n, s) => n + s.frames, 0);
const out = new PNG({ width: frame * totalFrames, height: frame });
const baseRow = Math.round((frame + size) / 2); // the character's feet land on this row
const midCol = frame / 2;

let outFrame = 0;
for (const s of analysed) {
  for (let f = 0; f < s.frames; f++, outFrame++) {
    for (let cy = 0; cy < frame; cy++) {
      for (let cx = 0; cx < frame; cx++) {
        const sx0 = Math.floor(s.anchorX + (cx - midCol) * cell);
        const sy0 = Math.floor(s.baseY - (baseRow - cy) * cell);
        const sx1 = Math.floor(s.anchorX + (cx + 1 - midCol) * cell);
        const sy1 = Math.floor(s.baseY - (baseRow - cy - 1) * cell);
        const counts = new Map();
        let total = 0, visible = 0;
        for (let y = Math.max(0, sy0); y < Math.min(s.H, sy1); y++) {
          for (let x = Math.max(0, sx0); x < Math.min(s.fw, sx1); x++) {
            total++;
            if (!s.solid(f * s.fw + x, y)) continue;
            visible++;
            const i = s.at(f * s.fw + x, y);
            const key = ((s.data[i] >> 3) << 10) | ((s.data[i + 1] >> 3) << 5) | (s.data[i + 2] >> 3);
            const c = counts.get(key) ?? { n: 0, r: 0, g: 0, b: 0 };
            c.n++; c.r += s.data[i]; c.g += s.data[i + 1]; c.b += s.data[i + 2];
            counts.set(key, c);
          }
        }
        if (total === 0 || visible * 2 < total) continue; // mostly empty: transparent
        const best = [...counts.values()].sort((a, b) => b.n - a.n)[0];
        const o = (cy * frame * totalFrames + outFrame * frame + cx) * 4;
        out.data[o] = Math.round(best.r / best.n);
        out.data[o + 1] = Math.round(best.g / best.n);
        out.data[o + 2] = Math.round(best.b / best.n);
        out.data[o + 3] = 255;
      }
    }
  }
}

const dest = path.join('assets', 'sprites', `${name}.png`);
fs.writeFileSync(dest, PNG.sync.write(out));
for (const s of analysed) {
  const { x0, y0, x1, y1 } = s.box;
  console.log(`${s.file}: ${s.frames} frames, art ${x1 - x0 + 1}×${y1 - y0 + 1}px → about ${Math.round((x1 - x0 + 1) / cell)}×${Math.round((y1 - y0 + 1) / cell)} art pixels`);
}
console.log(`One art pixel ≈ ${cell.toFixed(1)}px. Wrote ${dest}: ${totalFrames} frames of ${frame}×${frame}.`);
console.log('Check it at http://localhost:5173/?art');
