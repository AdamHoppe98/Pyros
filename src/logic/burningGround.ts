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

/** A horizontal strip of scorched ground, `strength` 0–1 (it fades as the fire goes out). */
export interface ScorchStrip {
  x: number;
  y: number;
  width: number;
  strength: number;
}

/**
 * The scorched ground under the flames: all patches merged into one shape, as strips one
 * `pixel` high that never overlap, so see-through patches don't add up where they cross.
 * Edges are ragged, up to `raggedPx` inside the real one, and sit still on the map.
 */
export function scorchStrips(patches: readonly GroundPatch[], now: number, look: { pixel: number; raggedPx: number; fadeSeconds: number }): ScorchStrip[] {
  const { pixel, raggedPx, fadeSeconds } = look;
  const snap = (v: number) => Math.round(v / pixel) * pixel;
  const rows = new Map<number, { from: number; to: number; strength: number }[]>();
  for (const p of patches) {
    const strength = Math.min(1, (p.until - now) / fadeSeconds);
    if (strength <= 0) continue;
    const ragged = Math.min(raggedPx, p.radius / 4);
    for (let row = Math.floor((p.y - p.radius) / pixel); row * pixel < p.y + p.radius; row++) {
      const dy = (row + 0.5) * pixel - p.y;
      if (Math.abs(dy) >= p.radius) continue;
      const half = Math.sqrt(p.radius ** 2 - dy ** 2);
      // Bites a few pixels big, not a new one on every row, which would look like a comb.
      const bite = (x: number) => ragged * cellNoise(Math.floor(x / (pixel * 4)), Math.floor(row / 3), 3);
      const from = snap(p.x - half + bite(p.x - half));
      const to = snap(p.x + half - bite(p.x + half));
      if (to <= from) continue;
      const spans = rows.get(row);
      if (spans) spans.push({ from, to, strength });
      else rows.set(row, [{ from, to, strength }]);
    }
  }

  const strips: ScorchStrip[] = [];
  for (const [row, spans] of rows) {
    // Cut the row at every patch edge; each piece takes its strongest patch.
    const cuts = [...new Set(spans.flatMap((s) => [s.from, s.to]))].sort((a, b) => a - b);
    let last: ScorchStrip | null = null;
    for (let i = 0; i + 1 < cuts.length; i++) {
      const x = cuts[i]!;
      const width = cuts[i + 1]! - x;
      let strength = 0;
      for (const s of spans) if (s.from <= x && s.to > x) strength = Math.max(strength, s.strength);
      if (strength === 0) continue;
      if (last && last.strength === strength && last.x + last.width === x) last.width += width;
      else strips.push((last = { x, y: row * pixel, width, strength }));
    }
  }
  return strips;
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
