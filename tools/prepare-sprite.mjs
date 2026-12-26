#!/usr/bin/env node
// Clean up AI-made sprite sheets for the game (docs/ART_PROMPTS.md):
//
//   npm run sprite -- <name> --size <pixels> [--frame <pixels>] <sheet.png:frames[:flip][:use=…][:at=…][:rows=…][:black]> [ … ]
//
// Each sheet holds <frames> frames side by side. Add `:flip` to mirror a sheet whose
// character faces left (the game's art faces right), `:use=0-1` or `:use=0,2,3` to take
// only some of a sheet's frames (counted from 0), and `:fit` to scale an upright sheet (e.g. a
// walk) so the figure is exactly as tall as in the first sheet, instead of by measured pixel size. All frames of all sheets end up in one strip
// of square frames, <frame> pixels each (default: <size>), written to assets/sprites/<name>.png.
// `:at=0-620,620-1341,1342-1867` gives each frame's own columns [start, end) in the image, for poses
// that aren't evenly spaced (each is then lined up by its own feet), or to leave out something
// painted next to him, such as a thrown fireball. `0-746@396` also says which column is his middle,
// for a pose where the feet don't show it (a dash with a fire trail). With `:at`, `:rows=180-518`
// gives the top of his head and his ground line [start, end), when embers fly above or below him.
// `:black` makes a black background transparent, from the edges inward (dark parts inside him stay).
//
// - The first sheet sets the scale: its art is snapped to a grid <size> pixels tall.
//   Image tools often draw later sheets at a different pixel size, so each sheet's own art
//   pixel size is measured (the most common run of same-coloured pixels) and later sheets
//   are scaled so one art pixel matches the first sheet's. The character keeps his size.
// - Every sheet is lined up by the character's feet: the bottom of the art sits on the same
//   line, and the middle of the lowest quarter (robe, feet) sits in the middle of the frame.
//   So separate images (idle, cast, dash …) don't make the character jump.
//   With --center (for effects: fireballs, explosions, smoke) each frame's art is centred in
//   its frame instead, and --size is the biggest side (width or height) of the biggest frame,
//   so long flames aren't cut off. Effect frames are found by the empty gaps between them,
//   because image tools often space them unevenly (a growing explosion gets wider frames).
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
const center = args.includes('--center');
const frame = flag('frame') ?? size;
if (!name || sheetArgs.length === 0 || frame < size) {
  console.error('Usage: npm run sprite -- <name> --size <pixels> [--frame <pixels>] <sheet.png:frames> [<sheet.png:frames> …]');
  console.error('Example: npm run sprite -- player --size 32 --frame 40 "assets/source/idle.png:6" "assets/source/cast.png:3"');
  process.exit(1);
}

const sheets = sheetArgs.map((arg) => {
  const m = arg.match(/^(.*?):(\d+)((?::flip|:fit|:use=[\d,-]+|:at=[\d,@-]+|:rows=\d+-\d+|:black)*)$/);
  if (!m) {
    console.error(`"${arg}": add the number of frames after a colon, e.g. "${arg}:6"`);
    process.exit(1);
  }
  const png = PNG.sync.read(fs.readFileSync(m[1]));
  const frames = Number(m[2]);
  if (m[3].includes(':black')) clearBlack(png);
  const flipped = m[3].includes(':flip');
  if (flipped) mirrorFrames(png, frames);
  const useArg = m[3].match(/:use=([\d,-]+)/)?.[1];
  const use = useArg ? parseFrameList(useArg) : [...Array(frames).keys()];
  const at = m[3].match(/:at=([\d,@-]+)/)?.[1].split(',').map((r) => r.split(/[-@]/).map(Number));
  if (at && (flipped || center || at.length !== frames || at.some(([a, b]) => !(a < b && b <= png.width)))) {
    console.error(`"${arg}": :at needs ${frames} column ranges inside the image, and doesn't go with :flip or --center.`);
    process.exit(1);
  }
  const rows = m[3].match(/:rows=(\d+)-(\d+)/)?.slice(1).map(Number);
  if (rows && (!at || rows[0] >= rows[1] || rows[1] > png.height)) {
    console.error(`"${arg}": :rows needs :at and a range of rows inside the image.`);
    process.exit(1);
  }
  if (use.some((f) => f >= frames)) {
    console.error(`"${arg}": :use asks for a frame past the last one (${frames - 1}).`);
    process.exit(1);
  }
  return { file: m[1], frames, png, flipped, use, columns: at, rows, fit: m[3].includes(':fit') };
});

