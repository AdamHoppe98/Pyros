// Pixel sprites written as text (SPEC.md §11, interim art). Each frame is a list of
// equally long rows; each character is a palette colour, '.' is transparent.

export interface PixelArt {
  palette: Record<string, number>;
  frames: string[][];
}

export const TRANSPARENT = '.';

/** Problems with an art definition, as readable messages (empty when it's fine). */
export function validateArt(art: PixelArt): string[] {
  const errors: string[] = [];
  const first = art.frames[0];
  if (!first) return ['no frames'];
  const width = first[0]?.length ?? 0;
  art.frames.forEach((frame, f) => {
    if (frame.length !== first.length || frame.some((row) => row.length !== width)) {
      if (frame.length !== first.length) errors.push(`frame ${f}: size differs from frame 0`);
    }
    frame.forEach((row, r) => {
      if (row.length !== width) errors.push(`frame ${f}, row ${r}: ${row.length} wide, expected ${width}`);
      for (const ch of row) {
        if (ch !== TRANSPARENT && !(ch in art.palette)) errors.push(`frame ${f}, row ${r}: '${ch}' is not in the palette`);
      }
    });
  });
  return [...new Set(errors)];
}

/** A symmetric frame from its left half (each row plus its reverse). */
export function mirror(half: string[]): string[] {
  return half.map((row) => row + [...row].reverse().join(''));
}

/** Draw `top` over `base` with its top-left at (dx, dy); `.` in `top` lets the base show through. */
export function layer(base: string[], top: string[], dx = 0, dy = 0): string[] {
  return base.map((row, y) => {
    const over = top[y - dy];
    if (!over) return row;
    return [...row].map((ch, x) => {
      const c = over[x - dx];
      return c && c !== TRANSPARENT ? c : ch;
    }).join('');
  });
}

/** Swap characters, e.g. to flicker two flame colours. */
export function swapChars(frame: string[], map: Record<string, string>): string[] {
  return frame.map((row) => [...row].map((ch) => map[ch] ?? ch).join(''));
}

export function replaceRows(frame: string[], rows: Record<number, string>): string[] {
  return frame.map((row, i) => rows[i] ?? row);
}

/** Move the whole frame down one pixel (a bob in a walk cycle). */
export function shiftDown(frame: string[]): string[] {
  const width = frame[0]?.length ?? 0;
  return [TRANSPARENT.repeat(width), ...frame.slice(0, -1)];
}

/** A square grid of filled circles, drawn from the first layer to the last (outer to inner). */
export function circleGrid(size: number, layers: { radius: number; char: string }[]): string[] {
  const c = (size - 1) / 2;
  const rows: string[] = [];
  for (let y = 0; y < size; y++) {
    let row = '';
    for (let x = 0; x < size; x++) {
      const d = Math.hypot(x - c, y - c);
      let ch = TRANSPARENT;
      for (const layer of layers) if (d <= layer.radius) ch = layer.char;
      row += ch;
    }
    rows.push(row);
  }
  return rows;
}

/** Same shape, some colours replaced (bosses share templates in different colours). */
export function recolor(art: PixelArt, colors: Record<string, number>): PixelArt {
  return { palette: { ...art.palette, ...colors }, frames: art.frames };
}

/** Lighter or darker version of a colour: amount −1 (black) … 1 (white). */
export function shade(color: number, amount: number): number {
  const channel = (shift: number) => {
    const v = (color >> shift) & 0xff;
    const out = amount >= 0 ? v + (255 - v) * amount : v * (1 + amount);
    return Math.round(Math.min(255, Math.max(0, out))) << shift;
  };
  return channel(16) | channel(8) | channel(0);
}

/** The frame grown by one pixel on each side, with `char` around every drawn pixel. */
export function outline(frame: string[], char: string): string[] {
  const h = frame.length + 2;
  const w = (frame[0]?.length ?? 0) + 2;
  const at = (x: number, y: number) => frame[y - 1]?.[x - 1] ?? TRANSPARENT;
  const rows: string[] = [];
  for (let y = 0; y < h; y++) {
    let row = '';
    for (let x = 0; x < w; x++) {
      const own = at(x, y);
      if (own !== TRANSPARENT) row += own;
      else {
        let near = false;
        for (let dy = -1; dy <= 1 && !near; dy++) for (let dx = -1; dx <= 1; dx++) if (at(x + dx, y + dy) !== TRANSPARENT) near = true;
        row += near ? char : TRANSPARENT;
      }
    }
    rows.push(row);
  }
  return rows;
}

/** Move rows `from`..`to` (inclusive) `n` pixels right, e.g. a body leaning forward. */
export function shiftRight(frame: string[], from: number, to: number, n: number): string[] {
  return frame.map((row, i) => (i < from || i > to ? row : (TRANSPARENT.repeat(n) + row).slice(0, row.length)));
}
