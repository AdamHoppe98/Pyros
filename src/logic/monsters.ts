// Which monster spawns when, and how monsters toughen over a run (SPEC.md §4.2).

/** `shard` never spawns on its own: Shardlings shatter into them (SPEC.md §4.6). */
export type MonsterType = 'ghoul' | 'imp' | 'brute' | 'spitter' | 'bloater' | 'shardling' | 'shard' | 'bombling';

/** Types left out never spawn. */
export type MixWeights = Partial<Record<MonsterType, number>>;

/** Sorted by `fromSeconds`. Each entry holds from its start until the next one. */
export type MixSchedule = readonly { fromSeconds: number; weights: MixWeights }[];

const TYPES: MonsterType[] = ['ghoul', 'imp', 'brute', 'spitter', 'bloater', 'shardling', 'shard', 'bombling'];

export function mixAt(elapsedSeconds: number, schedule: MixSchedule): MixWeights {
  let current = schedule[0]!.weights;
  for (const entry of schedule) {
    if (elapsedSeconds >= entry.fromSeconds) current = entry.weights;
  }
  return current;
}

export function pickMonsterType(elapsedSeconds: number, schedule: MixSchedule, rng: () => number): MonsterType {
  const weights = mixAt(elapsedSeconds, schedule);
  const total = TYPES.reduce((sum, t) => sum + (weights[t] ?? 0), 0);
  let roll = rng() * total;
  for (const t of TYPES) {
    roll -= weights[t] ?? 0;
    if (roll < 0) return t;
  }
  // Float rounding left a sliver: use the last type that can spawn.
  return [...TYPES].reverse().find((t) => (weights[t] ?? 0) > 0) ?? 'ghoul';
}

/** Where a dying Shardling's shards appear: evenly around it at `spreadPx`, the first at a random angle. */
export function shatterPoints(at: { x: number; y: number }, count: number, spreadPx: number, rng: () => number): { x: number; y: number }[] {
  const start = rng() * Math.PI * 2;
  return Array.from({ length: count }, (_, i) => {
    const a = start + (Math.PI * 2 * i) / count;
    return { x: at.x + Math.cos(a) * spreadPx, y: at.y + Math.sin(a) * spreadPx };
  });
}

/**
 * Bomblings run at you and light their fuse once you're within `triggerPx`. A lit fuse never goes
 * out: `fuseEndsAt` (ms) is kept as it is, however far away you get.
 */
export function bomblingFuse(
  fuseEndsAt: number | null, monster: { x: number; y: number }, player: { x: number; y: number },
  now: number, rules: { triggerPx: number; fuseSeconds: number },
): number | null {
  if (fuseEndsAt !== null) return fuseEndsAt;
  const close = Math.hypot(player.x - monster.x, player.y - monster.y) <= rules.triggerPx;
  return close ? now + rules.fuseSeconds * 1000 : null;
}

/** Monster HP multiplier: 1 at the start, growing by `growthPerMinute` each minute. */
export function hpScaleAt(elapsedSeconds: number, growthPerMinute: number): number {
  return 1 + growthPerMinute * (elapsedSeconds / 60);
}

/** Spitters keep their distance: close in when far, back off when near, hold inside a band. */
export function spitterVelocity(
  monster: { x: number; y: number },
  player: { x: number; y: number },
  keepDistance: number,
  speed: number,
): { x: number; y: number } {
  const dx = player.x - monster.x;
  const dy = player.y - monster.y;
  const dist = Math.hypot(dx, dy);
  const band = keepDistance * 0.1;
  if (dist === 0 || Math.abs(dist - keepDistance) <= band) return { x: 0, y: 0 };
  const sign = dist > keepDistance ? 1 : -1;
  return { x: (dx / dist) * speed * sign, y: (dy / dist) * speed * sign };
}
