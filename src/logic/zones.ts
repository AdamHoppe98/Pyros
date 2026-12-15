import type { Point, Rect } from './geometry';

// Danger zones (SPEC.md §4.6, "Eruption"; also the Bloater burst): a circle appears, a
// smaller circle inside grows to its edge, and then it detonates. Standing in it hurts.

export interface Zone {
  x: number;
  y: number;
  radius: number;
  /** Scene time (ms) when it appeared and when it detonates. */
  startAt: number;
  detonateAt: number;
  damage: number;
}

export interface ZonePlacement {
  count: number;
  spreadPx: number;
  /** One zone this far ahead along the player's heading: where running straight on lands you. */
  aheadPx: number;
  /** One zone this far behind: where a straight dash back lands you. */
  behindPx: number;
}

/**
 * Zone centres: one on the player, one ahead and one behind along `heading` (a unit
 * vector), the rest scattered within `spreadPx`. All inside the map. Safe ground is to
 * the side, so the player has to think about movement and the dash.
 */
export function placeZones(player: Point, heading: Point, opts: ZonePlacement, world: Rect, rng: () => number): Point[] {
  const { count, spreadPx } = opts;
  const clamp = (p: Point): Point => ({
    x: Math.min(world.x + world.width, Math.max(world.x, p.x)),
    y: Math.min(world.y + world.height, Math.max(world.y, p.y)),
  });
  const zones: Point[] = [
    clamp({ x: player.x, y: player.y }),
    clamp({ x: player.x + heading.x * opts.aheadPx, y: player.y + heading.y * opts.aheadPx }),
    clamp({ x: player.x - heading.x * opts.behindPx, y: player.y - heading.y * opts.behindPx }),
  ].slice(0, count);
  for (let i = zones.length; i < count; i++) {
    const angle = rng() * Math.PI * 2;
    // sqrt spreads them evenly over the area instead of bunching in the middle.
    const dist = Math.sqrt(rng()) * spreadPx;
    zones.push(clamp({ x: player.x + Math.cos(angle) * dist, y: player.y + Math.sin(angle) * dist }));
  }
  return zones;
}

/** 0 when the zone appears, 1 when it detonates: the inner circle's size. */
export function zoneProgress(zone: Zone, now: number): number {
  return Math.min(1, Math.max(0, (now - zone.startAt) / (zone.detonateAt - zone.startAt)));
}

/** The player is hit if any part of their body is in the circle. */
export function isInZone(zone: Zone, player: Point, playerRadius: number): boolean {
  return Math.hypot(player.x - zone.x, player.y - zone.y) <= zone.radius + playerRadius;
}
