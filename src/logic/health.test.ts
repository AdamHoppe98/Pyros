import { describe, expect, it } from 'vitest';
import { addShield, applyDamage, healBy, isDead, shieldBarRatio, shieldCap } from './health';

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

describe('shield bar (user, 2026-12-23)', () => {
  it('is full at 50 shield, whatever the max HP', () => {
    expect(shieldBarRatio({ hp: 100, maxHp: 100, shield: 50 })).toBe(1);
    expect(shieldBarRatio({ hp: 130, maxHp: 130, shield: 50 })).toBe(1);
    expect(shieldBarRatio({ hp: 130, maxHp: 130, shield: 65 })).toBe(1);
    expect(shieldBarRatio({ hp: 100, maxHp: 100, shield: 25 })).toBe(0.5);
  });
});

describe('shield cap', () => {
  it('is half of max HP', () => {
    expect(shieldCap({ hp: 1, maxHp: 120, shield: 0 })).toBe(60);
  });

  it('addShield stops at the cap', () => {
    expect(addShield({ hp: 100, maxHp: 100, shield: 45 }, 10).shield).toBe(50);
  });
});

describe('healBy', () => {
  it('heals up to max HP', () => {
    expect(healBy({ hp: 95, maxHp: 100, shield: 0 }, 10).hp).toBe(100);
    expect(healBy({ hp: 50, maxHp: 100, shield: 0 }, 2).hp).toBe(52);
  });
});

