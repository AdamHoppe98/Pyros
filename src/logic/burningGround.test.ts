import { describe, expect, it } from 'vitest';
import { addPatch, expirePatches, flameSpots, groundDamageAt, scorchStrips, type GroundPatch } from './burningGround';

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

describe('scorchStrips (the ground under the flames)', () => {
  const look = { pixel: 4, raggedPx: 10, fadeSeconds: 0.4 };
  const patch = (x: number, until = 10): GroundPatch => ({ x, y: 300, until, radius: 80, damage: 1 });

  it('merges overlapping patches: no spot is covered twice', () => {
    const strips = scorchStrips([patch(300), patch(340), patch(380, 5.1)], 5, look);
    for (const a of strips) {
      for (const b of strips) {
        if (a !== b && a.y === b.y) expect(a.x + a.width <= b.x || b.x + b.width <= a.x).toBe(true);
      }
    }
  });

  it('leaves no seam where patches burning equally cross', () => {
    const strips = scorchStrips([patch(300), patch(340)], 5, look);
    const starts = new Set(strips.map((s) => `${s.x},${s.y}`));
    for (const s of strips) expect(starts.has(`${s.x + s.width},${s.y}`)).toBe(false);
  });

  it('stays inside the patch and covers most of it', () => {
    const strips = scorchStrips([patch(300)], 5, look);
    for (const s of strips) {
      expect(s.x).toBeGreaterThanOrEqual(300 - 80 - 4);
      expect(s.x + s.width).toBeLessThanOrEqual(300 + 80 + 4);
    }
    const area = strips.reduce((sum, s) => sum + s.width * 4, 0);
    expect(area).toBeGreaterThan(Math.PI * 80 ** 2 * 0.85);
  });

  it('fades at the end, and an overlap keeps the stronger patch', () => {
    expect(scorchStrips([patch(300, 5.2)], 5, look)[0]!.strength).toBeCloseTo(0.5);
    expect(scorchStrips([patch(300, 5)], 5, look)).toEqual([]);
    expect(scorchStrips([patch(300, 5.2), patch(300)], 5, look).every((s) => s.strength === 1)).toBe(true);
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
