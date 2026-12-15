import { describe, expect, it } from 'vitest';
import { hpScaleAt, mixAt, pickMonsterType, spitterVelocity, type MixSchedule } from './monsters';

const schedule: MixSchedule = [
  { fromSeconds: 0, weights: { ghoul: 1, imp: 0, brute: 0 } },
  { fromSeconds: 60, weights: { ghoul: 2, imp: 1, brute: 1 } },
];

describe('mixAt', () => {
  it('uses the latest entry that has started', () => {
    expect(mixAt(0, schedule)).toEqual({ ghoul: 1, imp: 0, brute: 0 });
    expect(mixAt(59.9, schedule)).toEqual({ ghoul: 1, imp: 0, brute: 0 });
    expect(mixAt(60, schedule)).toEqual({ ghoul: 2, imp: 1, brute: 1 });
    expect(mixAt(9999, schedule)).toEqual({ ghoul: 2, imp: 1, brute: 1 });
  });
});

describe('pickMonsterType', () => {
  it('only picks ghouls while they are the only option', () => {
    for (const r of [0, 0.3, 0.999]) expect(pickMonsterType(10, schedule, () => r)).toBe('ghoul');
  });

  it('picks by weight', () => {
    // weights 2 : 1 : 1 → ghoul below 0.5, imp below 0.75, brute above
    expect(pickMonsterType(100, schedule, () => 0.49)).toBe('ghoul');
    expect(pickMonsterType(100, schedule, () => 0.6)).toBe('imp');
    expect(pickMonsterType(100, schedule, () => 0.9)).toBe('brute');
  });
});

describe('hpScaleAt', () => {
  it('starts at 1 and grows linearly per minute', () => {
    expect(hpScaleAt(0, 0.1)).toBe(1);
    expect(hpScaleAt(120, 0.1)).toBeCloseTo(1.2);
  });
});

describe('spitterVelocity', () => {
  const player = { x: 0, y: 0 };

  it('closes in when too far', () => {
    const v = spitterVelocity({ x: 600, y: 0 }, player, 300, 80);
    expect(v.x).toBeCloseTo(-80);
  });

  it('backs off when too close', () => {
    const v = spitterVelocity({ x: 100, y: 0 }, player, 300, 80);
    expect(v.x).toBeCloseTo(80);
  });

  it('holds still near its distance', () => {
    expect(spitterVelocity({ x: 310, y: 0 }, player, 300, 80)).toEqual({ x: 0, y: 0 });
  });
});
