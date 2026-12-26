import { describe, expect, it } from 'vitest';
import { NORMAL_DIFFICULTY } from './difficulty';
import { DEFAULT_BINDINGS, rebind } from './keybinds';
import { defaultSave, loadSave, loadTestMap, loadTestTalents, maxAllTalents, resetProgress, SAVE_KEY, TEST_MAP_KEY, TEST_TALENTS_KEY, writeTestMap, writeTestTalents, SAVE_VERSION, writeSave, type KeyValueStore, type SaveData } from './save';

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

// 1234 XP is level 6, so 15 talent points (10 to start with + 5).
const sample: SaveData = {
  version: SAVE_VERSION,
  totalXp: 1234,
  difficulty: { monsterAmount: 3, spawnFrequency: 1, monsterHp: 4 },
  talents: { quickFuse: 3, toughened: 3, flameGuard: 3, blastWave: 1, hotterFlames: 2 }, // 12 points
  unlockedMap: 1,
  selectedMap: 1,
  keys: rebind(DEFAULT_BINDINGS, 'dash', 'SHIFT'),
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
    expect(loadSave(store)).toEqual({ ...defaultSave(), totalXp: 381 });
  });

  it('upgrades a version 2 save, keeping XP and difficulty', () => {
    const v2 = { version: 2, totalXp: 381, difficulty: sample.difficulty };
    expect(loadSave(memoryStore({ [SAVE_KEY]: JSON.stringify(v2) }))).toEqual({ ...defaultSave(), totalXp: 381, difficulty: sample.difficulty });
  });

  it('upgrades a version 3 save on map 1, refunding its talents (v6 tree rework)', () => {
    const v3 = { version: 3, totalXp: 1234, difficulty: sample.difficulty, talents: { toughened: 3 } };
    expect(loadSave(memoryStore({ [SAVE_KEY]: JSON.stringify(v3) }))).toEqual({ ...v3, version: SAVE_VERSION, talents: {}, unlockedMap: 0, selectedMap: 0, keys: DEFAULT_BINDINGS });
  });

  it('upgrades a version 4 save, keeping its maps, with the default keys', () => {
    const { keys: _, ...v4 } = { ...sample, version: 4 };
    expect(loadSave(memoryStore({ [SAVE_KEY]: JSON.stringify(v4) }))).toEqual({ ...v4, version: SAVE_VERSION, talents: {}, keys: DEFAULT_BINDINGS });
  });

  it('upgrades a version 5 save: talents refunded, Fireblast\'s key goes to Pyroblast, Meteor gets R', () => {
    const { pyroblast, meteor: _, shieldPotion: __, fireTotem: ___, ...rest } = sample.keys;
    const v5 = { ...sample, version: 5, talents: { toughened: 3, fireblast: 1 }, keys: { ...rest, fireblast: pyroblast } };
    expect(loadSave(memoryStore({ [SAVE_KEY]: JSON.stringify(v5) }))).toEqual({ ...sample, talents: {} });
  });

  it('upgrades a version 6 save: Meteor gets R, or the first free letter if R is taken', () => {
    const { meteor: _, shieldPotion: __, fireTotem: ___, ...v6keys } = sample.keys;
    const v6 = { ...sample, version: 6, keys: v6keys };
    expect(loadSave(memoryStore({ [SAVE_KEY]: JSON.stringify(v6) }))).toEqual(sample);
    const taken = { ...v6, keys: { ...v6keys, greatFireball: 'R' } };
    expect(loadSave(memoryStore({ [SAVE_KEY]: JSON.stringify(taken) })).keys).toEqual({ ...v6keys, greatFireball: 'R', meteor: 'B', shieldPotion: 'C', fireTotem: 'V' });
  });

  it('upgrades a version 7 save: Fire Trail, Ember Field and Living Bomb become Scorched Earth', () => {
    const rich = { quickFuse: 3, toughened: 3, flameGuard: 3, biggerBang: 3, blastWave: 1, hotterFlames: 3 }; // 16 points
    const v7 = { ...sample, version: 7, totalXp: 100000, talents: { ...rich, fireTrail: 1, emberField: 1 } };
    expect(loadSave(memoryStore({ [SAVE_KEY]: JSON.stringify(v7) })).talents).toEqual({ ...rich, scorchedEarth: 1 });
  });

  it('refunds only the Scorched Earth point when its row is not open, keeping the rest of a version 7 build', () => {
    // 11 points: one short of row 5, where Scorched Earth is.
    const talents = { ...sample.talents, hotterFlames: 1 };
    const v7 = { ...sample, version: 7, talents: { ...talents, fireTrail: 1 } };
    expect(loadSave(memoryStore({ [SAVE_KEY]: JSON.stringify(v7) }))).toEqual({ ...sample, talents });
  });

  it('upgrades a version 8 save: Cauterize and Steady Hands points come back, the rest is kept', () => {
    const v8 = { ...sample, version: 8, talents: { ...sample.talents, cauterize: 1 } };
    expect(loadSave(memoryStore({ [SAVE_KEY]: JSON.stringify(v8) }))).toEqual(sample);
    const late = { ...maxAllTalents(), twinOrbs: 0, combustion: 0, meteorShower: 0, ricochet: 0, cauterize: 1, steadyHands: 1 };
    const talents = loadSave(memoryStore({ [SAVE_KEY]: JSON.stringify({ ...sample, version: 8, totalXp: 1e6, talents: late }) })).talents;
    expect(talents).toMatchObject({ pyroblast: 1, fireWard: 1, thickSkin: 3 });
    expect(talents).not.toHaveProperty('cauterize');
    expect(talents).not.toHaveProperty('steadyHands');
  });

  it('upgrades a version 9 save: a point in Long Dash becomes Hot Feet, the rest is kept', () => {
    // 15 points above row 6, where Hot Feet is now.
    const talents = { quickFuse: 3, toughened: 3, flameGuard: 3, biggerBang: 3, blastWave: 1, quickWave: 1, rapidFire: 1 };
    const v9 = { ...sample, version: 9, totalXp: 1e6, talents: { ...talents, longDash: 1 } };
    expect(loadSave(memoryStore({ [SAVE_KEY]: JSON.stringify(v9) })).talents).toEqual({ ...talents, hotFeet: 1 });
    expect(loadTestTalents(memoryStore({ [TEST_TALENTS_KEY]: JSON.stringify(v9.talents) }))).toEqual({ ...talents, hotFeet: 1 });
  });

  it('upgrades a version 10 save: Shield Potion gets C, or the first free letter, and no other key changes', () => {
    const { shieldPotion: _, fireTotem: __, ...v10keys } = sample.keys;
    const v10 = { ...sample, version: 10, keys: v10keys };
    expect(loadSave(memoryStore({ [SAVE_KEY]: JSON.stringify(v10) }))).toEqual(sample);
    const taken = { ...v10, keys: { ...v10keys, dash: 'C' } };
    expect(loadSave(memoryStore({ [SAVE_KEY]: JSON.stringify(taken) })).keys).toEqual({ ...v10keys, dash: 'C', shieldPotion: 'B', fireTotem: 'V' });
  });

  it('upgrades a version 11 save: Fire Totem gets V, or the first free letter, and nothing else changes', () => {
    const { fireTotem: _, ...v11keys } = sample.keys;
    const v11 = { ...sample, version: 11, keys: v11keys };
    expect(loadSave(memoryStore({ [SAVE_KEY]: JSON.stringify(v11) }))).toEqual(sample);
    const taken = { ...v11, keys: { ...v11keys, dash: 'V' } };
    expect(loadSave(memoryStore({ [SAVE_KEY]: JSON.stringify(taken) })).keys).toEqual({ ...v11keys, dash: 'V', fireTotem: 'B' });
  });

  it('upgrades a version 12 save after the swaps: only talents whose row is no longer open are refunded', () => {
    const load = (talents: object) => loadSave(memoryStore({ [SAVE_KEY]: JSON.stringify({ ...sample, version: 12, totalXp: 1e6, talents }) })).talents;
    // Hot Feet moved down from row 3 to row 6 and Backdraft from row 5 to row 6.
    const early = { quickFuse: 3, toughened: 3, flameGuard: 1, biggerBang: 2, blastWave: 1, wideWave: 2 }; // 12 points
    expect(load({ ...early, hotFeet: 1, backdraft: 1 })).toEqual(early);
    // Meteor and Scorched Earth moved up, so they always stay; so does everything in a deep build.
    const { fireTotem: _, combustion: __, meteorShower: ___, ...deep } = maxAllTalents(); // 39 points, all level 30 gives
    expect(load(deep)).toEqual(deep);
  });

  it('upgrades a version 13 save: points in Burning Skin move to Thick Skin, the rest is kept', () => {
    const talents = { quickFuse: 3, toughened: 3, flameGuard: 3, blastWave: 1 };
    const v13 = { ...sample, version: 13, totalXp: 1e6, talents: { ...talents, burningSkin: 2 } };
    expect(loadSave(memoryStore({ [SAVE_KEY]: JSON.stringify(v13) })).talents).toEqual({ ...talents, thickSkin: 2 });
    expect(loadTestTalents(memoryStore({ [TEST_TALENTS_KEY]: JSON.stringify(v13.talents) }))).toEqual({ ...talents, thickSkin: 2 });
  });

  it('refunds only what a removed talent held open in a version 8 build', () => {
    // 8 points + Cauterize opened row 4 (needs 9); without it only Rapid Fire comes back.
    const above = { quickFuse: 3, toughened: 3, biggerBang: 2 };
    const v8 = { ...sample, version: 8, talents: { ...above, cauterize: 1, rapidFire: 2 } };
    expect(loadSave(memoryStore({ [SAVE_KEY]: JSON.stringify(v8) })).talents).toEqual(above);
  });

  it('resets only the keys when they are broken', () => {
    const raw = JSON.stringify({ ...sample, keys: { ...sample.keys, dash: 'ESC' } });
    expect(loadSave(memoryStore({ [SAVE_KEY]: raw }))).toEqual({ ...sample, keys: DEFAULT_BINDINGS });
  });

  it('keeps the key bindings on Reset Progress (they are a setting)', () => {
    expect(resetProgress(sample).keys).toEqual(sample.keys);
  });

  it('never selects a map that is not unlocked', () => {
    const raw = JSON.stringify({ ...sample, unlockedMap: 0, selectedMap: 2 });
    expect(loadSave(memoryStore({ [SAVE_KEY]: raw })).selectedMap).toBe(0);
  });

  it('ignores a broken map number', () => {
    const raw = JSON.stringify({ ...sample, unlockedMap: 'all', selectedMap: -1 });
    const loaded = loadSave(memoryStore({ [SAVE_KEY]: raw }));
    expect([loaded.unlockedMap, loaded.selectedMap]).toEqual([0, 0]);
  });

  it('keeps the XP when only the difficulty is broken', () => {
    const raw = JSON.stringify({ version: 2, totalXp: 50, difficulty: { monsterAmount: 'hard' } });
    expect(loadSave(memoryStore({ [SAVE_KEY]: raw }))).toEqual({ ...defaultSave(), totalXp: 50 });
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

  it('reset clears XP, talents and maps but keeps the settings (difficulty, keys)', () => {
    expect(resetProgress(sample)).toEqual({ ...defaultSave(), difficulty: sample.difficulty, keys: sample.keys });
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

  it('may use every point of the tree, more than a level-30 character has', () => {
    const store = memoryStore();
    writeTestTalents(store, maxAllTalents());
    expect(loadTestTalents(store)).toEqual(maxAllTalents());
  });
});

describe('test-mode map', () => {
  it('is stored apart from the real save and can be any map', () => {
    const store = memoryStore();
    writeSave(store, { ...sample, unlockedMap: 0, selectedMap: 0 });
    writeTestMap(store, 2);
    expect(loadTestMap(store)).toBe(2);
    expect(loadSave(store).selectedMap).toBe(0);
  });

  it('falls back to map 1 on missing or broken data', () => {
    expect(loadTestMap(memoryStore())).toBe(0);
    expect(loadTestMap(memoryStore({ [TEST_MAP_KEY]: '7' }))).toBe(0);
  });
});
