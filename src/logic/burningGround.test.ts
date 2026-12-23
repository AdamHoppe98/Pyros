import { describe, expect, it } from 'vitest';
import { addPatch, expirePatches, flameSpots, groundDamageAt, type GroundPatch } from './burningGround';

describe('flameSpots (how burning ground looks)', () => {
  const area = { x: 500, y: 700, radius: 144 };

  it('puts every flame inside the circle that burns', () => {
    const spots = flameSpots(area, 36);
    for (const s of spots) expect(Math.hypot(s.x - area.x, s.y - area.y)).toBeLessThanOrEqual(area.radius);
  });

  it('grows with the area: about one flame per spacing²', () => {
    const expected = (Math.PI * area.radius ** 2) / 36 ** 2; // about 50
    expect(flameSpots(area, 36).length).toBeGreaterThan(expected * 0.8);
    expect(flameSpots(area, 36).length).toBeLessThan(expected * 1.2);
  });

  it('gives overlapping patches the same spots, so flames never pile up', () => {
    const all = [...flameSpots(area, 36), ...flameSpots({ ...area, x: area.x + 10 }, 36)];
    const places = new Set(all.map((s) => `${s.x},${s.y}`));
    expect(places.size).toBe(new Set(all.map((s) => s.key)).size);
    expect(places.size).toBeLessThan(all.length * 0.65);
  });
});

describe('burning ground (SPEC.md §6.2)', () => {
  const trail = (x: number, now: number): GroundPatch => ({ x, y: 0, until: now + 2, radius: 22, damage: 16 });
  const patches = addPatch(addPatch([], trail(0, 10)), trail(100, 10.1));

  it('burns around each patch', () => {
    expect(groundDamageAt(patches, 10, 5)).toBe(16);
    expect(groundDamageAt(patches, 110, 0)).toBe(16);
    expect(groundDamageAt(patches, 50, 0)).toBe(0);
  });

  it('counts the enemy body: a big enemy at the edge still burns', () => {
    expect(groundDamageAt(patches, 50, 0, 30)).toBe(16);
  });

  it('overlapping patches burn with the strongest one, not the sum', () => {
    const lava: GroundPatch = { x: 0, y: 0, until: 20, radius: 80, damage: 24 };
    expect(groundDamageAt([...patches, lava], 0, 0)).toBe(24);
  });

  it('patches go out after their lifetime', () => {
    expect(expirePatches(patches, 11.9)).toHaveLength(2);
    expect(expirePatches(patches, 12.05)).toHaveLength(1);
    expect(expirePatches(patches, 12.2)).toHaveLength(0);
  });
});
