import { describe, expect, it } from 'vitest';
import { NORMAL_DIFFICULTY } from './difficulty';
import { defaultSave, loadSave, resetProgress, SAVE_KEY, SAVE_VERSION, writeSave, type KeyValueStore, type SaveData } from './save';

function memoryStore(initial: Record<string, string> = {}): KeyValueStore & { data: Record<string, string> } {
  const data = { ...initial };
  return {
    data,
    getItem: (k) => data[k] ?? null,
    setItem: (k, v) => {
      data[k] = v;
    },
  };
}

const sample: SaveData = { version: SAVE_VERSION, totalXp: 1234, difficulty: { monsterAmount: 3, spawnFrequency: 1, monsterHp: 4 } };

describe('save data', () => {
  it('starts fresh when nothing is saved', () => {
    expect(loadSave(memoryStore())).toEqual(defaultSave());
  });

  it('starts on Normal difficulty', () => {
    expect(defaultSave().difficulty).toEqual(NORMAL_DIFFICULTY);
  });

  it('reads back what was written', () => {
    const store = memoryStore();
    writeSave(store, sample);
    expect(loadSave(store)).toEqual(sample);
  });

  it('writes a version number', () => {
    const store = memoryStore();
    writeSave(store, sample);
    expect(JSON.parse(store.data[SAVE_KEY]!).version).toBe(SAVE_VERSION);
  });

  it('upgrades a version 1 save, keeping its XP', () => {
    const store = memoryStore({ [SAVE_KEY]: JSON.stringify({ version: 1, totalXp: 381 }) });
    expect(loadSave(store)).toEqual({ version: SAVE_VERSION, totalXp: 381, difficulty: NORMAL_DIFFICULTY });
  });

  it('keeps the XP when only the difficulty is broken', () => {
    const raw = JSON.stringify({ version: 2, totalXp: 50, difficulty: { monsterAmount: 'hard' } });
    expect(loadSave(memoryStore({ [SAVE_KEY]: raw }))).toEqual({ version: SAVE_VERSION, totalXp: 50, difficulty: NORMAL_DIFFICULTY });
  });

  it('starts fresh instead of crashing on broken data', () => {
    expect(loadSave(memoryStore({ [SAVE_KEY]: '{not json' }))).toEqual(defaultSave());
    expect(loadSave(memoryStore({ [SAVE_KEY]: '{"version":1,"totalXp":"lots"}' }))).toEqual(defaultSave());
    expect(loadSave(memoryStore({ [SAVE_KEY]: '{"version":2,"totalXp":-5}' }))).toEqual(defaultSave());
  });

  it('starts fresh on a save from a newer version it does not understand', () => {
    expect(loadSave(memoryStore({ [SAVE_KEY]: JSON.stringify({ ...sample, version: SAVE_VERSION + 1 }) }))).toEqual(defaultSave());
  });

  it('works without storage (e.g. blocked in a private window)', () => {
    const fail = () => {
      throw new Error('blocked');
    };
    const broken: KeyValueStore = { getItem: fail, setItem: fail };
    expect(loadSave(broken)).toEqual(defaultSave());
    expect(() => writeSave(broken, defaultSave())).not.toThrow();
  });

  it('reset clears progress but keeps the difficulty settings', () => {
    expect(resetProgress(sample)).toEqual({ ...defaultSave(), difficulty: sample.difficulty });
  });
});
