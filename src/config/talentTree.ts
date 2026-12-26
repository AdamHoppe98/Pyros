import type { IconName } from '../art/sprites';
import { TUNING } from './tuning';

// The talent tree's layout and texts (SPEC.md §6.2). Rules live in src/logic/talents.ts.

export type TalentId =
  | 'quickFuse' | 'toughened' | 'flameGuard'
  | 'biggerBang' | 'blastWave' | 'hotterFlames'
  | 'twinFlame' | 'quickWave' | 'meteor'
  | 'rapidFire' | 'wideWave' | 'burningSkin'
  | 'overcharge' | 'ricochet' | 'scorchedEarth'
  | 'pyroblast' | 'backdraft' | 'hotFeet'
  | 'fireWard' | 'ignite' | 'twinOrbs'
  | 'fireTotem' | 'combustion' | 'meteorShower';

export interface TalentDef {
  id: TalentId;
  name: string;
  /** 0-based row and column in the tree. */
  row: number;
  col: number;
  maxPoints: number;
  description: string;
  /** Ability talents use the ability's own icon. */
  icon: IconName;
  /** A talent that must have a point first (on top of the row lock). */
  requires?: TalentId;
}

const T = TUNING.talents;
const SE = TUNING.scorchedEarth;
const pct = (x: number) => `${Math.round(x * 100)}%`;

