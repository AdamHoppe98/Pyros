import { describe, expect, it } from 'vitest';
import { xpToNextLevel } from './progression';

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
