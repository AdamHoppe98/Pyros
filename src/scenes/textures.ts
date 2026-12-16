import Phaser from 'phaser';
import { textureKeys } from '../config/art';

// Texture keys used by the scenes. The art itself comes from src/config/art.ts.
export const Tex = {
  Player: textureKeys.player,
  Fireball: textureKeys.fireball,
  GreatFireball: textureKeys.greatFireball,
  BossShot: textureKeys.bossShot,
  SpitterShot: textureKeys.spitterShot,
  TideOrb: textureKeys.tideOrb,
  Explosion: textureKeys.explosion,
  CastFlash: textureKeys.castFlash,
  FireImpact: textureKeys.fireImpact,
  GreatExplosion: textureKeys.greatExplosion,
  Fizzle: textureKeys.fizzle,
  BlastWave: textureKeys.blastWave,
} as const;

export const bossTexture = textureKeys.boss;
export const groundTexture = textureKeys.ground;
export const monsterTexture = textureKeys.monster;
export const ChestTex = { Chest: textureKeys.chest, Arrow: 'chest-arrow' } as const;

/** UI shapes that aren't art: the gold arrow at the screen edge that points to chests. */
export function createUiTextures(scene: Phaser.Scene): void {
  const g = scene.make.graphics({}, false);
  g.fillStyle(0xffc23d).fillTriangle(0, 0, 24, 12, 0, 24);
  g.lineStyle(2, 0x5a3a10).strokeTriangle(0, 0, 24, 12, 0, 24);
  g.generateTexture(ChestTex.Arrow, 24, 24);
  g.destroy();
}
