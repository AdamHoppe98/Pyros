import { describe, expect, it } from 'vitest';
import { MILESTONES } from '../config/milestones';
import { TUNING } from '../config/tuning';
import { milestoneEffects, milestonesGained } from './milestones';

describe('Milestones (user, 2026-12-23)', () => {
  it('are Warm Start at 10 and Shield Potion at 20 (Double Dash at 30 is out for now)', () => {
    expect(MILESTONES.map((m) => [m.level, m.name])).toEqual([[10, 'Warm Start'], [20, 'Shield Potion']]);
  });

  it('unlock at their level and stay', () => {
    expect(milestoneEffects(9)).toEqual({ startShield: 0, shieldPotion: false });
    expect(milestoneEffects(10)).toEqual({ startShield: 25, shieldPotion: false });
    expect(milestoneEffects(20)).toEqual({ startShield: 25, shieldPotion: true });
    expect(milestoneEffects(30)).toEqual({ startShield: 25, shieldPotion: true });
  });

  it('the potion gives 50 shield on a 2 min cooldown, and a chest takes 30 s off', () => {
    expect(TUNING.milestones.shieldPotion).toEqual({ shield: 50, cooldownSeconds: 120, chestCutSeconds: 30 });
  });

  it('are reported once, in the run that reaches them', () => {
    expect(milestonesGained(9, 10).map((m) => m.name)).toEqual(['Warm Start']);
    expect(milestonesGained(10, 12)).toEqual([]);
    expect(milestonesGained(1, 20)).toHaveLength(2);
  });
});
