import { describe, expect, it } from 'vitest';
import { TUNING } from '../config/tuning';
import { burnIgnites, ignite, type Ignite } from './ignite';

const rules = { damageFraction: 0.4, seconds: 10, tickSeconds: 1 };

/** Burn for `seconds` in small frames; returns the damage dealt and what still burns. */
function burnFor(list: Ignite[], seconds: number): { damage: number; left: Ignite[] } {
  let damage = 0;
  let left = list;
  const frames = Math.round(seconds * 50);
  for (let i = 0; i < frames; i++) {
    const step = burnIgnites(left, 1 / 50, rules);
    damage += step.damage;
    left = step.left;
  }
  return { damage, left };
}

describe('Ignite (user, 2026-12-26)', () => {
  it('burns for 40% of the hit over 10 s, then goes out', () => {
    expect(TUNING.ignite).toMatchObject({ damageFraction: 0.4, seconds: 10 });
    const { damage, left } = burnFor([ignite(100, rules)], 10.1);
    expect(damage).toBeCloseTo(40);
    expect(left).toEqual([]);
  });

  it('spreads the damage evenly over the time', () => {
    expect(burnFor([ignite(100, rules)], 5.1).damage).toBeCloseTo(20);
  });

  it('a new ignite neither removes nor refreshes the first: each runs on its own timer', () => {
    const first = burnFor([ignite(100, rules)], 6.1); // 24 dealt, 4 ticks left
    const both = burnFor([...first.left, ignite(320, rules)], 4);
    expect(both.damage).toBeCloseTo(16 + 4 * 12.8);
    expect(both.left).toHaveLength(1); // the first went out on time
    expect(burnFor(both.left, 6.1).damage).toBeCloseTo(6 * 12.8); // the second runs its full 10 s
  });

  it('catches up after one long frame without dealing more than it should', () => {
    const step = burnIgnites([ignite(100, rules)], 60, rules);
    expect(step.damage).toBeCloseTo(40);
    expect(step.left).toEqual([]);
  });
});