/** "0-1" → [0, 1]; "0,2,3" → [0, 2, 3]. */
function parseFrameList(text) {
  return text.split(',').flatMap((part) => {
    const [a, b] = part.split('-').map(Number);
    return b === undefined ? [a] : Array.from({ length: b - a + 1 }, (_, i) => a + i);
  });
}

/** Make a black background transparent: near-black pixels connected to the image's edge. His outline is a bit lighter. */
function clearBlack({ width: W, height: H, data }) {
  const seen = new Uint8Array(W * H);
  const stack = [];
  const visit = (x, y) => {
    const p = y * W + x;
    if (x < 0 || y < 0 || x >= W || y >= H || seen[p]) return;
    if (Math.max(data[p * 4], data[p * 4 + 1], data[p * 4 + 2]) > 9) return;
    seen[p] = 1;
    stack.push(p);
  };
  for (let x = 0; x < W; x++) { visit(x, 0); visit(x, H - 1); }
  for (let y = 0; y < H; y++) { visit(0, y); visit(W - 1, y); }
  while (stack.length) {
    const p = stack.pop(), x = p % W, y = (p - x) / W;
    data[p * 4 + 3] = 0;
    visit(x - 1, y); visit(x + 1, y); visit(x, y - 1); visit(x, y + 1);
  }
}

/** Mirror every frame of a sheet left-to-right, in place. */
function mirrorFrames(png, frames) {
  const { width: W, height: H, data } = png;
  const fw = Math.floor(W / frames);
  for (let f = 0; f < frames; f++) {
    for (let y = 0; y < H; y++) {
      for (let x = 0; x < fw / 2; x++) {
        const a = (y * W + f * fw + x) * 4;
        const b = (y * W + f * fw + (fw - 1 - x)) * 4;
        for (let k = 0; k < 4; k++) [data[a + k], data[b + k]] = [data[b + k], data[a + k]];
      }
    }
  }
}

/**
 * Where each frame sits in the sheet, as [start, end) columns: groups of columns with art,
 * merged across the smallest gaps until there are `frames` of them. Falls back to equal widths
 * (with a warning) when the art doesn't separate into that many groups.
 */
function findFrames(W, H, frames, solid) {
  const filled = [];
  for (let x = 0; x < W; x++) {
    let any = false;
    for (let y = 0; y < H && !any; y++) any = solid(x, y);
    filled.push(any);
  }
  let groups = [];
  for (let x = 0; x < W; x++) {
    if (!filled[x]) continue;
    if (groups.length && groups.at(-1)[1] === x) groups.at(-1)[1] = x + 1;
    else groups.push([x, x + 1]);
  }
  while (groups.length > frames) {
    let best = 1;
    for (let i = 1; i < groups.length; i++) if (groups[i][0] - groups[i - 1][1] < groups[best][0] - groups[best - 1][1]) best = i;
    groups[best - 1] = [groups[best - 1][0], groups[best][1]];
    groups.splice(best, 1);
  }
  if (groups.length < frames) return null;
  // Give each frame the empty space up to halfway to its neighbours.
  return groups.map(([a, b], i) => [
    i === 0 ? 0 : Math.ceil((groups[i - 1][1] + a) / 2),
    i === groups.length - 1 ? W : Math.ceil((b + groups[i + 1][0]) / 2),
  ]);
}

