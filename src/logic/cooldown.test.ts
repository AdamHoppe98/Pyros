import { describe, expect, it } from 'vitest';
import { cooldownProgress, isReady, spellBoxProgress } from './cooldown';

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

describe('spellBoxProgress', () => {
  it('shows the global cooldown on a spell that is otherwise ready', () => {
    expect(spellBoxProgress(1, 0.2)).toBe(0.2);
  });

  it('keeps showing its own cooldown while it recharges, whatever the global cooldown does', () => {
    expect(spellBoxProgress(0.4, 0)).toBe(0.4);
    expect(spellBoxProgress(0.4, 0.9)).toBe(0.4);
  });

  it('is ready when both are', () => {
    expect(spellBoxProgress(1, 1)).toBe(1);
  });
});
