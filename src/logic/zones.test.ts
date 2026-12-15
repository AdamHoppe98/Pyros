import { describe, expect, it } from 'vitest';
import type { Rect } from './geometry';
import { isInZone, placeZones, zoneProgress, type Zone } from './zones';

const world: Rect = { x: 0, y: 0, width: 4000, height: 4000 };
const rng = (() => {
  let s = 9;
  return () => ((s = (s * 1664525 + 1013904223) % 4294967296) / 4294967296);
})();

describe('placeZones', () => {
  const opts = { count: 5, spreadPx: 260, aheadPx: 220, behindPx: 150 };
  const right = { x: 1, y: 0 };

  it('puts one zone on the player, one ahead, one behind, the rest nearby', () => {
    const player = { x: 2000, y: 2000 };
    const zones = placeZones(player, right, opts, world, rng);
    expect(zones).toHaveLength(5);
    expect(zones[0]).toEqual(player);
    expect(zones[1]).toEqual({ x: 2220, y: 2000 });
    expect(zones[2]).toEqual({ x: 1850, y: 2000 });
    for (const z of zones) expect(Math.hypot(z.x - player.x, z.y - player.y)).toBeLessThanOrEqual(260 + 1e-6);
  });

  it('follows the direction of movement', () => {
    const zones = placeZones({ x: 2000, y: 2000 }, { x: 0, y: -1 }, opts, world, rng);
    expect(zones[1]!.y).toBeCloseTo(1780);
    expect(zones[2]!.y).toBeCloseTo(2150);
  });

  it('still works with fewer than 3 zones', () => {
    expect(placeZones({ x: 2000, y: 2000 }, right, { ...opts, count: 2 }, world, rng)).toHaveLength(2);
  });

  it('keeps zones inside the map', () => {
    const zones = placeZones({ x: 10, y: 10 }, { x: -1, y: 0 }, { ...opts, count: 20 }, world, rng);
    for (const z of zones) {
      expect(z.x).toBeGreaterThanOrEqual(0);
      expect(z.y).toBeGreaterThanOrEqual(0);
    }
  });
});

describe('zone timing', () => {
  const zone: Zone = { x: 0, y: 0, radius: 70, startAt: 1000, detonateAt: 2200, damage: 20 };

  it('grows from 0 to 1 between start and detonation', () => {
    expect(zoneProgress(zone, 1000)).toBe(0);
    expect(zoneProgress(zone, 1600)).toBeCloseTo(0.5);
    expect(zoneProgress(zone, 9999)).toBe(1);
  });
});

describe('isInZone', () => {
  const zone: Zone = { x: 0, y: 0, radius: 70, startAt: 0, detonateAt: 1, damage: 20 };

  it('counts the player as inside when their body touches the circle', () => {
    expect(isInZone(zone, { x: 80, y: 0 }, 16)).toBe(true);
    expect(isInZone(zone, { x: 90, y: 0 }, 16)).toBe(false);
  });
});
