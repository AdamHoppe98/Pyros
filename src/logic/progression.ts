import { TUNING } from '../config/tuning';

/** XP needed to go from `level` to `level + 1` (SPEC.md §6.1). */
export function xpToNextLevel(level: number): number {
  const { xpCurveBase, xpCurveExponent } = TUNING.progression;
  return Math.round(xpCurveBase * level ** xpCurveExponent);
}
