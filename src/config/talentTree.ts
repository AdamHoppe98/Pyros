import type { IconName } from '../art/sprites';
import { TUNING } from './tuning';

// The talent tree's layout and texts (SPEC.md §6.2). Rules live in src/logic/talents.ts.

export type TalentId =
  | 'quickFuse' | 'toughened' | 'flameGuard'
  | 'biggerBang' | 'blastWave' | 'hotterFlames'
  | 'twinFlame' | 'quickWave' | 'cauterize'
  | 'burningSkin'
  | 'overcharge'
  | 'pyroblast';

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
}

const T = TUNING.talents;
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
  { id: 'cauterize', icon: 'cauterize', name: 'Cauterize', row: 2, col: 2, maxPoints: 3,
    description: `A kill heals ${T.cauterizeHealPerPoint} HP per point, at most once every ${T.cauterizeCooldownSeconds} s.` },

  { id: 'burningSkin', icon: 'burning-skin', name: 'Burning Skin', row: 3, col: 2, maxPoints: 3,
    description: `Monsters touching you take ${T.burningSkinDamagePerPoint} damage per point, every ${T.burningSkinIntervalSeconds} s.` },

  { id: 'overcharge', icon: 'overcharge', name: 'Overcharge', row: 4, col: 0, maxPoints: 1,
    description: `Great Fireball does ×${T.overchargeMultiplier} damage to the first enemy it hits.` },

  { id: 'pyroblast', icon: 'pyroblast', name: 'Pyroblast', row: 5, col: 0, maxPoints: 1,
    description: `New ability: stand still for ${TUNING.pyroblast.castSeconds} s to cast a fireball ×${TUNING.pyroblast.sizeMultiplier} the size and damage of the Great Fireball. Moving cancels it. ${TUNING.pyroblast.cooldownSeconds} s cooldown.` },
];

export const TALENT_ROWS = Math.max(...TALENTS.map((t) => t.row)) + 1;
