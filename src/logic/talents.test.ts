import { describe, expect, it } from 'vitest';
import { TALENTS } from '../config/talentTree';
import { TUNING } from '../config/tuning';
import {
  canRefund, canSpend, isRowUnlocked, isTalentOpen, pointsAvailable, pointsSpent, quickWaveCutSeconds, refund, sanitizeTalents, spend, talentEffects, TREE_POINTS,
  type TalentPoints,
} from './talents';

const fullRow1: TalentPoints = { quickFuse: 1, toughened: 1, flameGuard: 1 };
/** Rows 1–6 maxed except Pyroblast: row 7 is open. */
const openTo7: TalentPoints = Object.fromEntries(TALENTS.filter((t) => t.row < 6 && t.id !== 'pyroblast').map((t) => [t.id, t.maxPoints]));

describe('tree data', () => {
  it('holds 44 points in 8 rows, as SPEC.md §6.2 says (5 more than level 30 gives)', () => {
    expect(TREE_POINTS).toBe(44);
    expect(Math.max(...TALENTS.map((t) => t.row)) + 1).toBe(8);
  });

  it('has no two talents in the same slot', () => {
    const slots = new Set(TALENTS.map((t) => `${t.row},${t.col}`));
    expect(slots.size).toBe(TALENTS.length);
  });
});

describe('points', () => {
  it('gives 10 points at level 1, then one per level (user, 2026-12-17)', () => {
    expect(pointsAvailable(1, {})).toBe(10);
    expect(pointsAvailable(5, {})).toBe(14);
    expect(pointsAvailable(5, { toughened: 3 })).toBe(11);
  });

  it('counts spent points', () => {
    expect(pointsSpent({ toughened: 2, blastWave: 1 })).toBe(3);
  });
});

describe('row locks', () => {
  it('row 1 is always open', () => {
    expect(isRowUnlocked({}, 0)).toBe(true);
  });

  it('opens row 2 with 3 points in row 1, split any way', () => {
    expect(isRowUnlocked({ toughened: 2 }, 1)).toBe(false);
    expect(isRowUnlocked({ toughened: 3 }, 1)).toBe(true);
    expect(isRowUnlocked(fullRow1, 1)).toBe(true);
  });

  it('opens row 3 with 6 points in the rows above, in total (user, 2026-12-16)', () => {
    expect(isRowUnlocked({ ...fullRow1, blastWave: 1, biggerBang: 1 }, 2)).toBe(false); // 5
    expect(isRowUnlocked({ ...fullRow1, blastWave: 1, biggerBang: 2 }, 2)).toBe(true); // 3 + 3
    expect(isRowUnlocked({ quickFuse: 3, toughened: 3 }, 2)).toBe(true); // all 6 in row 1
  });

  it('opens each later row with 3 more points: 9 for row 4, 12 for row 5', () => {
    const nine = { quickFuse: 3, toughened: 3, flameGuard: 3 };
    expect(isRowUnlocked(nine, 3)).toBe(true);
    expect(isRowUnlocked(nine, 4)).toBe(false);
    expect(isRowUnlocked({ ...nine, hotterFlames: 3 }, 4)).toBe(true);
  });

  it('needs every row above to be open', () => {
    // Points in a locked row 2 don't open row 3.
    expect(isRowUnlocked({ biggerBang: 3, hotterFlames: 3 }, 2)).toBe(false);
  });
});

describe('spend', () => {
  it('needs a free point', () => {
    const ten = { quickFuse: 3, toughened: 2, flameGuard: 3, biggerBang: 2 };
    expect(canSpend(1, ten, 'toughened')).toBe(false);
    expect(canSpend(2, ten, 'toughened')).toBe(true);
  });

  it('needs the row to be open', () => {
    expect(canSpend(10, {}, 'blastWave')).toBe(false);
    expect(canSpend(10, fullRow1, 'blastWave')).toBe(true);
  });

  it('stops at the talent max', () => {
    expect(canSpend(10, { toughened: 3 }, 'toughened')).toBe(false);
    expect(canSpend(10, { ...fullRow1, blastWave: 1 }, 'blastWave')).toBe(false);
  });

  it('adds a point', () => {
    expect(spend(5, { toughened: 1 }, 'toughened')).toEqual({ toughened: 2 });
  });

  it('returns the same points when not allowed', () => {
    const before = { toughened: 3 };
    expect(spend(10, before, 'toughened')).toBe(before);
  });
});

