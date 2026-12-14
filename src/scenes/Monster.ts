import Phaser from 'phaser';

/** A pooled monster. Reset with `spawn` instead of creating a new one. */
export class Monster extends Phaser.Physics.Arcade.Sprite {
  hp = 0;
  speed = 0;
  contactDamage = 0;
  xp = 0;

  spawn(x: number, y: number, stats: { hp: number; speed: number; contactDamage: number; radius: number; xp: number }): void {
    this.enableBody(true, x, y, true, true);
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
