import { describe, expect, it } from 'vitest';
import { densestSpot, findNearest, nearestOthers, pickTarget } from './targeting';

describe('nearestOthers (Twin Flame)', () => {
  const origin = { x: 0, y: 0 };
  const main = { x: 5, y: 0 };
  const a = { x: 10, y: 0 };
  const b = { x: 20, y: 0 };
  const c = { x: 30, y: 0 };
  const far = { x: 500, y: 0 };

  it('picks the nearest others, nearest first, never the main target', () => {
    expect(nearestOthers(origin, [c, main, b, a], main, 2, 100)).toEqual([a, b]);
  });

  it('gives fewer when fewer are in range, and none for count 0', () => {
    expect(nearestOthers(origin, [main, a, far], main, 3, 100)).toEqual([a]);
    expect(nearestOthers(origin, [main, a, b], main, 0, 100)).toEqual([]);
  });
});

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

describe('densestSpot (Meteor, SPEC.md §6.2)', () => {
  const origin = { x: 0, y: 0 };

  it('picks the enemy with the most others around it, not the nearest', () => {
    const lone = { x: 50, y: 0 };
    const pack = [{ x: 400, y: 0 }, { x: 420, y: 10 }, { x: 410, y: -20 }];
    expect(densestSpot(origin, [lone, ...pack], 550, 120)).toEqual({ x: 400, y: 0 });
  });

  it('counts enemies just outside the range around a spot inside it', () => {
    const edge = { x: 540, y: 0 };
    const beyond = [{ x: 600, y: 0 }, { x: 620, y: 0 }];
    const pair = [{ x: 100, y: 0 }, { x: 120, y: 0 }];
    expect(densestSpot(origin, [edge, ...beyond, ...pair], 550, 120)).toEqual({ x: 540, y: 0 });
  });

  it('breaks a tie by the spot nearest to you', () => {
    expect(densestSpot(origin, [{ x: 300, y: 0 }, { x: -100, y: 0 }], 550, 120)).toEqual({ x: -100, y: 0 });
  });

  it('is null with nothing in range', () => {
    expect(densestSpot(origin, [{ x: 600, y: 0 }], 550, 120)).toBeNull();
  });
});
