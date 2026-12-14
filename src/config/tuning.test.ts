import { describe, expect, it } from 'vitest';
import { TUNING } from './tuning';

// Design rules from SPEC.md that the numbers must keep obeying while we tune.
describe('tuning', () => {
  it('Great Fireball one-shots a ghoul', () => {
    expect(TUNING.greatFireball.damage).toBeGreaterThanOrEqual(TUNING.monsters.ghoul.hp);
  });

  it('every boss gives XP', () => {
    for (const boss of TUNING.bosses) expect(boss.xp).toBeGreaterThan(0);
  });
});
