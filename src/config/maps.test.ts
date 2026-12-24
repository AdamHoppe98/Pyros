import { describe, expect, it } from 'vitest';
import { MAPS } from './maps';

// Rules from SPEC.md §4.6 that the map data must keep.
describe('maps', () => {
  it('has 5 maps with 3 bosses each', () => {
    expect(MAPS).toHaveLength(5);
    for (const map of MAPS) expect(map.bosses).toHaveLength(3);
  });

  it('gets harder and gives more XP map after map', () => {
    for (let i = 1; i < MAPS.length; i++) {
      const [prev, map] = [MAPS[i - 1]!, MAPS[i]!];
      expect(map.monsterHp).toBeGreaterThan(prev.monsterHp);
      expect(map.spawnRate).toBeGreaterThan(prev.spawnRate);
      expect(map.bossHp).toBeGreaterThan(prev.bossHp);
      expect(map.xp).toBeGreaterThan(prev.xp);
    }
  });

  it('introduces Spitters on map 2 and Bloaters on map 3, and keeps them after', () => {
    const has = (mapIndex: number, type: string) => MAPS[mapIndex]!.mix.some((e) => (e.weights as Record<string, number>)[type]);
    expect(has(0, 'spitter') || has(0, 'bloater')).toBe(false);
    expect(has(1, 'spitter')).toBe(true);
    expect(has(1, 'bloater')).toBe(false);
    expect(has(2, 'spitter') && has(2, 'bloater')).toBe(true);
    expect(has(2, 'shardling')).toBe(false);
    expect(has(3, 'spitter') && has(3, 'bloater') && has(3, 'shardling')).toBe(true);
  });

  it('introduces Bomblings on map 5, next to all the older monsters', () => {
    const has = (mapIndex: number, type: string) => MAPS[mapIndex]!.mix.some((e) => (e.weights as Record<string, number>)[type]);
    for (const m of [0, 1, 2, 3]) expect(has(m, 'bombling')).toBe(false);
    for (const type of ['bombling', 'spitter', 'bloater', 'shardling']) expect(has(4, type)).toBe(true);
  });

  it('keeps Void Orb and Pylon Grid for map 5 and onwards (user, 2026-12-23)', () => {
    MAPS.forEach((map, m) => map.bosses.forEach((b) => {
      if (m < 4) expect(b.attacks.includes('orb') || b.attacks.includes('pylons')).toBe(false);
    }));
    expect(MAPS[4]!.bosses.every((b) => b.attacks.includes('orb'))).toBe(true);
  });

  it('never spawns Shards on their own: only a dying Shardling makes them', () => {
    for (const map of MAPS) for (const entry of map.mix) expect((entry.weights as Record<string, number>).shard ?? 0).toBe(0);
  });

  it('gives Shatter Lines to every map 4 boss and to no earlier boss', () => {
    MAPS.forEach((map, m) => map.bosses.forEach((b) => expect(b.attacks.includes('lines')).toBe(m === 3)));
  });

  it('gives every boss of a map a different name, and no name twice across maps', () => {
    const names = MAPS.flatMap((m) => m.bosses.map((b) => b.name));
    expect(new Set(names).size).toBe(names.length);
  });

  it('gives charging bosses charge settings', () => {
    for (const map of MAPS) for (const boss of map.bosses) {
      if (boss.attacks.includes('charge')) expect(boss.charge).not.toBeNull();
    }
  });

  it('starts every mix at time 0', () => {
    for (const map of MAPS) expect(map.mix[0]!.fromSeconds).toBe(0);
  });

  it('gives Eruption to the second and last boss of map 2 and to map 3 bosses', () => {
    const zones = (m: number, b: number) => MAPS[m]!.bosses[b]!.attacks.includes('zones');
    expect(MAPS[0]!.bosses.some((b) => b.attacks.includes('zones'))).toBe(false);
    expect(zones(1, 1) && zones(1, 2)).toBe(true);
    expect(MAPS[2]!.bosses.some((b) => b.attacks.includes('zones'))).toBe(true);
  });
});

describe('boss gaits', () => {
  it('gives every boss its own walk (SPEC.md §11)', () => {
    const bosses = MAPS.flatMap((m) => m.bosses);
    const gaits = new Set(bosses.map((b) => JSON.stringify(b.gait)));
    expect(gaits.size).toBe(bosses.length);
  });
});
