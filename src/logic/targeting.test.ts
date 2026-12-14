import { describe, expect, it } from 'vitest';
import { findNearest } from './targeting';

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
