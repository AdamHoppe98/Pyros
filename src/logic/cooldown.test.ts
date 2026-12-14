import { describe, expect, it } from 'vitest';
import { cooldownProgress, isReady } from './cooldown';

describe('cooldown', () => {
  it('is ready before first use', () => {
    expect(isReady(0, -Infinity, 2)).toBe(true);
  });

  it('is not ready until the cooldown has passed', () => {
    expect(isReady(1.9, 0, 2)).toBe(false);
    expect(isReady(2, 0, 2)).toBe(true);
  });

  it('reports progress from 0 to 1', () => {
    expect(cooldownProgress(1, 0, 2)).toBeCloseTo(0.5);
    expect(cooldownProgress(5, 0, 2)).toBe(1);
    expect(cooldownProgress(0, -Infinity, 2)).toBe(1);
  });
});
