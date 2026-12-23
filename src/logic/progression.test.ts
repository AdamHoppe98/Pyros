import { describe, expect, it } from 'vitest';
import { levelInfo, levelSegments, talentPointsGained, xpKept, xpToNextLevel } from './progression';

describe('xpToNextLevel', () => {
  it('matches the table in SPEC.md §6.1', () => {
    expect(xpToNextLevel(1)).toBe(50);
    expect(xpToNextLevel(5)).toBeCloseTo(660, -1);
    expect(xpToNextLevel(10)).toBeCloseTo(1990, -1);
    expect(xpToNextLevel(29)).toBeCloseTo(10950, -2);
  });

  it('gets harder every level', () => {
    for (let level = 1; level < 30; level++) {
      expect(xpToNextLevel(level + 1)).toBeGreaterThan(xpToNextLevel(level));
    }
  });
});

describe('levelInfo', () => {
  it('starts at level 1 with no XP', () => {
    expect(levelInfo(0)).toEqual({ level: 1, xpIntoLevel: 0, xpForNext: 50 });
  });

  it('levels up exactly at the threshold', () => {
    expect(levelInfo(49).level).toBe(1);
    expect(levelInfo(50)).toEqual({ level: 2, xpIntoLevel: 0, xpForNext: xpToNextLevel(2) });
  });

  it('carries leftover XP into the next level', () => {
    const info = levelInfo(50 + xpToNextLevel(2) + 7);
    expect(info.level).toBe(3);
    expect(info.xpIntoLevel).toBe(7);
  });

  it('stops at the max level', () => {
    const info = levelInfo(10_000_000);
    expect(info.level).toBe(30);
    expect(info.xpForNext).toBeNull();
    expect(info.xpIntoLevel).toBe(0);
  });
});

describe('xpKept', () => {
  it('keeps everything on a win', () => {
    expect(xpKept(120, 'won')).toBe(120);
  });

  it('keeps half on a loss, rounded down', () => {
    expect(xpKept(121, 'lost')).toBe(60);
  });
});

describe('talentPointsGained', () => {
  it('is one point per level gained', () => {
    expect(talentPointsGained(10, 30)).toBe(0);
    expect(talentPointsGained(40, 50)).toBe(1);
    expect(talentPointsGained(40, 50 + 152 + 20)).toBe(2);
  });

  it('stops at max level', () => {
    expect(talentPointsGained(10_000_000, 20_000_000)).toBe(0);
  });
});

describe('levelSegments (results-screen XP bar)', () => {
  it('fills part of one level when no level is gained', () => {
    expect(levelSegments(10, 30)).toEqual([{ level: 1, from: 10 / 50, to: 30 / 50, levelUp: false }]);
  });

  it('fills to the end of each level gained, then on into the new one', () => {
    // Level 1 needs 50, level 2 needs 152.
    const segs = levelSegments(40, 50 + 152 + 20);
    expect(segs).toEqual([
      { level: 1, from: 40 / 50, to: 1, levelUp: true },
      { level: 2, from: 0, to: 1, levelUp: true },
      { level: 3, from: 0, to: 20 / xpToNextLevel(3), levelUp: false },
    ]);
  });

  it('stops at max level', () => {
    const segs = levelSegments(0, 10_000_000);
    expect(segs.at(-1)).toEqual({ level: 30, from: 0, to: 1, levelUp: false });
    expect(segs).toHaveLength(30);
  });

  it('shows a still bar when nothing was gained', () => {
    expect(levelSegments(10, 10)).toEqual([{ level: 1, from: 10 / 50, to: 10 / 50, levelUp: false }]);
  });
});
