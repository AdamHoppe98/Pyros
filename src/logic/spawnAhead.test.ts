import { describe, expect, it } from 'vitest';
import type { Rect } from './geometry';
import { pickSpawnPointAhead } from './spawnAhead';

const world: Rect = { x: 0, y: 0, width: 4000, height: 4000 };
const view: Rect = { x: 1360, y: 1640, width: 1280, height: 720 };
const margin = 64;

function seededRng(seed: number): () => number {
  let s = seed;
  return () => ((s = (s * 1664525 + 1013904223) % 4294967296) / 4294967296);
}

const inside = (r: Rect, p: { x: number; y: number }) =>
  p.x >= r.x && p.x <= r.x + r.width && p.y >= r.y && p.y <= r.y + r.height;

describe('pickSpawnPointAhead', () => {
  const center = { x: view.x + view.width / 2, y: view.y + view.height / 2 };

  for (const [name, heading] of [
    ['right', { x: 1, y: 0 }],
    ['up', { x: 0, y: -1 }],
    ['down-left', { x: -Math.SQRT1_2, y: Math.SQRT1_2 }],
  ] as const) {
    it(`spawns off-screen, inside the map and ahead of the player (moving ${name})`, () => {
      const rng = seededRng(11);
      for (let i = 0; i < 300; i++) {
        const p = pickSpawnPointAhead(view, world, margin, heading, 0.8, rng)!;
        expect(inside(world, p)).toBe(true);
        expect(inside(view, p)).toBe(false);
        const ahead = (p.x - center.x) * heading.x + (p.y - center.y) * heading.y;
        expect(ahead).toBeGreaterThan(0);
      }
    });
  }

  it('gives null when the spot ahead is outside the map (running into a wall)', () => {
    const atRightEdge: Rect = { x: 2720, y: 1640, width: 1280, height: 720 };
    const rng = seededRng(5);
    for (let i = 0; i < 50; i++) {
      expect(pickSpawnPointAhead(atRightEdge, world, margin, { x: 1, y: 0 }, 0.3, rng)).toBeNull();
    }
  });

  it('gives null when standing still', () => {
    expect(pickSpawnPointAhead(view, world, margin, { x: 0, y: 0 }, 0.8, Math.random)).toBeNull();
  });
});
