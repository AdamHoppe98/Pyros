import { isDifficultySettings, NORMAL_DIFFICULTY, type DifficultySettings } from './difficulty';
import { MAPS } from '../config/maps';
import { TALENTS } from '../config/talentTree';
import { addAction, DEFAULT_BINDINGS, sanitizeBindings, type KeyBindings } from './keybinds';
import { levelInfo } from './progression';
import { TUNING } from '../config/tuning';
import { keepOpenTalents, sanitizeTalents, TREE_POINTS, type TalentPoints } from './talents';

// Persistent progress (SPEC.md §10). Stored as versioned JSON; bump SAVE_VERSION
// and add a migration in `loadSave` whenever the shape changes.
//
// v1: { totalXp }
// v2: + difficulty
// v3: + talents
// v4: + unlockedMap, selectedMap
// v5: + keys (key bindings)
// v6: talent rework: talents refunded, the `fireblast` key becomes `pyroblast`
// v7: + the `meteor` key (R, or the first free letter)
// v8: Fire Trail, Ember Field and Living Bomb become one talent, Scorched Earth (1 point)
// v9: Cauterize (now built in) and Steady Hands leave the tree, Fire Ward moves up a row
// v10: Long Dash becomes Hot Feet, in the same place
// v11: + the `shieldPotion` key (C, or the first free letter)
// v12: + the `fireTotem` key (V, or the first free letter)
// v13: Scorched Earth swaps places with Backdraft, and Meteor with Hot Feet; talents no longer open are refunded
// v14: Burning Skin becomes Thick Skin, in the same place

export const SAVE_KEY = 'pyros.save';
export const SAVE_VERSION = 14;

export interface SaveData {
  version: number;
  /** Lifetime XP banked. Level and progress are derived from it. */
  totalXp: number;
  difficulty: DifficultySettings;
  /** Points spent per talent. Spare points are derived from the level. */
  talents: TalentPoints;
  /** Highest map opened by winning (0 = map 1 only). */
  unlockedMap: number;
  /** The map the next run is played on. Never above `unlockedMap`. */
  selectedMap: number;
  /** Key bindings from the Controls screen. */
  keys: KeyBindings;
}

/** The part of `localStorage` we use, so tests can pass a fake. */
export interface KeyValueStore {
  getItem(key: string): string | null;
  setItem(key: string, value: string): void;
}

export function defaultSave(): SaveData {
  return { version: SAVE_VERSION, totalXp: 0, difficulty: { ...NORMAL_DIFFICULTY }, talents: {}, unlockedMap: 0, selectedMap: 0, keys: { ...DEFAULT_BINDINGS } };
}

