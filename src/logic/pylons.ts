import type { Point, Rect } from './geometry';

// Pylon Grid (SPEC.md §4.6): pylons rise in a square grid over the whole map. They pulse short
// sparks north, south, east and west, then beams connect every pylon to its neighbours for one
// flash. Standing on a beam kills you; the open squares between them are safe.

export interface PylonRules {
  /** Between neighbouring pylons, centre to centre. */
  spacingPx: number;
  beamWidthPx: number;
  /** From the pylons rising to the beams. */
  warningSeconds: number;
  damage: number;
}

export interface PylonGrid {
  /** The columns' x and the rows' y; a pylon stands at every crossing. */
  xs: number[];
  ys: number[];
  spacingPx: number;
  halfWidth: number;
  /** Scene time (ms) when the pylons rose and when the beams fire. */
  startAt: number;
  fireAt: number;
  damage: number;
}

/** A grid over the whole map, shifted at random so the safe squares are never in the same place. */
export function createGrid(world: Rect, rules: PylonRules, now: number, rng: () => number): PylonGrid {
  const line = (from: number, length: number) => {
    const first = from + rng() * rules.spacingPx;
    const count = Math.floor((from + length - first) / rules.spacingPx) + 1;
    return Array.from({ length: count }, (_, i) => first + i * rules.spacingPx);
  };
  return {
    xs: line(world.x, world.width),
    ys: line(world.y, world.height),
    spacingPx: rules.spacingPx,
    halfWidth: rules.beamWidthPx / 2,
    startAt: now,
    fireAt: now + rules.warningSeconds * 1000,
    damage: rules.damage,
  };
}

/** Is any part of the player on a beam? Beams run between pylons only, so not past the outermost ones. */
export function isOnBeam(grid: PylonGrid, p: Point, radius: number): boolean {
  const reach = grid.halfWidth + radius;
  const near = (lines: number[], v: number) => lines.some((l) => Math.abs(l - v) <= reach);
  const between = (lines: number[], v: number) => v >= lines[0]! - reach && v <= lines[lines.length - 1]! + reach;
  return (near(grid.xs, p.x) && between(grid.ys, p.y)) || (near(grid.ys, p.y) && between(grid.xs, p.x));
}

/** How far the sparks reach right now (0–1): they shoot out and fade, faster in the last stretch. */
export function sparkPulse(
  grid: PylonGrid, now: number, pulse: { everySeconds: number; hurryEverySeconds: number; hurrySeconds: number },
): number {
  const left = (grid.fireAt - now) / 1000;
  if (left <= 0) return 0;
  const every = left <= pulse.hurrySeconds ? pulse.hurryEverySeconds : pulse.everySeconds;
  const t = 1 - ((left / every) % 1);
  return Math.sin(Math.min(1, t) * Math.PI);
}
