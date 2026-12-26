import type { PixelArt } from '../art/pixel';
import * as S from '../art/sprites';
import { MAPS } from './maps';
import type { MonsterType } from '../logic/monsters';

// The art list (SPEC.md §11): every sprite in the game and its interim pixel art.
// Real art replaces an entry by dropping `<key>.png` into assets/sprites/ (any
// subfolder): same number of frames as the interim art, side by side. See
// docs/ART_PROMPTS.md. A file that doesn't fit falls back to the interim art.

export interface AnimDef {
  /** Played as `<texture key>-<name>`. */
  name: string;
  frames: number[];
  frameRate: number;
  /** -1 loops forever. */
  repeat: number;
}

export interface ArtEntry {
  key: string;
  /** Interim art, drawn in code. `pixelSize` is how many screen pixels one art pixel covers. */
  pixel: { art: PixelArt; pixelSize: number };
  /**
   * Files for this entry keep their own size (× pixelSize) instead of being fitted to the
   * interim art's size: ground tiles and decorations.
   */
  freeSize?: boolean;
  /** On-screen size (square) that a file's frames are fitted to, when it differs from the interim art's. */
  fileSize?: number;
  anims?: AnimDef[];
}

const loop = (name: string, frames: number[], frameRate: number): AnimDef => ({ name, frames, frameRate, repeat: -1 });
const once = (name: string, frames: number[], frameRate: number): AnimDef => ({ name, frames, frameRate, repeat: 0 });

export const textureKeys = {
  player: 'player',
  monster: (type: MonsterType) => `monster-${type}`,
  boss: (mapIndex: number, index: number) => `boss-${mapIndex}-${index}`,
  ground: (mapIndex: number) => `ground-${mapIndex}`,
  decoration: (name: string) => `deco-${name}`,
  fireball: 'fireball',
  greatFireball: 'great-fireball',
  bossShot: 'boss-shot',
  spitterShot: 'spitter-shot',
  tideOrb: 'tide-orb',
  voidOrb: 'void-orb',
  pylon: 'pylon',
  totem: 'fire-totem',
  explosion: 'explosion',
  castFlash: 'cast-flash',
  fireImpact: 'fire-impact',
  greatExplosion: 'great-explosion',
  fizzle: 'fizzle',
  blastWave: 'blast-wave',
  burningGround: 'burning-ground',
  chest: 'chest',
  logo: 'logo',
  ember: 'ember',
  icon: (name: S.IconName) => `icon-${name}`,
};


/** One ground texture per map: 8×8 tiles of 16 art pixels, picked from seeded variants. */
function groundArt(mapIndex: number): PixelArt {
  const variants = Array.from({ length: 6 }, (_, i) => S.groundTile(mapIndex * 100 + i));
  let seed = mapIndex + 7;
  const pick = () => variants[(seed = (seed * 16807) % 2147483647) % variants.length]!;
  const rows: string[] = [];
  for (let ty = 0; ty < 8; ty++) {
    const tiles = Array.from({ length: 8 }, pick);
    for (let y = 0; y < 16; y++) rows.push(tiles.map((t) => t[y]).join(''));
  }
  const g = MAPS[mapIndex]!.ground;
  return {
    palette: S.groundPalette({ base: g.base, alt: g.alt, speck: g.speck, accent: S.GROUND_ACCENTS[mapIndex]! }),
    frames: [rows],
  };
}

