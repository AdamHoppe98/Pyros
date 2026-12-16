// Map unlocking (SPEC.md §4.6). Maps are numbered from 0; `unlocked` is the highest open map.

export function isMapUnlocked(mapIndex: number, unlocked: number, testMode: boolean): boolean {
  return testMode || mapIndex <= unlocked;
}

/** Winning a map opens the next one (never past the last map). */
export function unlockAfterWin(unlocked: number, wonMap: number, mapCount: number): number {
  return Math.max(unlocked, Math.min(mapCount - 1, wonMap + 1));
}

/** The map "Next map" leads to on the results screen: the following one, after a win only. */
export function nextMapAfter(outcome: 'won' | 'lost', mapIndex: number, mapCount: number): number | null {
  return outcome === 'won' && mapIndex < mapCount - 1 ? mapIndex + 1 : null;
}
