import type { Point, Rect } from './geometry';

export interface SpawnRamp {
  startIntervalSeconds: number;
  minIntervalSeconds: number;
  rampSeconds: number;
}

/** Seconds between monster spawns. Shrinks linearly over the ramp, then holds. */
export function spawnIntervalAt(elapsedSeconds: number, ramp: SpawnRamp): number {
  const t = Math.min(1, Math.max(0, elapsedSeconds / ramp.rampSeconds));
  return ramp.startIntervalSeconds + (ramp.minIntervalSeconds - ramp.startIntervalSeconds) * t;
}

/**
 * A point `margin` px outside the camera view, on a side that lies inside the map.
 * Near a map edge, the sides beyond the edge are skipped.
 */
export function pickSpawnPoint(view: Rect, world: Rect, margin: number, rng: () => number): Point {
  const worldRight = world.x + world.width;
  const worldBottom = world.y + world.height;
  const clampX = (x: number) => Math.min(worldRight, Math.max(world.x, x));
  const clampY = (y: number) => Math.min(worldBottom, Math.max(world.y, y));
  const alongX = () => clampX(view.x - margin + rng() * (view.width + 2 * margin));
  const alongY = () => clampY(view.y - margin + rng() * (view.height + 2 * margin));

  const top = view.y - margin;
  const bottom = view.y + view.height + margin;
  const left = view.x - margin;
  const right = view.x + view.width + margin;

  const sides: Array<() => Point> = [];
  if (top >= world.y) sides.push(() => ({ x: alongX(), y: top }));
  if (bottom <= worldBottom) sides.push(() => ({ x: alongX(), y: bottom }));
  if (left >= world.x) sides.push(() => ({ x: left, y: alongY() }));
  if (right <= worldRight) sides.push(() => ({ x: right, y: alongY() }));

  const side = sides[Math.floor(rng() * sides.length)];
  // The view covers the whole map on every side: no off-screen spot exists.
  if (!side) return { x: world.x + rng() * world.width, y: world.y + rng() * world.height };
  return side();
}

/**
 * The camera's view when it is centred on `center` and kept inside the map.
 * Used instead of the camera's own view, which lags behind on the first frame.
 */
export function viewAround(center: Point, size: { width: number; height: number }, world: Rect): Rect {
  const x = Math.min(world.x + world.width - size.width, Math.max(world.x, center.x - size.width / 2));
  const y = Math.min(world.y + world.height - size.height, Math.max(world.y, center.y - size.height / 2));
  return { x, y, width: size.width, height: size.height };
}

/**
 * Turns a fractional amount per spawn into whole monsters: 0.5 spawns one monster
 * every other time, 2 spawns a pack of two. Returns the leftover fraction to carry.
 */
export function takeWhole(carry: number, amount: number): { count: number; carry: number } {
  const total = carry + amount;
  const count = Math.floor(total);
  return { count, carry: total - count };
}
