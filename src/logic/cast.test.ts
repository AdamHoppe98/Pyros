import { describe, expect, it } from 'vitest';
import { castProgress, startCast, stepCast } from './cast';

describe('cast time (SPEC.md §5)', () => {
  const cast = startCast(10, 1);

  it('fills from 0 to 1 over the cast time', () => {
    expect(castProgress(cast, 10)).toBe(0);
    expect(castProgress(cast, 10.5)).toBeCloseTo(0.5);
    expect(castProgress(cast, 12)).toBe(1);
  });

  it('keeps casting while standing still, and is done when full', () => {
    expect(stepCast(cast, 10.5, false)).toBe('casting');
    expect(stepCast(cast, 11, false)).toBe('done');
  });

  it('is cancelled by moving, even on the last frame', () => {
    expect(stepCast(cast, 10.2, true)).toBe('cancelled');
    expect(stepCast(cast, 11, true)).toBe('cancelled');
  });
});
