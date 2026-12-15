import { describe, expect, it } from 'vitest';
import { NORMAL_DIFFICULTY } from './difficulty';
import { defaultSave, loadSave, loadTestTalents, maxAllTalents, resetProgress, SAVE_KEY, TEST_TALENTS_KEY, writeTestTalents, SAVE_VERSION, writeSave, type KeyValueStore, type SaveData } from './save';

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

// 1234 XP is level 6, so 5 talent points.
const sample: SaveData = {
  version: SAVE_VERSION,
  totalXp: 1234,
  difficulty: { monsterAmount: 3, spawnFrequency: 1, monsterHp: 4 },
  talents: { toughened: 3, fireblast: 1 },
};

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
    expect(loadSave(store)).toEqual({ version: SAVE_VERSION, totalXp: 381, difficulty: NORMAL_DIFFICULTY, talents: {} });
  });

  it('upgrades a version 2 save, keeping XP and difficulty', () => {
    const v2 = { version: 2, totalXp: 381, difficulty: sample.difficulty };
    expect(loadSave(memoryStore({ [SAVE_KEY]: JSON.stringify(v2) }))).toEqual({ ...v2, version: SAVE_VERSION, talents: {} });
  });

  it('keeps the XP when only the difficulty is broken', () => {
    const raw = JSON.stringify({ version: 2, totalXp: 50, difficulty: { monsterAmount: 'hard' } });
    expect(loadSave(memoryStore({ [SAVE_KEY]: raw }))).toEqual({ version: SAVE_VERSION, totalXp: 50, difficulty: NORMAL_DIFFICULTY, talents: {} });
  });

  it('clears talents that the level can not pay for, keeping the XP', () => {
    const raw = JSON.stringify({ ...sample, totalXp: 0 });
    expect(loadSave(memoryStore({ [SAVE_KEY]: raw })).talents).toEqual({});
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

  it('reset clears XP and talents but keeps the difficulty settings', () => {
    expect(resetProgress(sample)).toEqual({ ...defaultSave(), difficulty: sample.difficulty });
    expect(resetProgress(sample).talents).toEqual({});
  });
});

describe('test-mode talents', () => {
  it('are stored apart from the real save', () => {
    const store = memoryStore();
    writeSave(store, sample);
    writeTestTalents(store, { flameGuard: 3, hotterFlames: 2 });
    expect(loadSave(store).talents).toEqual(sample.talents);
    expect(loadTestTalents(store)).toEqual({ flameGuard: 3, hotterFlames: 2 });
  });

  it('start with the whole tree maxed, also after broken data', () => {
    expect(loadTestTalents(memoryStore())).toEqual(maxAllTalents());
    expect(loadTestTalents(memoryStore({ [TEST_TALENTS_KEY]: '{oops' }))).toEqual(maxAllTalents());
  });

  it('keep an emptied build empty', () => {
    const store = memoryStore();
    writeTestTalents(store, {});
    expect(loadTestTalents(store)).toEqual({});
  });

  it('may use every point of a level-30 character', () => {
    const store = memoryStore();
    writeTestTalents(store, maxAllTalents());
    expect(loadTestTalents(store)).toEqual(maxAllTalents());
  });
});
