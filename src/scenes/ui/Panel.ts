import type Phaser from 'phaser';
import { FILL } from './theme';

/**
 * A framed pixel panel: dark outline, bronze edge with a lighter top-left shine, notched
 * corners. Drawn with plain rectangles so it stays crisp at any size.
 */
export function drawPanel(
  g: Phaser.GameObjects.Graphics,
  x: number,
  y: number,
  w: number,
  h: number,
  opts: { fill?: number; alpha?: number; edge?: number; shine?: number | null } = {},
): void {
  const fill = opts.fill ?? FILL.panel;
  const edge = opts.edge ?? FILL.panelEdge;
  const alpha = opts.alpha ?? 0.92;
  const c = 4; // corner notch
  // Outline
  g.fillStyle(FILL.outline, alpha);
  g.fillRect(x + c, y, w - 2 * c, h);
  g.fillRect(x, y + c, w, h - 2 * c);
  g.fillRect(x + 2, y + 2, w - 4, h - 4);
  // Edge
  g.fillStyle(edge, alpha);
  g.fillRect(x + c, y + 2, w - 2 * c, h - 4);
  g.fillRect(x + 2, y + c, w - 4, h - 2 * c);
  // Shine on top and left (none for dull, locked panels)
  if (opts.shine !== null) {
    g.fillStyle(opts.shine ?? FILL.panelShine, alpha);
    g.fillRect(x + c, y + 2, w - 2 * c, 2);
    g.fillRect(x + 2, y + c, 2, h - 2 * c);
  }
  // Fill
  g.fillStyle(fill, alpha);
  g.fillRect(x + 6, y + 6, w - 12, h - 12);
}

/** A horizontal bar with a dark frame, filled to `ratio`. */
export function drawBar(g: Phaser.GameObjects.Graphics, x: number, y: number, w: number, h: number, ratio: number, color: number): void {
  g.fillStyle(FILL.outline).fillRect(x - 3, y - 3, w + 6, h + 6);
  g.fillStyle(FILL.panelEdge).fillRect(x - 1, y - 1, w + 2, h + 2);
  g.fillStyle(FILL.barBack).fillRect(x, y, w, h);
  g.fillStyle(color).fillRect(x, y, Math.round(w * Math.max(0, Math.min(1, ratio))), h);
  g.fillStyle(0xffffff, 0.18).fillRect(x, y, Math.round(w * Math.max(0, Math.min(1, ratio))), Math.max(1, Math.floor(h / 3)));
}
