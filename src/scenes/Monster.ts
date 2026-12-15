import Phaser from 'phaser';
import type { MonsterType } from '../logic/monsters';

/** A pooled monster. Reset with `spawn` instead of creating a new one. */
export class Monster extends Phaser.Physics.Arcade.Sprite {
  type: MonsterType = 'ghoul';
  hp = 0;
  speed = 0;
  contactDamage = 0;
  xp = 0;
  /** Spitters: when the next shot goes out (scene time, ms). */
  nextShotAt = 0;

  spawn(type: MonsterType, x: number, y: number, stats: { hp: number; speed: number; contactDamage: number; radius: number; xp: number }): void {
    this.enableBody(true, x, y, true, true);
    this.type = type;
    this.hp = stats.hp;
    this.speed = stats.speed;
    this.contactDamage = stats.contactDamage;
    this.xp = stats.xp;
    this.setCircle(stats.radius);
    this.clearTint().setTintMode(Phaser.TintModes.MULTIPLY);
  }

  kill(): void {
    this.disableBody(true, true);
  }
}
