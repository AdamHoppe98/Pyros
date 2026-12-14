import { describe, expect, it } from 'vitest';
import { findNearest, pickTarget } from './targeting';

describe('findNearest', () => {
  const origin = { x: 0, y: 0 };

  it('returns the closest candidate', () => {
    const near = { x: 10, y: 0 };
    const far = { x: 0, y: 50 };
    expect(findNearest(origin, [far, near], 100)).toBe(near);
  });

  it('ignores candidates outside the range', () => {
    expect(findNearest(origin, [{ x: 200, y: 0 }], 100)).toBeNull();
  });

  it('includes a candidate exactly at the range', () => {
    const edge = { x: 60, y: 80 };
    expect(findNearest(origin, [edge], 100)).toBe(edge);
  });

  it('returns null when there are no candidates', () => {
    expect(findNearest(origin, [], 100)).toBeNull();
  });
});

describe('pickTarget', () => {
  const origin = { x: 0, y: 0 };
  const ghoul = { x: 20, y: 0 };

  it('prefers the boss when it is in range, even with monsters closer', () => {
    const boss = { x: 300, y: 0 };
    expect(pickTarget(origin, [ghoul], boss, 500)).toBe(boss);
  });

  it('falls back to the nearest monster when the boss is out of range', () => {
    const boss = { x: 900, y: 0 };
    expect(pickTarget(origin, [ghoul], boss, 500)).toBe(ghoul);
  });

  it('targets the nearest monster when there is no boss', () => {
    expect(pickTarget(origin, [ghoul], null, 500)).toBe(ghoul);
  });
});
