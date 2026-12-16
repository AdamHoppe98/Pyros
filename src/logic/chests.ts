import type { Point, Rect } from './geometry';
import { addShield, healBy, type Vitals } from './health';

// Chests (SPEC.md §4.4): HP + shield + XP. The XP is added by the caller.

/** Heals up to max HP and adds shield up to the shield cap. */
export function openChest(v: Vitals, reward: { heal: number; shield: number }): Vitals {
  return addShield(healBy(v, reward.heal), reward.shield);
}

/**
 * A spot between `minDistance` and `maxDistance` from the player, at least
 * `edgeMargin` inside the map, so the player has to go and get it.
 */
export function pickChestPoint(
  player: Point,
  world: Rect,
  opts: { minDistance: number; maxDistance: number; edgeMargin: number },
  rng: () => number,
): Point {
  const minX = world.x + opts.edgeMargin;
  const maxX = world.x + world.width - opts.edgeMargin;
  const minY = world.y + opts.edgeMargin;
  const maxY = world.y + world.height - opts.edgeMargin;
  const inside = (p: Point) => p.x >= minX && p.x <= maxX && p.y >= minY && p.y <= maxY;

  for (let i = 0; i < 50; i++) {
    const angle = rng() * Math.PI * 2;
    const dist = opts.minDistance + rng() * (opts.maxDistance - opts.minDistance);
    const p = { x: player.x + Math.cos(angle) * dist, y: player.y + Math.sin(angle) * dist };
    if (inside(p)) return p;
  }
  // Very unlikely: head toward the middle of the map.
  const cx = world.x + world.width / 2;
  const cy = world.y + world.height / 2;
  const len = Math.hypot(cx - player.x, cy - player.y) || 1;
  return { x: player.x + ((cx - player.x) / len) * opts.minDistance, y: player.y + ((cy - player.y) / len) * opts.minDistance };
}

/**
 * Where to draw an arrow pointing to an off-screen target, in screen coordinates, or null
 * when the target is visible. It sits on the line from the middle of the screen towards the
 * target, `reach` of the way out to the screen edge (1 = at the edge, minus `margin`).
 */
export function edgeIndicator(view: Rect, target: Point, margin: number, reach = 1): { x: number; y: number; angle: number } | null {
  const onScreen =
    target.x >= view.x && target.x <= view.x + view.width && target.y >= view.y && target.y <= view.y + view.height;
  if (onScreen) return null;

  const cx = view.x + view.width / 2;
  const cy = view.y + view.height / 2;
  const dx = target.x - cx;
  const dy = target.y - cy;
  const tx = dx === 0 ? Infinity : (view.width / 2 - margin) / Math.abs(dx);
  const ty = dy === 0 ? Infinity : (view.height / 2 - margin) / Math.abs(dy);
  const t = Math.min(tx, ty) * reach;
  return { x: view.width / 2 + dx * t, y: view.height / 2 + dy * t, angle: Math.atan2(dy, dx) };
}
