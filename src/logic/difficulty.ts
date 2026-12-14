import { TUNING } from '../config/tuning';

// Start-screen difficulty (SPEC.md §9). Settings are stored as step indices
// into the lists in TUNING.difficulty, so tuning can change without breaking saves.

export interface DifficultySettings {
  monsterAmount: number;
  spawnFrequency: number;
  monsterHp: number;
}

export type DifficultyKey = keyof DifficultySettings;

export interface ResolvedDifficulty {
  /** Monsters per spawn, relative to Normal. */
  monsterAmount: number;
  /** Spawn rate, relative to Normal. */
  spawnFrequency: number;
  /** HP of monsters and bosses, relative to Normal. */
  monsterHp: number;
  xpMultiplier: number;
}

export const NORMAL_STEP = 2;
export const NORMAL_DIFFICULTY: DifficultySettings = { monsterAmount: NORMAL_STEP, spawnFrequency: NORMAL_STEP, monsterHp: NORMAL_STEP };

const LAST_STEP = TUNING.difficulty.steps.length - 1;
const clampStep = (i: number) => Math.min(LAST_STEP, Math.max(0, Math.round(i)));

export function resolveDifficulty(settings: DifficultySettings): ResolvedDifficulty {
  const d = TUNING.difficulty;
  const monsterAmount = d.monsterAmount[clampStep(settings.monsterAmount)]!;
  const spawnFrequency = d.spawnFrequency[clampStep(settings.spawnFrequency)]!;
  const monsterHp = d.monsterHp[clampStep(settings.monsterHp)]!;
  // "Pressure": enemy HP coming at you per second, relative to Normal.
  const pressure = monsterAmount * spawnFrequency * monsterHp;
  const xpMultiplier = Math.min(d.xpMultiplierMax, Math.max(d.xpMultiplierMin, pressure ** d.xpExponent));
  return { monsterAmount, spawnFrequency, monsterHp, xpMultiplier };
}

export function stepDifficulty(settings: DifficultySettings, key: DifficultyKey, delta: number): DifficultySettings {
  return { ...settings, [key]: clampStep(settings[key] + delta) };
}

export function isDifficultySettings(value: unknown): value is DifficultySettings {
  if (typeof value !== 'object' || value === null) return false;
  const v = value as Record<string, unknown>;
  return (['monsterAmount', 'spawnFrequency', 'monsterHp'] as const).every(
    (k) => Number.isInteger(v[k]) && (v[k] as number) >= 0 && (v[k] as number) <= LAST_STEP,
  );
}
