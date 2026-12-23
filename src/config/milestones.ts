import type { IconName } from '../art/sprites';
import { TUNING } from './tuning';

// Milestones (SPEC.md §6.3): a perk at levels 10, 20 and 30. They unlock by themselves and cost no
// talent points. What they do is worked out in src/logic/milestones.ts.

export interface MilestoneDef {
  level: number;
  name: string;
  icon: IconName;
  description: string;
}

const M = TUNING.milestones;
const POTION = M.shieldPotion;

export const MILESTONES: readonly [MilestoneDef, MilestoneDef, MilestoneDef] = [
  { level: 10, name: 'Warm Start', icon: 'warm-start', description: `Start every run with ${M.warmStartShield} shield.` },
  {
    level: 20, name: 'Shield Potion', icon: 'shield-potion',
    description: `+${POTION.shield} shield every ${POTION.cooldownSeconds / 60} min. Each chest takes ${POTION.chestCutSeconds} s off.`,
  },
  { level: 30, name: 'Double Dash', icon: 'double-dash', description: `Store ${M.dashCharges} dashes.` },
];
