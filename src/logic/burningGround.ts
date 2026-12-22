// Burning ground (SPEC.md §6.2): patches of fire left by Scorched Earth (dash, Blast Wave, Pyroblast)
// and Meteor. Enemies in any patch take damage on a shared tick; where patches overlap the
// strongest one counts, not the sum. Times in seconds.

export interface GroundPatch {
  x: number;
  y: number;
  until: number;
  radius: number;
  damage: number;
}

export function addPatch(patches: GroundPatch[], patch: GroundPatch): GroundPatch[] {
  return [...patches, patch];
}

export function expirePatches(patches: GroundPatch[], now: number): GroundPatch[] {
  return patches.filter((p) => now < p.until);
}

/** Damage per tick for an enemy (of `bodyRadius`) at x, y: the strongest patch it touches, or 0. */
export function groundDamageAt(patches: readonly GroundPatch[], x: number, y: number, bodyRadius = 0): number {
  let damage = 0;
  for (const p of patches) {
    const reach = p.radius + bodyRadius;
    if ((p.x - x) ** 2 + (p.y - y) ** 2 <= reach * reach) damage = Math.max(damage, p.damage);
  }
  return damage;
}