/** Never throws: missing, broken or unknown data gives a fresh save. */
export function loadSave(store: KeyValueStore): SaveData {
  try {
    const raw = store.getItem(SAVE_KEY);
    if (!raw) return defaultSave();
    const data: unknown = JSON.parse(raw);
    if (typeof data !== 'object' || data === null) return defaultSave();
    const d = data as Record<string, unknown>;

    const version = d.version;
    if (typeof version !== 'number' || !Number.isInteger(version) || version < 1 || version > SAVE_VERSION) return defaultSave();
    if (!isValidXp(d.totalXp)) return defaultSave();
    // Older versions lack later fields; a broken field isn't worth losing XP over.
    const difficulty = version >= 2 && isDifficultySettings(d.difficulty) ? d.difficulty : { ...NORMAL_DIFFICULTY };
    // v6 reshaped the tree, so older builds are refunded.
    const level = levelInfo(d.totalXp).level;
    const talents = version < 6 ? {} : version <= 13 ? keepOpenTalents(upgradeTalents(d.talents), level) : sanitizeTalents(d.talents, level);
    const unlockedMap = version >= 4 ? validMap(d.unlockedMap) : 0;
    const selectedMap = version >= 4 ? Math.min(unlockedMap, validMap(d.selectedMap)) : 0;
    let rawKeys = version >= 5 ? d.keys : undefined;
    if (version === 5) rawKeys = renameFireblastKey(rawKeys);
    if (version >= 5 && version <= 6) rawKeys = addAction(rawKeys, 'meteor', 'R');
    if (version >= 5 && version <= 10) rawKeys = addAction(rawKeys, 'shieldPotion', 'C');
    if (version >= 5 && version <= 11) rawKeys = addAction(rawKeys, 'fireTotem', 'V');
    const keys = rawKeys === undefined ? { ...DEFAULT_BINDINGS } : sanitizeBindings(rawKeys);
    return { version: SAVE_VERSION, totalXp: d.totalXp, difficulty, talents, unlockedMap, selectedMap, keys };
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

/** "Reset Progress": level, XP, talents and maps go back to the start; settings (difficulty, keys) stay. */
export function resetProgress(save: SaveData): SaveData {
  return { ...defaultSave(), difficulty: save.difficulty, keys: save.keys };
}

/** v7 → v8: a point in Fire Trail, Ember Field or Living Bomb becomes Scorched Earth (1 point); the rest are refunded. */
export function mergeBurningGround(talents: unknown): unknown {
  if (typeof talents !== 'object' || talents === null) return talents;
  const { fireTrail, emberField, livingBomb, ...rest } = talents as Record<string, unknown>;
  const had = [fireTrail, emberField, livingBomb].some((p) => typeof p === 'number' && p > 0);
  return had ? { ...rest, scorchedEarth: 1 } : rest;
}

/** Old talents by the names that replaced them. Builds without old names come out unchanged. */
function upgradeTalents(talents: unknown): unknown {
  return renameTalent(renameTalent(mergeBurningGround(talents), 'longDash', 'hotFeet'), 'burningSkin', 'thickSkin');
}

/** Points in a talent go to the one that replaced it in the same place. */
function renameTalent(talents: unknown, from: string, to: string): unknown {
  if (typeof talents !== 'object' || talents === null) return talents;
  const { [from]: points, ...rest } = talents as Record<string, unknown>;
  return points === undefined ? talents : { ...rest, [to]: points };
}

/** v5 → v6: Fireblast's key goes to Pyroblast, which took its place on E. */
function renameFireblastKey(keys: unknown): unknown {
  if (typeof keys !== 'object' || keys === null) return keys;
  const { fireblast, ...rest } = keys as Record<string, unknown>;
  return fireblast === undefined ? keys : { ...rest, pyroblast: fireblast };
}

function validMap(value: unknown): number {
  return Number.isInteger(value) && (value as number) >= 0 && (value as number) < MAPS.length ? (value as number) : 0;
}

function isValidXp(xp: unknown): xp is number {
  return typeof xp === 'number' && Number.isFinite(xp) && xp >= 0;
}

// Test mode (`?test`) has its own talent build with every point of a max-level
// character, kept under a separate key so it never touches the real save.
// A fresh (or broken) build starts with the whole tree maxed.

export const TEST_TALENTS_KEY = 'pyros.testTalents';

export function loadTestTalents(store: KeyValueStore): TalentPoints {
  try {
    const raw = store.getItem(TEST_TALENTS_KEY);
    return raw ? keepOpenTalents(upgradeTalents(JSON.parse(raw)), TEST_BUILD_LEVEL) : maxAllTalents();
  } catch {
    return maxAllTalents();
  }
}

export function writeTestTalents(store: KeyValueStore, points: TalentPoints): void {
  try {
    store.setItem(TEST_TALENTS_KEY, JSON.stringify(points));
  } catch {
    // Blocked storage: the build just isn't remembered.
  }
}

/** Test mode's level: enough points for the whole tree, which holds more than level 30 gives. */
export const TEST_BUILD_LEVEL = TREE_POINTS - TUNING.talents.startingPoints + 1;

/** Every talent at its max. Fits exactly in the test build's points. */
export function maxAllTalents(): TalentPoints {
  return Object.fromEntries(TALENTS.map((t) => [t.id, t.maxPoints]));
}

// Test mode picks any map, locked or not, kept apart from the real save.
export const TEST_MAP_KEY = 'pyros.testMap';

export function loadTestMap(store: KeyValueStore): number {
  try {
    return validMap(JSON.parse(store.getItem(TEST_MAP_KEY) ?? '0'));
  } catch {
    return 0;
  }
}

export function writeTestMap(store: KeyValueStore, mapIndex: number): void {
  try {
    store.setItem(TEST_MAP_KEY, JSON.stringify(mapIndex));
  } catch {
    // Blocked storage: the choice just isn't remembered.
  }
}
