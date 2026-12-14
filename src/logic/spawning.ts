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
