import { describe, expect, it } from 'vitest';
import { validateArt, type PixelArt } from './pixel';
import * as S from './sprites';
import { BOSS_EXTRAS, BOSS_MODELS, MAPS } from '../config/maps';

const named: Record<string, PixelArt> = {
  MAGE: S.MAGE, GHOUL: S.GHOUL, IMP: S.IMP, BRUTE: S.BRUTE, SPITTER: S.SPITTER, BLOATER: S.BLOATER, BOMBLING: S.BOMBLING,
  FIREBALL: S.FIREBALL, GREAT_FIREBALL: S.GREAT_FIREBALL, BOSS_SHOT: S.BOSS_SHOT, SPITTER_SHOT: S.SPITTER_SHOT,
  EXPLOSION: S.EXPLOSION, CHEST: S.CHEST, CAST_FLASH: S.CAST_FLASH, FIRE_RING: S.FIRE_RING, FIRE_IMPACT: S.FIRE_IMPACT, GREAT_EXPLOSION: S.GREAT_EXPLOSION, FIZZLE: S.FIZZLE, LOGO: S.LOGO, EMBER: S.EMBER,
  TIDE_ORB: S.TIDE_ORB, VOID_ORB: S.VOID_ORB, PYLON: S.PYLON, TOTEM: S.TOTEM, GROUND_FLAME: S.GROUND_FLAME,
  ...Object.fromEntries(S.ICON_NAMES.map((n) => [`icon ${n}`, S.ICONS[n]])),
  // Every boss on every map: its model, palette and extras together.
  ...Object.fromEntries(MAPS.flatMap((m) => m.bosses.map((b) => [`boss ${b.name}`, S.bossArt(b.look)]))),
  // Every extra on every model, so a new combination can't break.
  ...Object.fromEntries(
    BOSS_MODELS.flatMap((model) => BOSS_EXTRAS.map((extra) => [`boss ${model} + ${extra}`, S.bossArt({ model, main: 0x8a3b2e, extras: [extra] })])),
  ),
  ...Object.fromEntries(Object.entries(S.DECORATIONS).map(([k, v]) => [`decoration ${k}`, v])),
};

describe('interim pixel art', () => {
  for (const [name, art] of Object.entries(named)) {
    it(`${name} is well-formed`, () => {
      expect(validateArt(art)).toEqual([]);
    });
  }

  it('ground tiles are 16×16 and only use ground colours', () => {
    const palette = S.groundPalette({ base: 1, alt: 2, speck: 3, accent: 4 });
    for (let seed = 0; seed < 20; seed++) expect(validateArt({ palette, frames: [S.groundTile(seed)] })).toEqual([]);
  });

  it('sprite sizes match the game sizes at 2× (SPEC.md §11)', () => {
    const size = (a: PixelArt) => [a.frames[0]![0]!.length, a.frames[0]!.length];
    expect(size(S.MAGE)).toEqual([16, 16]);
    expect(size(S.FIREBALL)).toEqual([12, 12]);
    expect(size(S.GREAT_FIREBALL)).toEqual([24, 24]);
    expect(size(S.CHEST)).toEqual([16, 16]);
    for (const n of S.ICON_NAMES) expect(size(S.ICONS[n])).toEqual([16, 16]);
  });

  it('every decoration a map uses exists', () => {
    expect(S.MAP_DECORATIONS).toHaveLength(MAPS.length);
    expect(S.GROUND_ACCENTS).toHaveLength(MAPS.length);
    for (const list of S.MAP_DECORATIONS) for (const d of list) expect(S.DECORATIONS[d]).toBeDefined();
  });
});
