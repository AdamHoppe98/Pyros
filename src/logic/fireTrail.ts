// Fire Trail (SPEC.md §6.2): the dash drops patches of fire along its path. Each burns for a
// while; enemies standing in any patch take damage on a tick. Times in seconds.

export interface TrailPatch {
  x: number;
  y: number;
  until: number;
}

export function addPatch(patches: TrailPatch[], x: number, y: number, now: number, lifetimeSeconds: number): TrailPatch[] {
  return [...patches, { x, y, until: now + lifetimeSeconds }];
}

export function expirePatches(patches: TrailPatch[], now: number): TrailPatch[] {
  return patches.filter((p) => now < p.until);
}

/** Is a point (an enemy of `bodyRadius`) inside any patch of `radius`? */
export function inTrail(patches: readonly TrailPatch[], x: number, y: number, radius: number, bodyRadius = 0): boolean {
  const reach = radius + bodyRadius;
  return patches.some((p) => (p.x - x) ** 2 + (p.y - y) ** 2 <= reach * reach);
}
