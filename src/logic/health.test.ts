import { describe, expect, it } from 'vitest';
import { applyDamage, isDead } from './health';

describe('applyDamage', () => {
  it('takes damage from HP when there is no shield', () => {
    expect(applyDamage({ hp: 100, maxHp: 100, shield: 0 }, 30)).toEqual({ hp: 70, maxHp: 100, shield: 0 });
  });

  it('takes damage from the shield before HP', () => {
    expect(applyDamage({ hp: 100, maxHp: 100, shield: 20 }, 30)).toEqual({ hp: 90, maxHp: 100, shield: 0 });
  });

  it('leaves HP alone while the shield covers the hit', () => {
    expect(applyDamage({ hp: 100, maxHp: 100, shield: 50 }, 30)).toEqual({ hp: 100, maxHp: 100, shield: 20 });
  });

  it('never goes below zero HP', () => {
    expect(applyDamage({ hp: 10, maxHp: 100, shield: 0 }, 999).hp).toBe(0);
  });

  it('ignores negative damage', () => {
    expect(applyDamage({ hp: 50, maxHp: 100, shield: 0 }, -10).hp).toBe(50);
  });
});

describe('isDead', () => {
  it('is true at zero HP', () => {
    expect(isDead({ hp: 0, maxHp: 100, shield: 0 })).toBe(true);
    expect(isDead({ hp: 1, maxHp: 100, shield: 0 })).toBe(false);
  });
});
