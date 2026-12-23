import { describe, expect, it } from 'vitest';
import { MAPS } from './maps';
import { behaviourAt, createBrain, rushed, stepBrain } from '../logic/bossBrain';
import { maxAllTalents } from '../logic/save';
import { talentEffects } from '../logic/talents';
import { mixAt } from '../logic/monsters';
import { spawnIntervalAt } from '../logic/spawning';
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

  it('a boss lands about 3 attacks during the pylon warning, and never raises a second grid', () => {
    const shared = TUNING.bossAttacks;
    for (const map of MAPS) for (const boss of map.bosses) for (const hp of [1, 0.1]) {
      if (!boss.attacks.includes('pylons')) continue;
      const o = boss.overrides ?? {};
      const rules = {
        windupSeconds: o.windupSeconds ?? shared.windupSeconds, recoverSeconds: o.recoverSeconds ?? shared.recoverSeconds,
        volley: o.volley ?? shared.volley, nova: o.nova ?? shared.nova, orb: o.orb ?? shared.orb,
        charge: boss.charge ?? { speed: 0, durationSeconds: 0 },
      };
      const rush = rushed(behaviourAt(boss, hp), rules, shared.pylonRush);
      const warning = (o.pylons ?? shared.pylons).warningSeconds;
      // From the moment the pylons rise: recovering, with the attack after 'pylons' up next.
      let brain = { ...createBrain(), phase: 'recover' as const, attackIndex: boss.attacks.indexOf('pylons') + 1 } as ReturnType<typeof createBrain>;
      const attacks: string[] = [];
      for (let t = 0; t < warning; t += 1 / 60) {
        const before = brain.phase;
        const out = stepBrain(brain, 1 / 60, { x: 0, y: 0 }, { x: 300, y: 0 }, rush.behaviour, rush.rules);
        brain = out.brain;
        if (out.fire) attacks.push(out.fire.attack);
        else if (brain.phase === 'charge' && before !== 'charge') attacks.push('charge');
      }
      expect(attacks.length, boss.name).toBeGreaterThanOrEqual(3);
      expect(attacks, boss.name).not.toContain('pylons');
    }
  });

  it('a Bombling pack comes every 4.5 to 5.5 s on map 5, on Normal (user, 2026-12-23)', () => {
    const map = MAPS[4]!;
    for (let t = 0; t <= 600; t += 10) {
      const weights = mixAt(t, map.mix);
      const total = Object.values(weights).reduce((sum, w) => sum + w, 0);
      const seconds = (spawnIntervalAt(t, TUNING.spawning) / map.spawnRate) * (total / weights.bombling!);
      expect(seconds, `at ${t} s`).toBeGreaterThanOrEqual(4.5);
      expect(seconds, `at ${t} s`).toBeLessThanOrEqual(5.5);
    }
  });

  it('one dash away from a lit Bombling clears its blast, and you outrun it while it is lit', () => {
    const { triggerPx, fuseSeconds, blastRadiusPx, litSpeedFactor } = TUNING.bombling;
    const litSpeed = TUNING.monsters.bombling.speed * litSpeedFactor;
    expect(litSpeed).toBeLessThan(TUNING.player.speed);
    // Dash straight away and keep running; it chases for the whole fuse.
    const gap = triggerPx + TUNING.dash.speed * TUNING.dash.durationSeconds - litSpeed * fuseSeconds;
    const gapRunning = gap + TUNING.player.speed * (fuseSeconds - TUNING.dash.durationSeconds);
    expect(gapRunning).toBeGreaterThan(blastRadiusPx + TUNING.player.radius);
  });

  it('a boss charge kills even with every HP talent and a full shield (user, 2026-12-23)', () => {
    const maxHp = talentEffects(maxAllTalents()).maxHp;
    expect(TUNING.bossAttacks.chargeDamage).toBeGreaterThan(maxHp * (1 + TUNING.player.shieldCapFraction));
  });

  it('every boss gives XP', () => {
    for (const map of MAPS) for (const boss of map.bosses) expect(boss.xp).toBeGreaterThan(0);
  });

  it('the player outruns spitters and bloaters', () => {
    expect(TUNING.player.speed).toBeGreaterThan(TUNING.monsters.spitter.speed);
    expect(TUNING.player.speed).toBeGreaterThan(TUNING.monsters.bloater.speed);
  });
});