function analyse(sheet) {
  const { width: W, height: H, data } = sheet.png;
  const at = (x, y) => (y * W + x) * 4;
  const solid = (x, y) => {
    const i = at(x, y);
    const magenta = data[i] >= 235 && data[i + 2] >= 235 && data[i + 1] <= 40;
    return data[i + 3] >= 128 && !magenta;
  };
  const fw = Math.floor(W / sheet.frames);
  let ranges = center ? findFrames(W, H, sheet.frames, solid) : null;
  if (!ranges) {
    if (center) console.warn(`${sheet.file}: couldn't find ${sheet.frames} separate frames by their gaps; splitting into equal widths.`);
    if (W % sheet.frames !== 0) console.warn(`${sheet.file}: ${W}px doesn't split evenly into ${sheet.frames} frames; the last pixels are dropped.`);
    ranges = Array.from({ length: sheet.frames }, (_, f) => [f * fw, (f + 1) * fw]);
  }
  if (center) {
    // Effects: each frame is centred on its own art.
    const boxes = ranges.map(([a, b]) => {
      let x0 = b, y0 = H, x1 = -1, y1 = -1;
      for (let y = 0; y < H; y++) for (let x = a; x < b; x++) if (solid(x, y)) { x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y); }
      return x1 < 0 ? { x0: a, y0: 0, x1: b - 1, y1: H - 1 } : { x0, y0, x1, y1 };
    });
    const used = sheet.use.map((f) => boxes[f]);
    const biggest = Math.max(...used.map((b) => Math.max(b.x1 - b.x0 + 1, b.y1 - b.y0 + 1)));
    return {
      ...sheet, W, H, data, at, solid, ranges, boxes, biggest, pixel: artPixelSize(sheet.png),
      box: { x0: 0, y0: 0, x1: biggest - 1, y1: biggest - 1 },
    };
  }
  if (sheet.columns) return analyseColumns(sheet, { W, H, data, at, solid });
  let x0 = fw, y0 = H, x1 = -1, y1 = -1;
  for (const f of sheet.use)
    for (let y = 0; y < H; y++)
      for (let x = 0; x < fw; x++)
        if (solid(f * fw + x, y)) { x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y); }
  if (x1 < 0) { console.error(`${sheet.file}: no visible pixels.`); process.exit(1); }
  // Horizontal anchor: the middle of the art in the lowest quarter (robe and feet), over all frames.
  const xs = [];
  const footTop = y1 - Math.floor((y1 - y0 + 1) / 4);
  for (const f of sheet.use)
    for (let y = footTop; y <= y1; y++)
      for (let x = x0; x <= x1; x++) if (solid(f * fw + x, y)) xs.push(x);
  xs.sort((a, b) => a - b);
  return { ...sheet, W, H, data, fw, at, solid, ranges, box: { x0, y0, x1, y1 }, anchorX: xs[Math.floor(xs.length / 2)] + 0.5, baseY: y1 + 1, pixel: artPixelSize(sheet.png) };
}

/** A sheet with `:at` columns: the same ground line for all frames, but each has its own feet to line up by. */
function analyseColumns(sheet, { W, H, data, at, solid }) {
  const ranges = sheet.columns;
  let y0 = H, y1 = -1, widest = 0;
  for (const f of sheet.use) {
    let x0 = W, x1 = -1;
    for (let y = 0; y < H; y++)
      for (let x = ranges[f][0]; x < ranges[f][1]; x++)
        if (solid(x, y)) { x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y); }
    if (x1 < 0) { console.error(`${sheet.file}: no visible pixels in columns ${ranges[f].slice(0, 2).join('-')}.`); process.exit(1); }
    widest = Math.max(widest, x1 - x0 + 1);
  }
  if (sheet.rows) [y0, y1] = [sheet.rows[0], sheet.rows[1] - 1];
  const footTop = y1 - Math.floor((y1 - y0 + 1) / 4);
  const feet = ranges.map(([a, b, middle]) => {
    if (middle !== undefined) return middle + 0.5;
    const xs = [];
    for (let y = footTop; y <= y1; y++) for (let x = a; x < b; x++) if (solid(x, y)) xs.push(x);
    xs.sort((p, q) => p - q);
    return (xs[Math.floor(xs.length / 2)] ?? (a + b) / 2) + 0.5;
  });
  return { ...sheet, W, H, data, at, solid, ranges, feet, box: { x0: 0, y0, x1: widest - 1, y1 }, baseY: y1 + 1, pixel: artPixelSize(sheet.png) };
}

/**
 * The size of one art pixel in the image: the most common length of a run of same-coloured
 * pixels along a row (runs under 6px are noise), averaged over runs close to it.
 */
function artPixelSize({ width: W, height: H, data }) {
  const hist = new Map();
  const visible = (i) => data[i + 3] >= 128;
  const same = (i, j) => visible(i) && visible(j) && Math.abs(data[i] - data[j]) + Math.abs(data[i + 1] - data[j + 1]) + Math.abs(data[i + 2] - data[j + 2]) < 30;
  for (let y = 0; y < H; y += 2) {
    let run = 1;
    for (let x = 1; x < W; x++) {
      const i = (y * W + x) * 4;
      if (same(i, i - 4)) run++;
      else {
        if (visible(i - 4) && run >= 6 && run <= 60) hist.set(run, (hist.get(run) ?? 0) + 1);
        run = 1;
      }
    }
  }
  let mode = 0, best = -1;
  for (const [r, n] of hist) if (n > best) { mode = r; best = n; }
  let sum = 0, count = 0;
  for (const [r, n] of hist) if (r >= mode * 0.8 && r <= mode * 1.2) { sum += r * n; count += n; }
  return count ? sum / count : mode;
}

