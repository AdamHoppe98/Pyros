import { describe, expect, it } from 'vitest';
import { densestSpot, findNearest, moreSpots, pickTarget } from './targeting';

describe('moreSpots (Meteor Shower)', () => {
  const origin = { x: 0, y: 0 };
  const crowd = (x: number, y: number, n: number) => Array.from({ length: n }, (_, i) => ({ x: x + i, y }));

  it('picks the next-thickest crowds, leaving out what the first meteor covers', () => {
    const enemies = [...crowd(100, 0, 6), ...crowd(300, 0, 4), ...crowd(0, 300, 2)];
    expect(moreSpots(origin, enemies, { x: 100, y: 0 }, 50, 550, 40, 2)).toEqual([{ x: 300, y: 0 }, { x: 0, y: 300 }]);
  });

  it('gives fewer spots when there are fewer crowds left in range', () => {
    const enemies = [...crowd(100, 0, 6), { x: 900, y: 0 }];
    expect(moreSpots(origin, enemies, { x: 100, y: 0 }, 50, 550, 40, 2)).toEqual([]);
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
