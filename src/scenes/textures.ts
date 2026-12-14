import Phaser from 'phaser';
import { TUNING } from '../config/tuning';
import type { MonsterType } from '../logic/monsters';

// Placeholder art (SPEC.md §11): plain shapes until milestone M6.
export const Tex = {
  Player: 'player',
  Fireball: 'fireball',
  GreatFireball: 'great-fireball',
  BossShot: 'boss-shot',
  Ground: 'ground',
} as const;

export const bossTexture = (index: number) => `boss-${index}`;
export const monsterTexture = (type: MonsterType) => `monster-${type}`;
export const ChestTex = { Chest: 'chest', Arrow: 'chest-arrow' } as const;

export function createPlaceholderTextures(scene: Phaser.Scene): void {
  const g = scene.make.graphics({}, false);

  const circle = (key: string, radius: number, fill: number, outline: number) => {
    g.clear();
    g.fillStyle(fill).fillCircle(radius, radius, radius);
    g.lineStyle(2, outline).strokeCircle(radius, radius, radius - 1);
    g.generateTexture(key, radius * 2, radius * 2);
  };

  circle(Tex.Player, TUNING.player.radius, 0xff7a1a, 0xffd08a);
  for (const type of ['ghoul', 'imp', 'brute'] as const) {
    const m = TUNING.monsters[type];
    circle(monsterTexture(type), m.radius, m.color, 0x1a1310);
  }

  // Chest: a gold box with a dark lid line.
  const c = TUNING.chests.radius * 2;
  g.clear();
  g.fillStyle(0x8a5a1a).fillRect(0, 4, c, c - 4);
  g.fillStyle(0xffc23d).fillRect(2, 6, c - 4, c - 8);
  g.fillStyle(0x5a3a10).fillRect(0, c / 2 - 1, c, 3);
  g.fillStyle(0xfff0b0).fillRect(c / 2 - 3, c / 2 - 3, 6, 7);
  g.generateTexture(ChestTex.Chest, c, c);

  // Arrow at the screen edge, pointing right (rotated when drawn).
  g.clear();
  g.fillStyle(0xffc23d).fillTriangle(0, 0, 24, 12, 0, 24);
  g.lineStyle(2, 0x5a3a10).strokeTriangle(0, 0, 24, 12, 0, 24);
  g.generateTexture(ChestTex.Arrow, 24, 24);
  circle(Tex.Fireball, TUNING.fireball.radius, 0xffc23d, 0xff5a00);
  // Great Fireball: hot core with a soft outer glow.
  const r = TUNING.greatFireball.radius;
  g.clear();
  g.fillStyle(0xff5a00, 0.35).fillCircle(r, r, r);
  g.fillStyle(0xff7a1a).fillCircle(r, r, r * 0.75);
  g.fillStyle(0xffe08a).fillCircle(r, r, r * 0.4);
  g.generateTexture(Tex.GreatFireball, r * 2, r * 2);

  circle(Tex.BossShot, TUNING.bossAttacks.projectile.radius, 0xd04dff, 0x4a0f66);
  TUNING.bosses.forEach((boss, i) => circle(bossTexture(i), boss.radius, boss.color, 0xff2a2a));

  // Ground tile with a few specks so movement is visible against it.
  const size = 64;
  g.clear();
  g.fillStyle(0x2a201a).fillRect(0, 0, size, size);
  g.fillStyle(0x33271f).fillRect(0, 0, size / 2, size / 2).fillRect(size / 2, size / 2, size / 2, size / 2);
  g.fillStyle(0x1f1813).fillRect(10, 14, 3, 3).fillRect(44, 40, 3, 3).fillRect(26, 52, 2, 2);
  g.generateTexture(Tex.Ground, size, size);

  g.destroy();
}
