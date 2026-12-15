import { describe, expect, it } from 'vitest';
import type { Rect } from './geometry';
import { isInZone, placeZones, zoneProgress, type Zone } from './zones';

const world: Rect = { x: 0, y: 0, width: 4000, height: 4000 };
const rng = (() => {
  let s = 9;
  return () => ((s = (s * 1664525 + 1013904223) % 4294967296) / 4294967296);
})();

describe('placeZones', () => {
  it('puts the first zone on the player and the rest nearby', () => {
    const player = { x: 2000, y: 2000 };
    const zones = placeZones(player, 5, 260, world, rng);
    expect(zones).toHaveLength(5);
    expect(zones[0]).toEqual(player);
    for (const z of zones) expect(Math.hypot(z.x - player.x, z.y - player.y)).toBeLessThanOrEqual(260 + 1e-6);
  });

  it('keeps zones inside the map', () => {
    const zones = placeZones({ x: 10, y: 10 }, 20, 260, world, rng);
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