describe('talents that need another talent (user, 2026-12-20)', () => {
  it('Fire Ward needs Pyroblast, even with its row open', () => {
    expect(isRowUnlocked(openTo7, 6)).toBe(true);
    expect(canSpend(40, openTo7, 'fireWard')).toBe(false);
    expect(canSpend(40, { ...openTo7, pyroblast: 1 }, 'fireWard')).toBe(true);
    expect(isTalentOpen(openTo7, 'fireWard')).toBe(false);
    expect(isTalentOpen({ ...openTo7, pyroblast: 1 }, 'fireWard')).toBe(true);
  });

  it('Pyroblast can not be refunded while Fire Ward has its point', () => {
    const build = { ...openTo7, pyroblast: 1, fireWard: 1 };
    expect(canRefund(build, 'pyroblast')).toBe(false);
    expect(canRefund(refund(build, 'fireWard'), 'pyroblast')).toBe(true);
  });
});

describe('refund', () => {
  it('removes a point', () => {
    expect(refund({ toughened: 2 }, 'toughened')).toEqual({ toughened: 1 });
  });

  it('can not refund a talent with no points', () => {
    expect(canRefund({}, 'toughened')).toBe(false);
  });

  it('can not refund if it would lock a row that has points', () => {
    const points = { ...fullRow1, blastWave: 1 };
    expect(canRefund(points, 'toughened')).toBe(false);
    expect(canRefund(points, 'blastWave')).toBe(true);
  });

  it('can refund in a row above when the rows above keep enough points', () => {
    const points = { quickFuse: 2, toughened: 2, blastWave: 1 };
    expect(canRefund(points, 'quickFuse')).toBe(true);
  });

  it('can not refund below the total a lower row needs', () => {
    const points = { quickFuse: 3, toughened: 3, twinFlame: 1 }; // row 3 open on 6 points in row 1
    expect(canRefund(points, 'toughened')).toBe(false);
    expect(canRefund({ ...points, flameGuard: 1 }, 'toughened')).toBe(true);
  });
});

describe('sanitizeTalents', () => {
  it('keeps a valid allocation', () => {
    const points = { ...fullRow1, blastWave: 1 };
    expect(sanitizeTalents(points, 10)).toEqual(points);
  });

  it('drops unknown talents and bad values', () => {
    expect(sanitizeTalents({ toughened: 2, laserEyes: 3, flameGuard: -1, quickFuse: 1.5 } as never, 10)).toEqual({ toughened: 2 });
  });

  it('starts over if more points are spent than the level allows', () => {
    const eleven = { quickFuse: 3, toughened: 3, flameGuard: 3, biggerBang: 2 };
    expect(sanitizeTalents(eleven, 1)).toEqual({});
    expect(sanitizeTalents(eleven, 2)).toEqual(eleven);
  });

  it('starts over if a row with points is locked', () => {
    expect(sanitizeTalents({ blastWave: 1 }, 10)).toEqual({});
  });

  it('lowers a talent to its max, so a talent made smaller keeps its point', () => {
    expect(sanitizeTalents({ toughened: 9 }, 30)).toEqual({ toughened: 3 });
  });

  it('starts over if Fire Ward has a point without Pyroblast', () => {
    expect(sanitizeTalents({ ...openTo7, fireWard: 1 }, 40)).toEqual({});
    expect(sanitizeTalents({ ...openTo7, pyroblast: 1, fireWard: 1 }, 40)).toEqual({ ...openTo7, pyroblast: 1, fireWard: 1 });
  });
});

