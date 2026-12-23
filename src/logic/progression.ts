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

/** Talent points a run brought in: one per level gained (SPEC.md §6.1). */
export function talentPointsGained(beforeXp: number, afterXp: number): number {
  return Math.max(0, levelInfo(afterXp).level - levelInfo(beforeXp).level);
}

export interface LevelSegment {
  level: number;
  /** Bar fill at the start and end of this piece, 0–1. */
  from: number;
  to: number;
  /** The bar fills up and a level-up follows. */
  levelUp: boolean;
}

/**
 * How the results-screen XP bar animates from `beforeXp` to `afterXp` (lifetime totals):
 * one piece per level, each ending in a level-up except the last. At max level the bar is full.
 */
export function levelSegments(beforeXp: number, afterXp: number): LevelSegment[] {
  const start = levelInfo(beforeXp);
  const end = levelInfo(Math.max(beforeXp, afterXp));
  const frac = (info: LevelInfo) => (info.xpForNext === null ? 1 : info.xpIntoLevel / info.xpForNext);
  const segments: LevelSegment[] = [];
  for (let level = start.level; level <= end.level; level++) {
    const from = level === start.level ? frac(start) : 0;
    const isLast = level === end.level;
    segments.push({ level, from, to: isLast ? frac(end) : 1, levelUp: !isLast });
  }
  return segments;
}
