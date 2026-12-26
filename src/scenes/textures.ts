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
  VoidOrb: textureKeys.voidOrb,
  Pylon: textureKeys.pylon,
  Totem: textureKeys.totem,
  Explosion: textureKeys.explosion,
  CastFlash: textureKeys.castFlash,
  FireImpact: textureKeys.fireImpact,
  GreatExplosion: textureKeys.greatExplosion,
  Fizzle: textureKeys.fizzle,
  BlastWave: textureKeys.blastWave,
  BurningGround: textureKeys.burningGround,
} as const;

export const bossTexture = textureKeys.boss;
export const groundTexture = textureKeys.ground;
export const monsterTexture = textureKeys.monster;
export const ChestTex = { Chest: textureKeys.chest, Arrow: 'chest-arrow' } as const;

/** UI shapes that aren't art: the gold arrow at the screen edge that points to chests. */
export function createUiTextures(scene: Phaser.Scene): void {
  const g = scene.make.graphics({}, false);
  // An arrow with a shaft, pointing right, so its direction reads at any angle
  // (a plain triangle looked like it pointed elsewhere at diagonals).
  const V = Phaser.Math.Vector2;
  const arrow = [new V(2, 11), new V(13, 11), new V(13, 4), new V(26, 14), new V(13, 24), new V(13, 17), new V(2, 17)];
  g.fillStyle(0xffc23d).fillPoints(arrow, true);
  g.lineStyle(2, 0x5a3a10).strokePoints(arrow, true);
  g.generateTexture(ChestTex.Arrow, 28, 28);
  g.destroy();
}
