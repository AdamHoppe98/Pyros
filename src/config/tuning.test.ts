import { describe, expect, it } from 'vitest';
import { TUNING } from './tuning';

// Design rules from SPEC.md that the numbers must keep obeying while we tune.
describe('tuning', () => {
  it('Great Fireball one-shots a ghoul', () => {
    expect(TUNING.greatFireball.damage).toBeGreaterThanOrEqual(TUNING.monsters.ghoul.hp);
  });

  it('Great Fireball one-shots ghouls and imps at the start of a run', () => {
    expect(TUNING.greatFireball.damage).toBeGreaterThanOrEqual(TUNING.monsters.imp.hp);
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

  it('a chest never gives more shield than max HP', () => {
    expect(TUNING.chests.shield).toBeLessThanOrEqual(TUNING.player.maxHp);
  });

  it('every boss gives XP', () => {
    for (const boss of TUNING.bosses) expect(boss.xp).toBeGreaterThan(0);
  });
});
