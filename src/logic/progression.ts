import { TUNING } from '../config/tuning';

/** XP needed to go from `level` to `level + 1` (SPEC.md §6.1). */
export function xpToNextLevel(level: number): number {
  const { xpCurveBase, xpCurveExponent } = TUNING.progression;
  return Math.round(xpCurveBase * level ** xpCurveExponent);
}

export interface LevelInfo {
  level: number;
  /** XP earned toward the next level. */
  xpIntoLevel: number;
  /** XP the next level costs, or null at max level. */
  xpForNext: number | null;
}

/** Level and progress from the lifetime XP total (the save stores only the total). */
export function levelInfo(totalXp: number): LevelInfo {
  const { maxLevel } = TUNING.progression;
  let level = 1;
  let rest = Math.max(0, totalXp);
  while (level < maxLevel && rest >= xpToNextLevel(level)) {
    rest -= xpToNextLevel(level);
    level++;
  }
  if (level >= maxLevel) return { level: maxLevel, xpIntoLevel: 0, xpForNext: null };
  return { level, xpIntoLevel: rest, xpForNext: xpToNextLevel(level) };
}

/** XP banked at the end of a run: all of it on a win, part of it on a loss. */
export function xpKept(earned: number, outcome: 'won' | 'lost'): number {
  return outcome === 'won' ? earned : Math.floor(earned * TUNING.progression.xpKeptOnLoss);
}
