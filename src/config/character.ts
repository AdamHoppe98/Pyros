import type { IconName } from '../art/sprites';
import type { TalentEffects } from '../logic/talents';
import { TUNING } from './tuning';

// Texts for the Character screen (SPEC.md §8): what the mage can do before any talents, and how
// it picks its targets. The numbers follow the talent build.

export interface CharacterCard {
  icon: IconName;
  name: string;
  /** Shows the key bound to Great Fireball after the name. */
  showsKey?: boolean;
  /** The numbers, in one line. */
  stats: string;
  text: string;
}

/** At most two decimals, without trailing zeros. */
const num = (x: number) => `${Number(x.toFixed(2))}`;

export function characterCards(e: TalentEffects): CharacterCard[] {
  const { fireball, greatFireball, cauterize } = TUNING;
  return [
    {
      icon: 'hotter-flames',
      name: 'Auto-attack',
      stats: `${num(fireball.damage * e.autoAttackDamageMult)} damage  ·  every ${num(e.autoAttackIntervalSeconds)} s  ·  ${fireball.rangePx} px range`,
      text:
        'Fires by itself while an enemy is in range. It aims at the boss if the boss is in range, otherwise at the nearest monster. ' +
        'Shots at the boss fly through monsters, so a crowd can\'t block them. Other shots stop at the first enemy they hit.' +
        (e.twinFlame ? ' Twin Flame: a second shot goes to the nearest other enemy.' : ''),
    },
    {
      icon: 'great-fireball',
      name: 'Great Fireball',
      showsKey: true,
      stats: `${num(greatFireball.damage * e.greatFireballDamageMult)} damage  ·  ${num(e.greatFireballCooldownSeconds)} s cooldown  ·  ${fireball.rangePx} px range`,
      text:
        'You choose when, it aims by itself: at the boss if the boss is in range, otherwise at the nearest monster. ' +
        'It flies through everything and hits each enemy once. With no enemy in range it\'s greyed out and won\'t fire.' +
        (e.twinOrbs ? ' Twin Orbs: a second orb goes to the nearest other enemy.' : ''),
    },
    {
      icon: 'cauterize',
      name: 'Cauterize',
      stats: `+${cauterize.healPerKill} HP per monster kill  ·  +${cauterize.bossHeal} HP per boss kill`,
      text:
        'Always on. Every kill heals you, whichever of your attacks did it, with no cooldown and never above your max HP. ' +
        'The only other way to heal is to pick up a chest.',
    },
  ];
}
