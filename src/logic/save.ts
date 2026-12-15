import { isDifficultySettings, NORMAL_DIFFICULTY, type DifficultySettings } from './difficulty';
import { levelInfo } from './progression';
import { sanitizeTalents, type TalentPoints } from './talents';

// Persistent progress (SPEC.md §10). Stored as versioned JSON; bump SAVE_VERSION
// and add a migration in `loadSave` whenever the shape changes.
//
// v1: { totalXp }
// v2: + difficulty
// v3: + talents

export const SAVE_KEY = 'pyros.save';
export const SAVE_VERSION = 3;

export interface SaveData {
  version: number;
  /** Lifetime XP banked. Level and progress are derived from it. */
  totalXp: number;
  difficulty: DifficultySettings;
  /** Points spent per talent. Spare points are derived from the level. */
  talents: TalentPoints;
}

/** The part of `localStorage` we use, so tests can pass a fake. */
export interface KeyValueStore {
  getItem(key: string): string | null;
  setItem(key: string, value: string): void;
}

export function defaultSave(): SaveData {
  return { version: SAVE_VERSION, totalXp: 0, difficulty: { ...NORMAL_DIFFICULTY }, talents: {} };
}

/** Never throws: missing, broken or unknown data gives a fresh save. */
export function loadSave(store: KeyValueStore): SaveData {
  try {
    const raw = store.getItem(SAVE_KEY);
    if (!raw) return defaultSave();
    const data: unknown = JSON.parse(raw);
    if (typeof data !== 'object' || data === null) return defaultSave();
    const d = data as Record<string, unknown>;

    if (d.version !== 1 && d.version !== 2 && d.version !== 3) return defaultSave();
    if (!isValidXp(d.totalXp)) return defaultSave();
    // Older versions lack later fields; a broken field isn't worth losing XP over.
    const difficulty = d.version >= 2 && isDifficultySettings(d.difficulty) ? d.difficulty : { ...NORMAL_DIFFICULTY };
    const talents = d.version >= 3 ? sanitizeTalents(d.talents, levelInfo(d.totalXp).level) : {};
    return { version: SAVE_VERSION, totalXp: d.totalXp, difficulty, talents };
  } catch {
    return defaultSave();
  }
}

/** Never throws: if storage is blocked, progress just isn't kept. */
export function writeSave(store: KeyValueStore, data: SaveData): void {
  try {
    store.setItem(SAVE_KEY, JSON.stringify(data));
  } catch {
    // Storage full or blocked (private window). Nothing useful to do.
  }
}

/** "Reset Progress": level, XP and talents go back to zero; settings such as difficulty stay. */
export function resetProgress(save: SaveData): SaveData {
  return { ...defaultSave(), difficulty: save.difficulty };
}

function isValidXp(xp: unknown): xp is number {
  return typeof xp === 'number' && Number.isFinite(xp) && xp >= 0;
}
