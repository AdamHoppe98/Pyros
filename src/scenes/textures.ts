import Phaser from 'phaser';
import { TUNING } from '../config/tuning';

// Placeholder art (SPEC.md §11): plain shapes until milestone M6.
export const Tex = {
  Player: 'player',
  Ghoul: 'ghoul',
  Fireball: 'fireball',
  GreatFireball: 'great-fireball',
  BossShot: 'boss-shot',
  Ground: 'ground',
} as const;

export const bossTexture = (index: number) => `boss-${index}`;

export function createPlaceholderTextures(scene: Phaser.Scene): void {
  const g = scene.make.graphics({}, false);

  const circle = (key: string, radius: number, fill: number, outline: number) => {
    g.clear();
    g.fillStyle(fill).fillCircle(radius, radius, radius);
    g.lineStyle(2, outline).strokeCircle(radius, radius, radius - 1);
    g.generateTexture(key, radius * 2, radius * 2);
  };

  circle(Tex.Player, TUNING.player.radius, 0xff7a1a, 0xffd08a);
  circle(Tex.Ghoul, TUNING.monsters.ghoul.radius, 0x5f7a4a, 0x2b3a22);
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
