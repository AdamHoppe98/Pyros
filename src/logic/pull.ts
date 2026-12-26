import type { Point } from './geometry';

/**
 * Backdraft (SPEC.md §6.2): how an enemy at `from` moves while it's sucked towards `center`, or
 * null when it's outside the circle. Slows down within `slowWithinPx` and rests on the centre.
 */
export function pullVelocity(from: Point, center: Point, speed: number, rules: { radiusPx: number; slowWithinPx: number }): Point | null {
  const dx = center.x - from.x;
  const dy = center.y - from.y;
  const dist = Math.hypot(dx, dy);
  if (dist > rules.radiusPx) return null;
  if (dist === 0) return { x: 0, y: 0 };
  const v = speed * Math.min(1, dist / rules.slowWithinPx);
  return { x: (dx / dist) * v, y: (dy / dist) * v };
}
