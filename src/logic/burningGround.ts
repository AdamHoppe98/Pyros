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

/** A place for one flame. The key names its grid cell, so overlapping patches share flames. */
export interface FlameSpot {
  key: string;
  x: number;
  y: number;
}

/** A steady pseudo-random number 0–1 for a grid cell. */
function cellNoise(cx: number, cy: number, salt: number): number {
  const n = Math.sin(cx * 127.1 + cy * 311.7 + salt * 74.7) * 43758.5453;
  return n - Math.floor(n);
}

/**
 * Where flames burn in a circle: one per `spacing`-sized grid cell of the map, nudged off the
 * middle so no grid shows. The spots belong to the map, not the patch, so a dash's many
 * overlapping patches don't pile flames on top of each other.
 */
export function flameSpots(area: { x: number; y: number; radius: number }, spacing: number): FlameSpot[] {
  const spots: FlameSpot[] = [];
  const cell = (v: number) => Math.floor(v / spacing);
  for (let cy = cell(area.y - area.radius); cy <= cell(area.y + area.radius); cy++) {
    for (let cx = cell(area.x - area.radius); cx <= cell(area.x + area.radius); cx++) {
      const x = (cx + 0.2 + 0.6 * cellNoise(cx, cy, 1)) * spacing;
      const y = (cy + 0.2 + 0.6 * cellNoise(cx, cy, 2)) * spacing;
      if ((x - area.x) ** 2 + (y - area.y) ** 2 <= area.radius ** 2) spots.push({ key: `${cx},${cy}`, x, y });
    }
  }
  return spots;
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
