import type { Point } from './geometry';

// Shatter Lines (SPEC.md §4.6): long parallel lines across the ground, one through the player.
// A core widens from each line's middle to its edges; then the lines burst and hurt you if
// you're on one. The gaps between them are the safe ground.

export interface IceLine {
  x1: number;
  y1: number;
  x2: number;
  y2: number;
  halfWidth: number;
  /** Scene time (ms) when it appeared and when it bursts. */
  startAt: number;
  detonateAt: number;
  damage: number;
}

export interface LinePlacement {
  count: number;
  /** Centre to centre. */
  gapPx: number;
  lengthPx: number;
}

/**
 * `count` parallel lines at `angle`, `gapPx` apart, centred on the player along their length.
 * The player stands on one of them, picked at random, so the safe side isn't always the same.
 */
export function placeLines(player: Point, angle: number, opts: LinePlacement, rng: () => number): Omit<IceLine, 'halfWidth' | 'startAt' | 'detonateAt' | 'damage'>[] {
  const dir = { x: Math.cos(angle), y: Math.sin(angle) };
  const normal = { x: -dir.y, y: dir.x };
  const onPlayer = Math.min(opts.count - 1, Math.floor(rng() * opts.count));
  const half = opts.lengthPx / 2;
  return Array.from({ length: opts.count }, (_, i) => {
    const offset = (i - onPlayer) * opts.gapPx;
    const cx = player.x + normal.x * offset;
    const cy = player.y + normal.y * offset;
    return { x1: cx - dir.x * half, y1: cy - dir.y * half, x2: cx + dir.x * half, y2: cy + dir.y * half };
  });
}

/** 0 when the line appears, 1 when it bursts: how far the core has widened. */
export function lineProgress(line: IceLine, now: number): number {
  return Math.min(1, Math.max(0, (now - line.startAt) / (line.detonateAt - line.startAt)));
}

/** The player is hit if any part of their body is on the line (a band; nothing past its ends). */
export function isOnLine(line: IceLine, p: Point, radius: number): boolean {
  const dx = line.x2 - line.x1;
  const dy = line.y2 - line.y1;
  const lengthSq = dx * dx + dy * dy;
  const t = ((p.x - line.x1) * dx + (p.y - line.y1) * dy) / lengthSq;
  if (t < 0 || t > 1) return false;
  const across = Math.abs((p.x - line.x1) * dy - (p.y - line.y1) * dx) / Math.sqrt(lengthSq);
  return across <= line.halfWidth + radius;
}
