#!/usr/bin/env node
// Clean up an AI-made sprite sheet for the game (docs/ART_PROMPTS.md):
//   npm run sprite -- <input.png> <name> --frames <n> --size <pixels>
// Splits the image into <n> frames side by side, crops the empty space (the same crop for
// every frame, so the animation doesn't jump), snaps the art to a clean pixel grid <size>
// pixels tall (each cell takes its most common colour), makes every pixel fully visible or
// fully transparent (magenta counts as transparent), and writes assets/sprites/<name>.png.
import fs from 'node:fs';
import path from 'node:path';
import { PNG } from 'pngjs';

const args = process.argv.slice(2);
const flag = (name, fallback) => {
  const i = args.indexOf(`--${name}`);
  return i >= 0 ? Number(args[i + 1]) : fallback;
};
const [input, name] = args.filter((a, i) => !a.startsWith('--') && !args[i - 1]?.startsWith('--'));
const frames = flag('frames', 1);
const size = flag('size', 32);
if (!input || !name) {
  console.error('Usage: npm run sprite -- <input.png> <name> --frames <n> --size <pixels tall>');
  process.exit(1);
}

const src = PNG.sync.read(fs.readFileSync(input));
const { width: W, height: H, data } = src;
if (W % frames !== 0) console.warn(`Warning: ${W}px doesn't split evenly into ${frames} frames; the last pixels are dropped.`);
const fw = Math.floor(W / frames);

const at = (x, y) => (y * W + x) * 4;
const isMagenta = (i) => data[i] >= 235 && data[i + 2] >= 235 && data[i + 1] <= 40;
const solid = (x, y) => {
  const i = at(x, y);
  return data[i + 3] >= 128 && !isMagenta(i);
};

// One crop box around the art in every frame.
let x0 = fw, y0 = H, x1 = -1, y1 = -1;
for (let f = 0; f < frames; f++) {
  for (let y = 0; y < H; y++) {
    for (let x = 0; x < fw; x++) {
      if (!solid(f * fw + x, y)) continue;
      x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y);
    }
  }
}
if (x1 < 0) { console.error('The image has no visible pixels.'); process.exit(1); }
const boxW = x1 - x0 + 1, boxH = y1 - y0 + 1;

// The art fills <size> rows; columns follow its proportions; the frame is padded to a square.
const cell = boxH / size;
const cols = Math.min(size, Math.max(1, Math.round(boxW / cell)));
const out = new PNG({ width: size * frames, height: size });
const padX = Math.floor((size - cols) / 2);

for (let f = 0; f < frames; f++) {
  for (let cy = 0; cy < size; cy++) {
    for (let cx = 0; cx < cols; cx++) {
      // Most common colour in the cell (quantised a little so near-equal pixels count together).
      const counts = new Map();
      let total = 0, visible = 0;
      const sx0 = Math.floor(x0 + cx * cell), sx1 = Math.floor(x0 + (cx + 1) * cell);
      const sy0 = Math.floor(y0 + cy * cell), sy1 = Math.floor(y0 + (cy + 1) * cell);
      for (let y = sy0; y < sy1 && y < H; y++) {
        for (let x = sx0; x < sx1 && x < fw; x++) {
          total++;
          if (!solid(f * fw + x, y)) continue;
          visible++;
          const i = at(f * fw + x, y);
          const key = ((data[i] >> 3) << 10) | ((data[i + 1] >> 3) << 5) | (data[i + 2] >> 3);
          const c = counts.get(key) ?? { n: 0, r: 0, g: 0, b: 0 };
          c.n++; c.r += data[i]; c.g += data[i + 1]; c.b += data[i + 2];
          counts.set(key, c);
        }
      }
      const o = ((cy * size * frames) + f * size + padX + cx) * 4;
      if (visible * 2 < total || counts.size === 0) continue; // mostly empty: transparent
      const best = [...counts.values()].sort((a, b) => b.n - a.n)[0];
      out.data[o] = Math.round(best.r / best.n);
      out.data[o + 1] = Math.round(best.g / best.n);
      out.data[o + 2] = Math.round(best.b / best.n);
      out.data[o + 3] = 255;
    }
  }
}

const dest = path.join('assets', 'sprites', `${name}.png`);
fs.writeFileSync(dest, PNG.sync.write(out));
console.log(`${input}: ${frames} frames, art ${boxW}×${boxH}px → ${cols}×${size} art pixels (one art pixel ≈ ${cell.toFixed(1)}px)`);
console.log(`Wrote ${dest} (${size * frames}×${size}). Check it at http://localhost:5173/?art`);
