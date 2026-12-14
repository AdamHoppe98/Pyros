import type { Point, Rect } from './geometry';

/**
 * A spawn point just off-screen in the direction the player is moving, within
 * ±`spreadRadians` of it, so running away leads into new monsters (SPEC.md §4.2).
 * Null when standing still or when that spot would be outside the map; the caller
 * then falls back to a normal spawn.
 */
export function pickSpawnPointAhead(
  view: Rect,
  world: Rect,
  margin: number,
  heading: Point,
  spreadRadians: number,
  rng: () => number,
): Point | null {
  const len = Math.hypot(heading.x, heading.y);
  if (len === 0) return null;

  const angle = Math.atan2(heading.y, heading.x) + (rng() * 2 - 1) * spreadRadians;
  const dx = Math.cos(angle);
  const dy = Math.sin(angle);

  // Walk from the view's centre along the angle to the view's edge, then `margin` further out.
  const halfW = view.width / 2 + margin;
  const halfH = view.height / 2 + margin;
  const t = Math.min(dx === 0 ? Infinity : halfW / Math.abs(dx), dy === 0 ? Infinity : halfH / Math.abs(dy));
  const p = { x: view.x + view.width / 2 + dx * t, y: view.y + view.height / 2 + dy * t };

  const insideWorld = p.x >= world.x && p.x <= world.x + world.width && p.y >= world.y && p.y <= world.y + world.height;
  return insideWorld ? p : null;
}
