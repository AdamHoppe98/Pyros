/** The thresholds a value passed on its way down from `before` to `after` (inclusive of `after`). */
export function crossedThresholds(before: number, after: number, thresholds: readonly number[]): number[] {
  return thresholds.filter((t) => before > t && after <= t);
}
