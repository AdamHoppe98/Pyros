import type { Point } from './geometry';

/** The candidate closest to `from` within `maxRange`, or null if none is in range. */
export function findNearest<T extends Point>(from: Point, candidates: Iterable<T>, maxRange: number): T | null {
  let best: T | null = null;
  let bestDistSq = maxRange * maxRange;
  for (const c of candidates) {
    const dx = c.x - from.x;
    const dy = c.y - from.y;
    const distSq = dx * dx + dy * dy;
    if (distSq <= bestDistSq) {
      best = c;
      bestDistSq = distSq;
    }
  }
  return best;
}

/**
 * Auto-attack target: the boss while it's in range, otherwise the nearest monster.
 * Without the boss priority, a crowd of monsters soaks every fireball and a
 * ranged boss is never hit.
 */
export function pickTarget<T extends Point>(from: Point, monsters: Iterable<T>, boss: T | null, maxRange: number): T | null {
  if (boss && findNearest(from, [boss], maxRange)) return boss;
  return findNearest(from, monsters, maxRange);
}