describe('talentEffects', () => {
  it('changes nothing without talents', () => {
    const e = talentEffects({});
    expect(e.maxHp).toBe(TUNING.player.maxHp);
    expect(e.greatFireballCooldownSeconds).toBe(TUNING.greatFireball.cooldownSeconds);
    expect(e.greatFireballDamageMult).toBe(1);
    expect(e.autoAttackDamageMult).toBe(1);
    expect(e.blastWave).toBe(false);
    expect(e.quickWave).toBe(false);
    expect(e.twinFlame).toBe(false);
    expect(e.damageTakenMult).toBe(1);
    expect(e.dashShield).toBe(0);
  });

  it('applies per-point values', () => {
    const e = talentEffects({ quickFuse: 3, toughened: 2, flameGuard: 1, biggerBang: 2, hotterFlames: 3, thickSkin: 3 });
    expect(e.greatFireballCooldownSeconds).toBe(7);
    expect(e.maxHp).toBe(120);
    expect(e.dashShield).toBe(2);
    expect(e.greatFireballDamageMult).toBeCloseTo(1.2);
    expect(e.autoAttackDamageMult).toBeCloseTo(1.3);
    expect(e.damageTakenMult).toBeCloseTo(0.85); // Thick Skin: 5% less per point (user, 2026-12-26)
  });

  it('Cauterize and Steady Hands are not in the tree: Cauterize is built in (user, 2026-12-23)', () => {
    expect(TALENTS.map((t) => t.name)).not.toContain('Cauterize');
    expect(TALENTS.map((t) => t.name)).not.toContain('Steady Hands');
    expect(TUNING.cauterize).toEqual({ healPerKill: 1, bossHeal: 50 });
  });

  it('applies the talents added on 2026-12-17', () => {
    const none = talentEffects({});
    expect(none.autoAttackIntervalSeconds).toBe(TUNING.fireball.intervalSeconds);
    expect(none.blastWaveRadiusPx).toBe(TUNING.blastWave.radiusPx);
    expect(none.ricochetBounces).toBe(0);
    expect([none.scorchedEarth, none.twinOrbs, none.meteor, none.meteorShower]).toEqual([false, false, false, false]);
    expect(none.combustionChance).toBe(0);

    const e = talentEffects({ rapidFire: 3, wideWave: 3, ricochet: 2, scorchedEarth: 1, twinOrbs: 1, meteor: 1, meteorShower: 1, combustion: 3 });
    expect(e.autoAttackIntervalSeconds).toBeCloseTo(0.456); // 0.6 × 0.76
    expect(e.blastWaveRadiusPx).toBe(240);
    expect(e.ricochetBounces).toBe(2);
    expect([e.scorchedEarth, e.twinOrbs, e.meteor, e.meteorShower]).toEqual([true, true, true, true]);
    expect(e.combustionChance).toBeCloseTo(0.3);
  });

  it('rows 3, 5, 6 and 8 as laid out on 2026-12-22, with the swaps of 2026-12-26 (user)', () => {
    const at = (id: string) => { const t = TALENTS.find((d) => d.id === id)!; return [t.row, t.maxPoints, t.requires ?? null]; };
    expect(at('ricochet')).toEqual([4, 3, null]);
    expect(at('scorchedEarth')).toEqual([4, 1, null]);
    expect(at('meteor')).toEqual([2, 1, null]);
    expect(at('combustion')).toEqual([7, 3, null]);
    expect(at('meteorShower')).toEqual([7, 1, 'meteor']);
  });

  it('Backdraft in row 6 (needs Blast Wave) and Fire Totem in row 8 (user, 2026-12-26)', () => {
    const at = (id: string) => { const t = TALENTS.find((d) => d.id === id)!; return [t.row, t.maxPoints, t.requires ?? null]; };
    expect(at('backdraft')).toEqual([5, 1, 'blastWave']);
    expect(at('fireTotem')).toEqual([7, 1, null]);
    expect([talentEffects({}).backdraft, talentEffects({}).fireTotem]).toEqual([false, false]);
    const e = talentEffects({ backdraft: 1, fireTotem: 1 });
    expect([e.backdraft, e.fireTotem]).toEqual([true, true]);
  });

  it('Ignite: 1 point in row 7 (user, 2026-12-26)', () => {
    const def = TALENTS.find((t) => t.id === 'ignite')!;
    expect([def.row, def.maxPoints]).toEqual([6, 1]);
    expect([talentEffects({}).ignite, talentEffects({ ignite: 1 }).ignite]).toEqual([false, true]);
  });

  it('Fire Ward: 1 point in row 7 makes you immune while casting Pyroblast (user, 2026-12-20, moved up 2026-12-23)', () => {
    expect(talentEffects({}).fireWard).toBe(false);
    expect(talentEffects({ fireWard: 1 }).fireWard).toBe(true);
    const def = TALENTS.find((t) => t.id === 'fireWard')!;
    expect([def.row, def.maxPoints]).toEqual([6, 1]);
  });

  it('Hot Feet: 1 point in row 6 takes 0.5 s off the dash cooldown per touch hit (user, 2026-12-23)', () => {
    expect(talentEffects({}).dashCutPerTouchSeconds).toBe(0);
    expect(talentEffects({ hotFeet: 1 }).dashCutPerTouchSeconds).toBe(0.5);
    const def = TALENTS.find((t) => t.id === 'hotFeet')!;
    expect([def.row, def.maxPoints]).toEqual([5, 1]);
  });

  it('turns on 1-point talents', () => {
    const e = talentEffects({ twinFlame: 1, blastWave: 1, quickWave: 1, overcharge: 1 });
    expect([e.twinFlame, e.blastWave, e.quickWave, e.overcharge]).toEqual([true, true, true, true]);
  });

  it('abilities need their talent', () => {
    const e = talentEffects({ ...fullRow1 });
    expect(e.blastWave).toBe(false);
  });
});

describe('Quick Wave (user, 2026-12-17)', () => {
  it('takes 1 s off the cooldown per enemy hit, at most 10 s', () => {
    expect(quickWaveCutSeconds(0)).toBe(0);
    expect(quickWaveCutSeconds(1)).toBe(1);
    expect(quickWaveCutSeconds(7)).toBe(7);
    expect(quickWaveCutSeconds(10)).toBe(10);
    expect(quickWaveCutSeconds(40)).toBe(10);
  });
});
