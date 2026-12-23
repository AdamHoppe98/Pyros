import { describe, expect, it } from 'vitest';
import { MAPS } from './maps';
import { TUNING } from './tuning';

// Design rules from SPEC.md that the numbers must keep obeying while we tune.
describe('tuning', () => {
  it('Great Fireball one-shots a ghoul', () => {
    expect(TUNING.greatFireball.damage).toBeGreaterThanOrEqual(TUNING.monsters.ghoul.hp);
  });

  it('Great Fireball one-shots ghouls and imps at the start of a run', () => {
    expect(TUNING.greatFireball.damage).toBeGreaterThanOrEqual(TUNING.monsters.imp.hp);
  });

  it('Blast Wave kills imps and ghouls at the start of a run (SPEC.md §6.2)', () => {
    expect(TUNING.blastWave.damage).toBeGreaterThanOrEqual(TUNING.monsters.ghoul.hp);
    expect(TUNING.blastWave.damage).toBeGreaterThanOrEqual(TUNING.monsters.imp.hp);
  });

  it('Normal is ×1 on every difficulty setting (the rebase moved the old Very high into the base numbers)', () => {
    const { steps, monsterAmount, spawnFrequency, monsterHp } = TUNING.difficulty;
    const normal = steps.indexOf('Normal');
    expect([monsterAmount[normal], spawnFrequency[normal], monsterHp[normal]]).toEqual([1, 1, 1]);
  });

  it('Shatter Lines leave gaps of at least three player widths (like the Orb Tide)', () => {
    const { gapPx, widthPx } = TUNING.bossAttacks.lines;
    expect(gapPx - widthPx).toBeGreaterThanOrEqual(3 * 2 * TUNING.player.radius);
    for (const map of MAPS) for (const boss of map.bosses) {
      const l = boss.overrides?.lines;
      if (l) expect(l.gapPx - l.widthPx).toBeGreaterThanOrEqual(3 * 2 * TUNING.player.radius);
    }
  });

  it('a Shard dies to one fireball and you can outrun it', () => {
    expect(TUNING.fireball.damage).toBeGreaterThanOrEqual(TUNING.monsters.shard.hp);
    expect(TUNING.player.speed).toBeGreaterThan(TUNING.monsters.shard.speed);
  });

  it('the player outruns ghouls and brutes, so kiting the big crowd works', () => {
    for (const m of [TUNING.monsters.ghoul, TUNING.monsters.brute]) {
      expect(TUNING.player.speed).toBeGreaterThan(m.speed);
    }
  });

  it('imps are faster than the player, but one fireball kills one', () => {
    expect(TUNING.monsters.imp.speed).toBeGreaterThan(TUNING.player.speed);
    expect(TUNING.fireball.damage).toBeGreaterThanOrEqual(TUNING.monsters.imp.hp);
  });

  it('the dash outruns imps', () => {
    expect(TUNING.dash.speed).toBeGreaterThan(TUNING.monsters.imp.speed);
  });

  it('one chest never fills more than the shield cap', () => {
    expect(TUNING.chests.shield).toBeLessThanOrEqual(TUNING.player.maxHp * TUNING.player.shieldCapFraction);
  });

  it('a cast finishes (releases) within the global cooldown, so casts never overlap', () => {
    const { globalCooldownSeconds, greatFireballReleaseSeconds, blastWaveReleaseSeconds } = TUNING.casting;
    expect(greatFireballReleaseSeconds).toBeLessThan(globalCooldownSeconds);
    expect(blastWaveReleaseSeconds).toBeLessThan(globalCooldownSeconds);
  });

  it('the global cooldown is shorter than every spell cooldown', () => {
    const { globalCooldownSeconds } = TUNING.casting;
    for (const cd of [TUNING.greatFireball.cooldownSeconds - 3 * TUNING.talents.quickFuseSecondsPerPoint, TUNING.blastWave.cooldownSeconds - TUNING.talents.quickWaveMaxSeconds]) {
      expect(globalCooldownSeconds).toBeLessThan(cd);
    }
  });

  it('Orb Tide gaps are about three player widths (user, 2026-12-16)', () => {
    for (const map of MAPS) {
      for (const boss of map.bosses) {
        const t = boss.overrides?.tide ?? TUNING.bossAttacks.tide;
        expect(t.spacingPx - 2 * t.orbRadius).toBeGreaterThanOrEqual(3 * 2 * TUNING.player.radius);
      }
    }
  });

  it('Pylon Grid leaves safe squares of at least three player widths', () => {
    for (const map of MAPS) for (const boss of map.bosses) {
      const p = boss.overrides?.pylons ?? TUNING.bossAttacks.pylons;
      expect(p.spacingPx - p.beamWidthPx).toBeGreaterThanOrEqual(3 * 2 * TUNING.player.radius);
    }
  });

  it('a boss never raises a second Pylon Grid while one is still standing', () => {
    for (const map of MAPS) for (const boss of map.bosses) {
      if (!boss.attacks.includes('pylons')) continue;
      expect(boss.attacks.filter((a) => a === 'pylons')).toHaveLength(1);
      const every = boss.enrage?.attackEverySeconds ?? boss.attackEverySeconds;
      const warning = (boss.overrides?.pylons ?? TUNING.bossAttacks.pylons).warningSeconds;
      expect(boss.attacks.length * every).toBeGreaterThan(warning);
    }
  });

  it('you can walk out of a Bombling blast before the fuse runs out', () => {
    const { triggerPx, fuseSeconds, blastRadiusPx } = TUNING.bombling;
    // From where the fuse is lit to fully outside the blast, with a third of the fuse to spare.
    const seconds = (blastRadiusPx + TUNING.player.radius - triggerPx) / TUNING.player.speed;
    expect(seconds).toBeLessThan(fuseSeconds * (2 / 3));
  });

  it('every boss gives XP', () => {
    for (const map of MAPS) for (const boss of map.bosses) expect(boss.xp).toBeGreaterThan(0);
  });

  it('the player outruns spitters and bloaters', () => {
    expect(TUNING.player.speed).toBeGreaterThan(TUNING.monsters.spitter.speed);
    expect(TUNING.player.speed).toBeGreaterThan(TUNING.monsters.bloater.speed);
  });
});
