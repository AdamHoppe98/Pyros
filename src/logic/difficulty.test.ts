import { describe, expect, it } from 'vitest';
import { NORMAL_DIFFICULTY, resolveDifficulty, stepDifficulty, type DifficultySettings } from './difficulty';

const all = (i: number): DifficultySettings => ({ monsterAmount: i, spawnFrequency: i, monsterHp: i });

describe('resolveDifficulty', () => {
  it('changes nothing on Normal', () => {
    expect(resolveDifficulty(NORMAL_DIFFICULTY)).toEqual({ monsterAmount: 1, spawnFrequency: 1, monsterHp: 1, xpMultiplier: 1 });
  });

  it('gives more XP when harder and less when easier', () => {
    expect(resolveDifficulty(all(4)).xpMultiplier).toBeGreaterThan(1);
    expect(resolveDifficulty(all(0)).xpMultiplier).toBeLessThan(1);
  });

  it('never gives less XP for raising any one setting', () => {
    for (const key of ['monsterAmount', 'spawnFrequency', 'monsterHp'] as const) {
      for (let i = 0; i < 4; i++) {
        const lower = resolveDifficulty({ ...NORMAL_DIFFICULTY, [key]: i }).xpMultiplier;
        const higher = resolveDifficulty({ ...NORMAL_DIFFICULTY, [key]: i + 1 }).xpMultiplier;
        expect(higher).toBeGreaterThan(lower);
      }
    }
  });

  it('keeps the XP multiplier inside its limits', () => {
    expect(resolveDifficulty(all(0)).xpMultiplier).toBeGreaterThanOrEqual(0.25);
    expect(resolveDifficulty(all(4)).xpMultiplier).toBeLessThanOrEqual(3);
  });

  it('treats out-of-range steps as the nearest valid step', () => {
    expect(resolveDifficulty(all(99))).toEqual(resolveDifficulty(all(4)));
    expect(resolveDifficulty(all(-3))).toEqual(resolveDifficulty(all(0)));
  });
});

describe('stepDifficulty', () => {
  it('moves one setting up or down', () => {
    expect(stepDifficulty(NORMAL_DIFFICULTY, 'monsterHp', 1).monsterHp).toBe(3);
    expect(stepDifficulty(NORMAL_DIFFICULTY, 'monsterHp', -1).monsterHp).toBe(1);
  });

  it('stops at the ends', () => {
    expect(stepDifficulty(all(4), 'spawnFrequency', 1).spawnFrequency).toBe(4);
    expect(stepDifficulty(all(0), 'spawnFrequency', -1).spawnFrequency).toBe(0);
  });
});
