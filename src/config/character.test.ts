import { describe, expect, it } from 'vitest';
import { talentEffects } from '../logic/talents';
import { characterCards } from './character';

describe('Character screen texts', () => {
  it('explain the auto-attack, Great Fireball and Cauterize with the base numbers', () => {
    const [auto, great, cauterize] = characterCards(talentEffects({}));
    expect(auto!.stats).toBe('16 damage  ·  every 0.6 s  ·  550 px range');
    expect(great!.stats).toBe('64 damage  ·  10 s cooldown  ·  550 px range');
    expect(cauterize!.stats).toBe('+1 HP per monster kill  ·  +50 HP per boss kill');
  });

  it('follow the talent build', () => {
    const [auto, great] = characterCards(talentEffects({ hotterFlames: 1, rapidFire: 3, quickFuse: 3, twinFlame: 1, twinOrbs: 1 }));
    expect(auto!.stats).toBe('17.6 damage  ·  every 0.46 s  ·  550 px range');
    expect(auto!.text).toContain('Twin Flame');
    expect(great!.stats).toContain('7 s cooldown');
    expect(great!.text).toContain('Twin Orbs');
  });
});
