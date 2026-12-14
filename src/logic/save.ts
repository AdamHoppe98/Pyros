// Persistent progress (SPEC.md §10). Stored as versioned JSON; bump SAVE_VERSION
// and add a migration in `loadSave` whenever the shape changes.

export const SAVE_KEY = 'pyros.save';
export const SAVE_VERSION = 1;

export interface SaveData {
  version: number;
  /** Lifetime XP banked. Level and progress are derived from it. */
  totalXp: number;
}

/** The part of `localStorage` we use, so tests can pass a fake. */
export interface KeyValueStore {
  getItem(key: string): string | null;
  setItem(key: string, value: string): void;
}

export function defaultSave(): SaveData {
  return { version: SAVE_VERSION, totalXp: 0 };
}

/** Never throws: missing, broken or unknown data gives a fresh save. */
export function loadSave(store: KeyValueStore): SaveData {
  try {
    const raw = store.getItem(SAVE_KEY);
    if (!raw) return defaultSave();
    const data: unknown = JSON.parse(raw);
    if (!isSaveV1(data)) return defaultSave();
    return { version: SAVE_VERSION, totalXp: data.totalXp };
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

function isSaveV1(data: unknown): data is SaveData {
  if (typeof data !== 'object' || data === null) return false;
  const d = data as Record<string, unknown>;
  return d.version === 1 && typeof d.totalXp === 'number' && Number.isFinite(d.totalXp) && d.totalXp >= 0;
}
