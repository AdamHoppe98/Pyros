import { describe, expect, it } from 'vitest';
import { defaultSave, loadSave, SAVE_KEY, SAVE_VERSION, writeSave, type KeyValueStore } from './save';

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

describe('save data', () => {
  it('starts fresh when nothing is saved', () => {
    expect(loadSave(memoryStore())).toEqual(defaultSave());
  });

  it('reads back what was written', () => {
    const store = memoryStore();
    writeSave(store, { version: SAVE_VERSION, totalXp: 1234 });
    expect(loadSave(store).totalXp).toBe(1234);
  });

  it('writes a version number', () => {
    const store = memoryStore();
    writeSave(store, { version: SAVE_VERSION, totalXp: 5 });
    expect(JSON.parse(store.data[SAVE_KEY]!).version).toBe(SAVE_VERSION);
  });

  it('starts fresh instead of crashing on broken data', () => {
    expect(loadSave(memoryStore({ [SAVE_KEY]: '{not json' }))).toEqual(defaultSave());
    expect(loadSave(memoryStore({ [SAVE_KEY]: '{"version":1,"totalXp":"lots"}' }))).toEqual(defaultSave());
    expect(loadSave(memoryStore({ [SAVE_KEY]: '{"version":1,"totalXp":-5}' }))).toEqual(defaultSave());
  });

  it('starts fresh on a save from a newer version it does not understand', () => {
    expect(loadSave(memoryStore({ [SAVE_KEY]: JSON.stringify({ version: SAVE_VERSION + 1, totalXp: 99 }) }))).toEqual(defaultSave());
  });

  it('works without storage (e.g. blocked in a private window)', () => {
    const broken: KeyValueStore = {
      getItem: () => {
        throw new Error('blocked');
      },
      setItem: () => {
        throw new Error('blocked');
      },
    };
    expect(loadSave(broken)).toEqual(defaultSave());
    expect(() => writeSave(broken, defaultSave())).not.toThrow();
  });
});
