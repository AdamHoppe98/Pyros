import { describe, expect, it } from 'vitest';
import { crossedThresholds } from './thresholds';

describe('crossedThresholds', () => {
  it('returns the thresholds passed going down', () => {
    expect(crossedThresholds(0.6, 0.45, [0.5, 0.25])).toEqual([0.5]);
  });

  it('can return several at once', () => {
    expect(crossedThresholds(0.6, 0.1, [0.5, 0.25])).toEqual([0.5, 0.25]);
  });

  it('counts landing exactly on a threshold', () => {
    expect(crossedThresholds(0.6, 0.5, [0.5])).toEqual([0.5]);
  });

  it('returns nothing when no threshold is passed', () => {
    expect(crossedThresholds(0.5, 0.4, [0.5])).toEqual([]);
  });
});
