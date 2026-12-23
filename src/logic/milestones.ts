import { MILESTONES, type MilestoneDef } from '../config/milestones';
import { TUNING } from '../config/tuning';

// Milestone rules (SPEC.md §6.3): which perks a level has, and what they do in a run.

export interface MilestoneEffects {
  /** Shield at the start of a run. */
  startShield: number;
  shieldPotion: boolean;
}

export function milestoneEffects(level: number): MilestoneEffects {
  const [warmStart, potion] = MILESTONES;
  const M = TUNING.milestones;
  return {
    startShield: level >= warmStart.level ? M.warmStartShield : 0,
    shieldPotion: level >= potion.level,
  };
}

/** Milestones reached by going from one level to another. */
export function milestonesGained(before: number, after: number): MilestoneDef[] {
  return MILESTONES.filter((m) => m.level > before && m.level <= after);
}