export const TALENTS: readonly TalentDef[] = [
  { id: 'quickFuse', icon: 'quick-fuse', name: 'Quick Fuse', row: 0, col: 0, maxPoints: 3,
    description: `Great Fireball cooldown −${T.quickFuseSecondsPerPoint} s per point.` },
  { id: 'toughened', icon: 'toughened', name: 'Toughened', row: 0, col: 1, maxPoints: 3,
    description: `+${T.toughenedHpPerPoint} max HP per point.` },
  { id: 'flameGuard', icon: 'flame-guard', name: 'Flame Guard', row: 0, col: 2, maxPoints: 3,
    description: `Each Flame Dash gives +${T.flameGuardShieldPerPoint} shield per point.` },

  { id: 'biggerBang', icon: 'bigger-bang', name: 'Bigger Bang', row: 1, col: 0, maxPoints: 3,
    description: `Great Fireball +${pct(T.biggerBangDamagePerPoint)} damage per point.` },
  { id: 'blastWave', icon: 'blast-wave', name: 'Blast Wave', row: 1, col: 1, maxPoints: 1,
    description: `New ability: a ring of fire out to ${TUNING.blastWave.radiusPx} px, ${TUNING.blastWave.damage} damage to everything it passes. ${TUNING.blastWave.cooldownSeconds} s cooldown.` },
  { id: 'hotterFlames', icon: 'hotter-flames', name: 'Hotter Flames', row: 1, col: 2, maxPoints: 3,
    description: `Auto-attack +${pct(T.hotterFlamesDamagePerPoint)} damage per point.` },

  { id: 'twinFlame', icon: 'twin-flame', name: 'Twin Flame', row: 2, col: 0, maxPoints: 1,
    description: 'Auto-attack fires a second shot at a different enemy.' },
  { id: 'quickWave', icon: 'quick-wave', name: 'Quick Wave', row: 2, col: 1, maxPoints: 1,
    description: `Each enemy a Blast Wave hits takes ${T.quickWaveSecondsPerHit} s off its cooldown, up to ${T.quickWaveMaxSeconds} s.` },
  { id: 'meteor', icon: 'meteor', name: 'Meteor', row: 2, col: 2, maxPoints: 1,
    description: `New ability: a meteor falls on the thickest crowd within ${TUNING.meteor.rangePx} px for ${TUNING.meteor.damage} damage, then the ground burns for ${TUNING.meteor.burnSeconds} s. ${TUNING.meteor.cooldownSeconds} s cooldown.` },

  { id: 'rapidFire', icon: 'rapid-fire', name: 'Rapid Fire', row: 3, col: 0, maxPoints: 3,
    description: `Auto-attack fires ${pct(T.rapidFireIntervalPerPoint)} faster per point.` },
  { id: 'wideWave', icon: 'wide-wave', name: 'Wide Wave', row: 3, col: 1, maxPoints: 3,
    description: `Blast Wave reaches +${T.wideWaveRadiusPerPoint} px per point.` },
  { id: 'burningSkin', icon: 'burning-skin', name: 'Burning Skin', row: 3, col: 2, maxPoints: 3,
    description: `Monsters touching you take ${T.burningSkinDamagePerPoint} damage per point, every ${T.burningSkinIntervalSeconds} s.` },

  { id: 'overcharge', icon: 'overcharge', name: 'Overcharge', row: 4, col: 0, maxPoints: 1,
    description: `Great Fireball does ×${T.overchargeMultiplier} damage to the first enemy it hits.` },
  { id: 'ricochet', icon: 'ricochet', name: 'Ricochet', row: 4, col: 1, maxPoints: 3,
    description: `A fireball that kills flies on to the nearest other enemy within ${TUNING.ricochet.rangePx} px. 1 bounce per point.` },
  { id: 'scorchedEarth', icon: 'scorched-earth', name: 'Scorched Earth', row: 4, col: 2, maxPoints: 1,
    description: `Your fire stays on the ground for ${SE.trail.lifetimeSeconds} s, ${SE.trail.damage} damage every ${TUNING.burningGround.tickSeconds} s: Flame Dash leaves a trail, Blast Wave leaves the ground it covered burning, and Pyroblast leaves lava all along its path.` },

  { id: 'pyroblast', icon: 'pyroblast', name: 'Pyroblast', row: 5, col: 0, maxPoints: 1,
    description: `New ability: stand still for ${TUNING.pyroblast.castSeconds} s to cast a fireball ×${TUNING.pyroblast.sizeMultiplier} the size and damage of the Great Fireball. Moving cancels it. ${TUNING.pyroblast.cooldownSeconds} s cooldown.` },
  { id: 'backdraft', icon: 'backdraft', name: 'Backdraft', row: 5, col: 1, maxPoints: 1, requires: 'blastWave',
    description: `Needs Blast Wave. For ${TUNING.backdraft.seconds} s it sucks monsters and bosses to its middle, from inside the circle it leaves burning with Scorched Earth. A charging boss can't be moved.` },
  { id: 'hotFeet', icon: 'hot-feet', name: 'Hot Feet', row: 5, col: 2, maxPoints: 1,
    description: `Each time a monster or boss hits you by touch, Flame Dash's cooldown drops by ${T.hotFeetSecondsPerHit} s. Shots, spells and explosions don't count.` },

  { id: 'fireWard', icon: 'fire-ward', name: 'Fire Ward', row: 6, col: 0, maxPoints: 1, requires: 'pyroblast',
    description: 'Needs Pyroblast. While you cast Pyroblast, nothing can hurt you, not even a boss charge.' },
  { id: 'ignite', icon: 'ignite', name: 'Ignite', row: 6, col: 1, maxPoints: 1,
    description: `Great Fireball and Pyroblast set every enemy they hit on fire for ${pct(TUNING.ignite.damageFraction)} of the hit's damage over ${TUNING.ignite.seconds} s. Each hit burns on its own, so they add up.` },
  { id: 'twinOrbs', icon: 'twin-orbs', name: 'Twin Orbs', row: 6, col: 2, maxPoints: 1,
    description: 'The Great Fireball comes in twos: the second orb flies at the nearest other enemy.' },

  { id: 'fireTotem', icon: 'fire-totem', name: 'Fire Totem', row: 7, col: 0, maxPoints: 1,
    description: `New ability: plant a totem that sends out a Blast Wave every ${TUNING.fireTotem.pulseEverySeconds} s for ${TUNING.fireTotem.lifetimeSeconds} s, ${TUNING.blastWave.damage * TUNING.fireTotem.damageFraction} damage each. Wide Wave makes them reach further. ${TUNING.fireTotem.cooldownSeconds} s cooldown.` },
  { id: 'combustion', icon: 'combustion', name: 'Combustion', row: 7, col: 1, maxPoints: 3,
    description: `A monster that dies has a ${pct(TUNING.combustion.chancePerPoint)} chance per point to explode: ${TUNING.combustion.damage} damage within ${TUNING.combustion.radiusPx} px. Explosions can set off more.` },
  { id: 'meteorShower', icon: 'meteor-shower', name: 'Meteor Shower', row: 7, col: 2, maxPoints: 1, requires: 'meteor',
    description: `Needs Meteor. ${TUNING.meteorShower.extraMeteors} smaller meteors fall with it on the next-thickest crowds: ${TUNING.meteorShower.damage} damage each.` },
];

export const TALENT_ROWS = Math.max(...TALENTS.map((t) => t.row)) + 1;
