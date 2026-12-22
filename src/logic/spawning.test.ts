import { describe, expect, it } from 'vitest';
import type { Rect } from './geometry';
import { pickSpawnPoint, spawnIntervalAt, takeWhole, viewAround } from './spawning';

const world: Rect = { x: 0, y: 0, width: 4000, height: 4000 };
const margin = 64;

function inside(r: Rect, p: { x: number; y: number }): boolean {
  return p.x >= r.x && p.x <= r.x + r.width && p.y >= r.y && p.y <= r.y + r.height;
}

/** Deterministic pseudo-random sequence so the tests cover many spawn points. */
function seededRng(seed: number): () => number {
  let s = seed;
  return () => {
    s = (s * 1664525 + 1013904223) % 4294967296;
    return s / 4294967296;
  };
}

describe('pickSpawnPoint', () => {
  const views: Record<string, Rect> = {
    'middle of the map': { x: 1500, y: 1500, width: 1280, height: 720 },
    'top-left corner': { x: 0, y: 0, width: 1280, height: 720 },
    'bottom-right corner': { x: 2720, y: 3280, width: 1280, height: 720 },
  };

  for (const [name, view] of Object.entries(views)) {
    it(`spawns off-screen and inside the map (${name})`, () => {
      const rng = seededRng(42);
      for (let i = 0; i < 500; i++) {
        const p = pickSpawnPoint(view, world, margin, rng);
        expect(inside(world, p)).toBe(true);
        expect(inside(view, p)).toBe(false);
      }
    });
  }

  it('never uses a side that lies outside the map', () => {
    const view = views['top-left corner']!;
    const rng = seededRng(7);
    for (let i = 0; i < 500; i++) {
      const p = pickSpawnPoint(view, world, margin, rng);
      const right = p.x > view.x + view.width;
      const below = p.y > view.y + view.height;
      expect(right || below).toBe(true);
    }
  });
});

describe('spawnIntervalAt', () => {
  const ramp = { startIntervalSeconds: 1, minIntervalSeconds: 0.25, rampSeconds: 300 };

  it('starts at the start interval', () => {
    expect(spawnIntervalAt(0, ramp)).toBe(1);
  });

  it('is halfway between at half the ramp', () => {
    expect(spawnIntervalAt(150, ramp)).toBeCloseTo(0.625);
  });

  it('stays at the minimum after the ramp', () => {
    expect(spawnIntervalAt(10_000, ramp)).toBe(0.25);
  });
});

describe('viewAround', () => {
  const size = { width: 1280, height: 720 };

  it('centres the view on the point', () => {
    expect(viewAround({ x: 2000, y: 2000 }, size)).toEqual({ x: 1360, y: 1640, width: 1280, height: 720 });
  });

  it('reaches past the map edges, like the camera does', () => {
    expect(viewAround({ x: 10, y: 3990 }, size)).toEqual({ x: -630, y: 3630, width: 1280, height: 720 });
  });

  it('still spawns inside the map when the view reaches past the bottom edge', () => {
    const view = viewAround({ x: 2000, y: 3990 }, size);
    const rng = seededRng(7);
    for (let i = 0; i < 200; i++) expect(inside(world, pickSpawnPoint(view, world, margin, rng))).toBe(true);
  });
});

describe('takeWhole', () => {
  it('spawns whole monsters and carries the fraction over', () => {
    let carry = 0;
    const counts: number[] = [];
    for (let i = 0; i < 4; i++) {
      const r = takeWhole(carry, 0.5);
      counts.push(r.count);
      carry = r.carry;
    }
    expect(counts).toEqual([0, 1, 0, 1]);
  });

  it('spawns a pack when the amount is above 1', () => {
    expect(takeWhole(0, 2)).toEqual({ count: 2, carry: 0 });
    expect(takeWhole(0.5, 1.5)).toEqual({ count: 2, carry: 0 });
  });
});
