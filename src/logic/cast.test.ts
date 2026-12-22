import { describe, expect, it } from 'vitest';
import { castProgress, judgePress, pressExpired, startCast, stepCast } from './cast';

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

describe('spell press buffer (SPEC.md §5)', () => {
  const ok = { usable: true, globalCooldownReady: true, hasTarget: true, standingStill: true };

  it('casts when everything is ready', () => {
    expect(judgePress(ok)).toBe('cast');
  });

  it('waits on the global cooldown, even before a target is in range', () => {
    expect(judgePress({ ...ok, globalCooldownReady: false })).toBe('wait');
    expect(judgePress({ ...ok, globalCooldownReady: false, hasTarget: false })).toBe('wait');
  });

  it('waits while moving for a cast-time spell', () => {
    expect(judgePress({ ...ok, standingStill: false })).toBe('wait');
  });

  it('refuses when the spell itself is not usable or nothing is in range', () => {
    expect(judgePress({ ...ok, usable: false })).toBe('refused');
    expect(judgePress({ ...ok, usable: false, globalCooldownReady: false })).toBe('refused');
    expect(judgePress({ ...ok, hasTarget: false })).toBe('refused');
  });

  it('lapses after the window', () => {
    expect(pressExpired(10.2, 10.2)).toBe(false);
    expect(pressExpired(10.2, 10.25)).toBe(true);
  });
});