const analysed = sheets.map(analyse);
const first = analysed[0];
// First sheet: source pixels per output pixel (by height, or by the biggest side for effects).
const cell = (center ? first.biggest : first.box.y1 - first.box.y0 + 1) / size;
// Later sheets: the same output pixel covers the same number of *art* pixels.
for (const s of analysed) {
  s.cell = s.fit
    ? (s.box.y1 - s.box.y0 + 1) / size // as tall as the first sheet's figure
    : cell * (s.pixel / first.pixel);
}
const totalFrames = analysed.reduce((n, s) => n + s.use.length, 0);
const out = new PNG({ width: frame * totalFrames, height: frame });
const baseRow = Math.round((frame + size) / 2); // the character's feet land on this row
const midCol = frame / 2;
/** Source point that lands on the output frame's anchor (feet, or the middle for effects), in sheet pixels. */
function anchorOf(s, f) {
  if (center) {
    const b = s.boxes[f];
    return { x: (b.x0 + b.x1 + 1) / 2, y: (b.y0 + b.y1 + 1) / 2 + (baseRow - frame / 2) * s.cell };
  }
  return { x: s.feet ? s.feet[f] : s.ranges[f][0] + s.anchorX, y: s.baseY };
}

let outFrame = 0;
for (const s of analysed) {
  for (const f of s.use) {
    const anchor = anchorOf(s, f);
    const [lo, hi] = s.ranges[f]; // this frame's columns in the sheet
    for (let cy = 0; cy < frame; cy++) {
      for (let cx = 0; cx < frame; cx++) {
        const sx0 = Math.floor(anchor.x + (cx - midCol) * s.cell);
        const sy0 = Math.floor(anchor.y - (baseRow - cy) * s.cell);
        const sx1 = Math.floor(anchor.x + (cx + 1 - midCol) * s.cell);
        const sy1 = Math.floor(anchor.y - (baseRow - cy - 1) * s.cell);
        const counts = new Map();
        let total = 0, visible = 0;
        for (let y = Math.max(0, sy0); y < Math.min(s.H, sy1); y++) {
          for (let x = Math.max(lo, sx0); x < Math.min(hi, sx1); x++) {
            total++;
            if (!s.solid(x, y)) continue;
            visible++;
            const i = s.at(x, y);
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
    outFrame++;
  }
}

// Image tools sometimes let a wide pose spill into the next frame's box. Remove small loose
// pieces that touch a frame's left or right edge (well under the size of the main figure).
let removed = 0;
for (let f = 0; f < totalFrames; f++) {
  const seen = new Uint8Array(frame * frame);
  const idx = (x, y) => (y * frame * totalFrames + f * frame + x) * 4;
  const pieces = [];
  for (let y = 0; y < frame; y++) {
    for (let x = 0; x < frame; x++) {
      if (seen[y * frame + x] || out.data[idx(x, y) + 3] === 0) continue;
      const stack = [[x, y]], cells = [];
      let touchesSide = false;
      seen[y * frame + x] = 1;
      while (stack.length) {
        const [cx, cy] = stack.pop();
        cells.push([cx, cy]);
        if (cx === 0 || cx === frame - 1) touchesSide = true;
        for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) {
          const nx = cx + dx, ny = cy + dy;
          if (nx < 0 || ny < 0 || nx >= frame || ny >= frame || seen[ny * frame + nx] || out.data[idx(nx, ny) + 3] === 0) continue;
          seen[ny * frame + nx] = 1;
          stack.push([nx, ny]);
        }
      }
      pieces.push({ cells, touchesSide });
    }
  }
  const biggest = Math.max(0, ...pieces.map((p) => p.cells.length));
  for (const p of pieces) {
    if (!p.touchesSide || p.cells.length > biggest * 0.15) continue;
    for (const [x, y] of p.cells) out.data[idx(x, y) + 3] = 0;
    removed += p.cells.length;
  }
}
if (removed) console.log(`Removed ${removed} stray pixels that spilled in from neighbouring frames.`);

const dest = path.join('assets', 'sprites', `${name}.png`);
fs.writeFileSync(dest, PNG.sync.write(out));
for (const s of analysed) {
  const { x0, y0, x1, y1 } = s.box;
  console.log(`${s.file}${s.flipped ? ' (mirrored)' : ''}${s.fit ? ' (fitted to height)' : ''}: ${s.use.length} of ${s.frames} frames, art pixel ≈ ${s.pixel.toFixed(1)}px, art ${x1 - x0 + 1}×${y1 - y0 + 1}px → about ${Math.round((x1 - x0 + 1) / s.cell)}×${Math.round((y1 - y0 + 1) / s.cell)} pixels in the game`);
}
console.log(`Wrote ${dest}: ${totalFrames} frames of ${frame}×${frame}.`);
console.log('Check it at http://localhost:5173/?art');
