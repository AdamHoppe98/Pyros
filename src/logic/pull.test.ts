import { describe, expect, it } from 'vitest';
import { TUNING } from '../config/tuning';
import { pullVelocity } from './pull';

const center = { x: 100, y: 100 };
const rules = { rangePx: 300, slowWithinPx: 40 };

describe('pullVelocity (Backdraft, SPEC.md §6.2)', () => {
  it('points at the centre at full speed', () => {
    expect(pullVelocity({ x: 300, y: 100 }, center, 200, rules)).toEqual({ x: -200, y: 0 });
    const v = pullVelocity({ x: 100, y: -50 }, center, 200, rules)!;
    expect(v.x).toBeCloseTo(0);
    expect(v.y).toBeCloseTo(200);
  });

  it('leaves enemies out of range alone', () => {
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

  it('reaches past the widest Blast Wave, so it brings in what the ring missed', () => {
    expect(TUNING.backdraft.rangePx).toBeGreaterThan(TUNING.blastWave.radiusPx + 3 * TUNING.talents.wideWaveRadiusPerPoint);
  });
});

describe('Fire Totem numbers', () => {
  it('burns out before the next one is ready, so there is only ever one', () => {
    expect(TUNING.fireTotem.lifetimeSeconds).toBeLessThan(TUNING.fireTotem.cooldownSeconds);
  });
});
