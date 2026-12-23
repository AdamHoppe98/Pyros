import { describe, expect, it } from 'vitest';
import { createGrid, isOnBeam, sparkPulse } from './pylons';

const rules = { spacingPx: 200, beamWidthPx: 40, warningSeconds: 5, damage: 9999 };
const world = { x: 0, y: 0, width: 1000, height: 800 };
/** Pylons at x 100…900 and y 100…700. */
const grid = createGrid(world, rules, 1000, () => 0.5);

describe('createGrid', () => {
  it('covers the whole map, evenly spaced', () => {
    expect(grid.xs).toEqual([100, 300, 500, 700, 900]);
    expect(grid.ys).toEqual([100, 300, 500, 700]);
    expect(grid.fireAt).toBe(6000);
  });

  it('stays inside the map and leaves no gap wider than one step, wherever it starts', () => {
    for (const r of [0, 0.01, 0.37, 0.999]) {
      const g = createGrid(world, rules, 0, () => r);
      expect(g.xs[0]).toBeGreaterThanOrEqual(0);
      expect(g.xs[0]).toBeLessThan(200);
      expect(g.xs.at(-1)).toBeLessThanOrEqual(1000);
      expect(1000 - g.xs.at(-1)!).toBeLessThan(200);
    }
  });
});

describe('isOnBeam', () => {
  it('hits north, south, east and west of a pylon, and on it', () => {
    for (const p of [{ x: 300, y: 300 }, { x: 300, y: 200 }, { x: 300, y: 400 }, { x: 200, y: 300 }, { x: 400, y: 300 }]) {
      expect(isOnBeam(grid, p, 16)).toBe(true);
    }
  });

  it('is safe in the open squares', () => {
    expect(isOnBeam(grid, { x: 400, y: 400 }, 16)).toBe(false);
  });

  it('counts any part of your body', () => {
    expect(isOnBeam(grid, { x: 336, y: 400 }, 16)).toBe(true);
    expect(isOnBeam(grid, { x: 337, y: 400 }, 16)).toBe(false);
  });

  it('has no beam past the outermost pylons', () => {
    expect(isOnBeam(grid, { x: 300, y: 40 }, 16)).toBe(false);
    expect(isOnBeam(grid, { x: 960, y: 300 }, 16)).toBe(false);
  });
});

describe('sparkPulse', () => {
  const pulse = { everySeconds: 1, hurryEverySeconds: 0.4, hurrySeconds: 2 };

  it('shoots out and back once per pulse, and is gone when the beams fire', () => {
    expect(sparkPulse(grid, 1000, pulse)).toBeCloseTo(0);
    expect(sparkPulse(grid, 1500, pulse)).toBeCloseTo(1);
    expect(sparkPulse(grid, 6000, pulse)).toBe(0);
  });

  it('pulses faster at the end', () => {
    // 0.2 s before the beams is the middle of a fast pulse.
    expect(sparkPulse(grid, 5800, pulse)).toBeCloseTo(1);
  });
});
