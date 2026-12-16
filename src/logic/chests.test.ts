import { describe, expect, it } from 'vitest';
import type { Rect } from './geometry';
import { edgeIndicator, openChest, pickChestPoint } from './chests';

describe('openChest', () => {
  const reward = { heal: 30, shield: 30 };

  it('heals and adds shield', () => {
    expect(openChest({ hp: 50, maxHp: 100, shield: 0 }, reward)).toEqual({ hp: 80, maxHp: 100, shield: 30 });
  });

  it('never heals above max HP', () => {
    expect(openChest({ hp: 90, maxHp: 100, shield: 0 }, reward).hp).toBe(100);
  });

  it('caps the shield at half of max HP', () => {
    expect(openChest({ hp: 100, maxHp: 100, shield: 35 }, reward).shield).toBe(50);
  });
});

describe('pickChestPoint', () => {
  const world: Rect = { x: 0, y: 0, width: 4000, height: 4000 };
  const rng = (() => {
    let s = 3;
    return () => ((s = (s * 1664525 + 1013904223) % 4294967296) / 4294967296);
  })();

  for (const [name, player] of [
    ['middle', { x: 2000, y: 2000 }],
    ['corner', { x: 50, y: 50 }],
  ] as const) {
    it(`lands inside the map, between the min and max distance (${name})`, () => {
      for (let i = 0; i < 300; i++) {
        const p = pickChestPoint(player, world, { minDistance: 500, maxDistance: 1200, edgeMargin: 80 }, rng);
        expect(p.x).toBeGreaterThanOrEqual(80);
        expect(p.x).toBeLessThanOrEqual(3920);
        expect(p.y).toBeGreaterThanOrEqual(80);
        expect(p.y).toBeLessThanOrEqual(3920);
        const d = Math.hypot(p.x - player.x, p.y - player.y);
        expect(d).toBeGreaterThanOrEqual(500 - 1e-6);
        expect(d).toBeLessThanOrEqual(1200 + 1e-6);
      }
    });
  }
});

describe('edgeIndicator', () => {
  const view: Rect = { x: 0, y: 0, width: 1280, height: 720 };

  it('is null when the target is on screen', () => {
    expect(edgeIndicator(view, { x: 600, y: 300 }, 30)).toBeNull();
  });

  it('sits on the right edge, pointing right, for a target to the right', () => {
    const ind = edgeIndicator(view, { x: 3000, y: 360 }, 30)!;
    expect(ind.x).toBeCloseTo(1250);
    expect(ind.y).toBeCloseTo(360);
    expect(ind.angle).toBeCloseTo(0);
  });

  it('can sit part of the way out from the middle, e.g. halfway to the edge', () => {
    const ind = edgeIndicator(view, { x: 3000, y: 360 }, 30, 0.5)!;
    expect(ind.x).toBeCloseTo(640 + (1250 - 640) / 2);
    expect(ind.y).toBeCloseTo(360);
    expect(ind.angle).toBeCloseTo(0);
  });

  it('stays inside the margin for a target far up and left', () => {
    const ind = edgeIndicator(view, { x: -5000, y: -5000 }, 30)!;
    expect(ind.x).toBeGreaterThanOrEqual(30);
    expect(ind.y).toBeGreaterThanOrEqual(30);
    expect(ind.angle).toBeLessThan(0);
  });

  it('returns screen coordinates for a scrolled view', () => {
    const scrolled: Rect = { x: 1000, y: 1000, width: 1280, height: 720 };
    const ind = edgeIndicator(scrolled, { x: 1640, y: 5000 }, 30)!;
    expect(ind.x).toBeCloseTo(640);
    expect(ind.y).toBeCloseTo(690);
  });
});
