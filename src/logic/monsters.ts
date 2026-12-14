// Which monster spawns when, and how monsters toughen over a run (SPEC.md §4.2).

export type MonsterType = 'ghoul' | 'imp' | 'brute';

export type MixWeights = Record<MonsterType, number>;

/** Sorted by `fromSeconds`. Each entry holds from its start until the next one. */
export type MixSchedule = readonly { fromSeconds: number; weights: MixWeights }[];

const TYPES: MonsterType[] = ['ghoul', 'imp', 'brute'];

export function mixAt(elapsedSeconds: number, schedule: MixSchedule): MixWeights {
  let current = schedule[0]!.weights;
  for (const entry of schedule) {
    if (elapsedSeconds >= entry.fromSeconds) current = entry.weights;
  }
  return current;
}

export function pickMonsterType(elapsedSeconds: number, schedule: MixSchedule, rng: () => number): MonsterType {
  const weights = mixAt(elapsedSeconds, schedule);
  const total = TYPES.reduce((sum, t) => sum + weights[t], 0);
  let roll = rng() * total;
  for (const t of TYPES) {
    roll -= weights[t];
    if (roll < 0) return t;
  }
  // Float rounding left a sliver: use the last type that can spawn.
  return [...TYPES].reverse().find((t) => weights[t] > 0) ?? 'ghoul';
}

/** Monster HP multiplier: 1 at the start, growing by `growthPerMinute` each minute. */
export function hpScaleAt(elapsedSeconds: number, growthPerMinute: number): number {
  return 1 + growthPerMinute * (elapsedSeconds / 60);
}
