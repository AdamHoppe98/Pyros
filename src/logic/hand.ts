import type { Point } from './geometry';

/** Where his flaming hand is: `offset` from his centre, mirrored when he faces left (SPEC.md §5). */
export function handPoint(center: Point, facingLeft: boolean, offset: Point): Point {
  return { x: center.x + (facingLeft ? -offset.x : offset.x), y: center.y + offset.y };
}