export const ART: readonly ArtEntry[] = [
  {
    key: textureKeys.player,
    // Shown 48 px tall (bigger than his 32 px hitbox) so the hero reads well in a crowd (user, 2026-12-15).
    // Files from `npm run sprite -- player --size 32 --frame 56` have room for throws and the
    // dash: 56 px frames fitted to 84 keep the mage himself 48 tall (32 × 1.5).
    pixel: { art: S.MAGE, pixelSize: 3 },
    fileSize: 84,
    anims: [
      loop('idle', [0, 1], 4),
      loop('walk', [2, 3, 4, 5], 8),
      once('cast', [6, 7, 8], 14),
      once('castQuick', [7, 8], 12),
      // Pyroblast's cast: hold the wind-up until the throw (castQuick).
      once('castHold', [6], 4),
      once('dash', [9, 10], 14),
      // Starts with Meteor's raised hands. The burst (13) shows at 0.25 s, when the ring comes out (blastWaveReleaseSeconds).
      // Fire Totem: a hand up, then planted on the ground.
      once('totem', [14, 11, 11], 12),
      once('blast', [14, 15, 11, 12, 13], 16),
      // 0.5 s: as long as the global cooldown, and his flames are biggest just before the meteor lands (0.6 s).
      once('meteor', [14, 15, 16, 17, 18, 19], 12),
    ],
  },
  { key: textureKeys.monster('ghoul'), pixel: { art: S.GHOUL, pixelSize: 2 }, anims: [loop('walk', [0, 1], 5)] },
  { key: textureKeys.monster('imp'), pixel: { art: S.IMP, pixelSize: 2 }, anims: [loop('walk', [0, 1], 10)] },
  { key: textureKeys.monster('brute'), pixel: { art: S.BRUTE, pixelSize: 2 }, anims: [loop('walk', [0, 1], 3)] },
  { key: textureKeys.monster('spitter'), pixel: { art: S.SPITTER, pixelSize: 2 }, anims: [loop('walk', [0, 1], 3)] },
  { key: textureKeys.monster('bloater'), pixel: { art: S.BLOATER, pixelSize: 2 }, anims: [loop('walk', [0, 1], 2)] },
  { key: textureKeys.monster('shardling'), pixel: { art: S.SHARDLING, pixelSize: 2 }, anims: [loop('walk', [0, 1], 3)] },
  { key: textureKeys.monster('shard'), pixel: { art: S.SHARD, pixelSize: 2 }, anims: [loop('walk', [0, 1], 8)] },
  // Frame 3 is the flash while its fuse burns.
  { key: textureKeys.monster('bombling'), pixel: { art: S.BOMBLING, pixelSize: 2 }, anims: [loop('walk', [0, 1], 10), loop('fuse', [2, 0], 12)] },
  ...MAPS.flatMap((map, m) =>
    map.bosses.map((boss, i) => ({
      key: textureKeys.boss(m, i),
      // Bigger bosses get bigger pixels so the art roughly fills their hitbox.
      pixel: { art: S.bossArt(boss.look), pixelSize: boss.radius >= 40 ? 3 : 2 },
      anims: [loop('idle', [0, 1], 2)],
    })),
  ),
  ...MAPS.map((_, m) => ({ key: textureKeys.ground(m), pixel: { art: groundArt(m), pixelSize: 2 }, freeSize: true })),
  ...Object.entries(S.DECORATIONS).map(([name, art]) => ({ key: textureKeys.decoration(name), pixel: { art, pixelSize: 2 }, freeSize: true })),
  // Fireballs fly right in the art and are turned to their direction in code.
  { key: textureKeys.fireball, pixel: { art: S.FIREBALL, pixelSize: 2 }, anims: [loop('fx', [0, 1, 2, 3], 14)] },
  { key: textureKeys.greatFireball, pixel: { art: S.GREAT_FIREBALL, pixelSize: 2 }, anims: [loop('fx', [0, 1, 2, 3], 12)] },
  { key: textureKeys.castFlash, pixel: { art: S.CAST_FLASH, pixelSize: 2 }, anims: [once('fx', [0, 1, 2], 24)] },
  { key: textureKeys.fireImpact, pixel: { art: S.FIRE_IMPACT, pixelSize: 2 }, anims: [once('fx', [0, 1, 2, 3, 4], 24)] },
  { key: textureKeys.greatExplosion, pixel: { art: S.GREAT_EXPLOSION, pixelSize: 3 }, anims: [once('fx', [0, 1, 2, 3, 4, 5], 16)] },
  { key: textureKeys.fizzle, pixel: { art: S.FIZZLE, pixelSize: 2 }, anims: [once('fx', [0, 1, 2, 3], 14)] },
  // Full size = the Blast Wave's reach (180 px radius); the game scales it up from the mage.
  { key: textureKeys.blastWave, pixel: { art: S.FIRE_RING, pixelSize: 3 }, fileSize: 360, anims: [loop('fx', [0, 1, 2, 3], 14)] },
  // One small flame; the game scatters copies over burning ground.
  { key: textureKeys.burningGround, pixel: { art: S.GROUND_FLAME, pixelSize: 2 }, anims: [loop('fx', [0, 1, 2, 3], 8)] },
  { key: textureKeys.bossShot, pixel: { art: S.BOSS_SHOT, pixelSize: 2 }, anims: [loop('fx', [0, 1], 8)] },
  { key: textureKeys.spitterShot, pixel: { art: S.SPITTER_SHOT, pixelSize: 2 }, anims: [loop('fx', [0, 1], 8)] },
  { key: textureKeys.tideOrb, pixel: { art: S.TIDE_ORB, pixelSize: 2 }, anims: [loop('fx', [0, 1], 8)] },
  { key: textureKeys.voidOrb, pixel: { art: S.VOID_ORB, pixelSize: 2 }, anims: [loop('fx', [0, 1], 12)] },
  { key: textureKeys.pylon, pixel: { art: S.PYLON, pixelSize: 3 }, anims: [loop('fx', [0, 1], 4)] },
  { key: textureKeys.totem, pixel: { art: S.TOTEM, pixelSize: 3 }, anims: [loop('fx', [0, 1], 8)] },
  { key: textureKeys.explosion, pixel: { art: S.EXPLOSION, pixelSize: 2 }, anims: [{ name: 'fx', frames: [0, 1, 2, 3], frameRate: 16, repeat: 0 }] },
  // Shown at 48 px (3×) so chests stand out (user, 2026-12-16).
  { key: textureKeys.chest, pixel: { art: S.CHEST, pixelSize: 3 }, anims: [loop('fx', [0, 0, 0, 1], 4)] },
  { key: textureKeys.logo, pixel: { art: S.LOGO, pixelSize: 8 } },
  { key: textureKeys.ember, pixel: { art: S.EMBER, pixelSize: 2 } },
  // Ability and talent icons: 16×16 shown at 48 px in the HUD boxes and on the talent cards.
  ...S.ICON_NAMES.map((name) => ({ key: textureKeys.icon(name), pixel: { art: S.ICONS[name], pixelSize: 3 } })),
];

export const animKey = (textureKey: string, name: string) => `${textureKey}-${name}`;
