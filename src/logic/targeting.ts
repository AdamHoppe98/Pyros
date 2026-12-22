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

/**
 * Meteor's aim: of the enemies within `maxRange`, the one with the most enemies (itself included)
 * within `radius` around it. Ties go to the one nearest `from`. Returns its position.
 */
export function densestSpot(from: Point, enemies: readonly Point[], maxRange: number, radius: number): Point | null {
  let best: Point | null = null;
  let bestCount = 0;
  let bestDistSq = Infinity;
  for (const c of enemies) {
    const distSq = (c.x - from.x) ** 2 + (c.y - from.y) ** 2;
    if (distSq > maxRange * maxRange) continue;
    const count = enemies.filter((e) => (e.x - c.x) ** 2 + (e.y - c.y) ** 2 <= radius * radius).length;
    if (count > bestCount || (count === bestCount && distSq < bestDistSq)) {
      best = { x: c.x, y: c.y };
      bestCount = count;
      bestDistSq = distSq;
    }
  }
  return best;
}

/**
 * Meteor Shower: up to `count` more spots for smaller meteors after the first one landed at
 * `first`. Enemies the first meteor covers (within `firstRadius`) don't count, and each new spot
 * takes its own enemies out of the running, so the meteors spread over different crowds.
 */
export function moreSpots(from: Point, enemies: readonly Point[], first: Point, firstRadius: number,
  maxRange: number, radius: number, count: number): Point[] {
  const outside = (spot: Point, r: number) => (e: Point) => (e.x - spot.x) ** 2 + (e.y - spot.y) ** 2 > r * r;
  let left = enemies.filter(outside(first, firstRadius));
  const spots: Point[] = [];
  for (let i = 0; i < count; i++) {
    const spot = densestSpot(from, left, maxRange, radius);
    if (!spot) break;
    spots.push(spot);
    left = left.filter(outside(spot, radius));
  }
  return spots;
}
