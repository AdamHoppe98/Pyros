import { describe, expect, it } from 'vitest';
import { TUNING } from '../config/tuning';
import { pullVelocity } from './pull';

const center = { x: 100, y: 100 };
const rules = { radiusPx: 300, slowWithinPx: 40 };

describe('pullVelocity (Backdraft, SPEC.md §6.2)', () => {
  it('points at the centre at full speed', () => {
    expect(pullVelocity({ x: 300, y: 100 }, center, 200, rules)).toEqual({ x: -200, y: 0 });
    const v = pullVelocity({ x: 100, y: -50 }, center, 200, rules)!;
    expect(v.x).toBeCloseTo(0);
    expect(v.y).toBeCloseTo(200);
  });

  it('leaves enemies outside the circle alone', () => {
    expect(pullVelocity({ x: 401, y: 100 }, center, 200, rules)).toBeNull();
  });

  it('slows down near the middle and stops there, so nothing shakes back and forth over it', () => {
    expect(pullVelocity({ x: 120, y: 100 }, center, 200, rules)).toEqual({ x: -100, y: 0 });
    expect(pullVelocity(center, center, 200, rules)).toEqual({ x: 0, y: 0 });
  });
});

describe('Backdraft numbers', () => {
  it('lasts 2 s (user, 2026-12-26) and beats the fastest monster, so none walks out of it', () => {
    const b = TUNING.backdraft;
    expect(b.seconds).toBe(2);
    for (const m of [TUNING.monsters.imp, TUNING.monsters.bombling, TUNING.monsters.brute]) expect(b.monsterSpeed).toBeGreaterThan(m.speed);
  });
});

describe('Fire Totem numbers', () => {
  it('burns out before the next one is ready, so there is only ever one', () => {
    expect(TUNING.fireTotem.lifetimeSeconds).toBeLessThan(TUNING.fireTotem.cooldownSeconds);
  });

  it('pulses at half of Blast Wave\'s damage (user, 2026-12-26), each ring done before the next', () => {
    expect(TUNING.fireTotem.damageFraction).toBe(0.5);
    expect(TUNING.fireTotem.pulseEverySeconds).toBeGreaterThan(TUNING.blastWave.durationSeconds);
  });
});
