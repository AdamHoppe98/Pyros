import { describe, expect, it } from 'vitest';
import { createGrid, isOnBeam, sparkPulse } from './pylons';

const rules = { spacingPx: 200, beamWidthPx: 40, warningSeconds: 5, damage: 9999 };
const world = { x: 0, y: 0, width: 1000, height: 800 };
/** Pylons at x 0…1000 and y 0…800. */
const grid = createGrid(world, rules, 1000);

describe('createGrid', () => {
  it('runs from map edge to map edge, evenly spaced', () => {
    expect(grid.xs).toEqual([0, 200, 400, 600, 800, 1000]);
    expect(grid.ys).toEqual([0, 200, 400, 600, 800]);
    expect(grid.fireAt).toBe(6000);
  });

  it('stretches the spacing a little when the map is no whole number of steps wide', () => {
    const g = createGrid({ ...world, width: 1050 }, rules, 0);
    expect(g.xs).toHaveLength(6);
    expect(g.xs.at(-1)).toBe(1050);
    expect(g.xs[1]).toBeCloseTo(210);
  });
});

describe('isOnBeam', () => {
  it('hits north, south, east and west of a pylon, and on it', () => {
    for (const p of [{ x: 400, y: 400 }, { x: 400, y: 300 }, { x: 400, y: 500 }, { x: 300, y: 400 }, { x: 500, y: 400 }]) {
      expect(isOnBeam(grid, p, 16)).toBe(true);
    }
  });

  it('is safe in the open squares', () => {
    expect(isOnBeam(grid, { x: 300, y: 300 }, 16)).toBe(false);
  });

  it('counts any part of your body', () => {
    expect(isOnBeam(grid, { x: 236, y: 300 }, 16)).toBe(true);
    expect(isOnBeam(grid, { x: 237, y: 300 }, 16)).toBe(false);
  });

  it('kills you when you hug the edge of the map, and in its corners', () => {
    for (const p of [{ x: 300, y: 16 }, { x: 984, y: 300 }, { x: 16, y: 300 }, { x: 300, y: 784 }, { x: 16, y: 16 }]) {
      expect(isOnBeam(grid, p, 16)).toBe(true);
    }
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
