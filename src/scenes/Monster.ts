import Phaser from 'phaser';
import type { MonsterType } from '../logic/monsters';
import { centerCircle, playArt } from './body';

/** A pooled monster. Reset with `spawn` instead of creating a new one. */
export class Monster extends Phaser.Physics.Arcade.Sprite {
  type: MonsterType = 'ghoul';
  hp = 0;
  speed = 0;
  contactDamage = 0;
  xp = 0;
  /** Spitters: when the next shot goes out (scene time, ms). */
  nextShotAt = 0;
  /** Bomblings: when the lit fuse runs out (scene time, ms), or null while unlit. */
  fuseEndsAt: number | null = null;

  spawn(type: MonsterType, x: number, y: number, stats: { hp: number; speed: number; contactDamage: number; radius: number; xp: number }): void {
    this.enableBody(true, x, y, true, true);
    this.type = type;
    this.hp = stats.hp;
    this.speed = stats.speed;
    this.contactDamage = stats.contactDamage;
    this.xp = stats.xp;
    this.fuseEndsAt = null;
    centerCircle(this, stats.radius);
    this.clearTint().setTintMode(Phaser.TintModes.MULTIPLY);
    playArt(this, 'walk');
  }

  /** A Bombling whose fuse burns: nothing can kill it but its own explosion. */
  get isLit(): boolean {
    return this.fuseEndsAt !== null;
  }

  /** Art faces right; flip when walking left. */
  faceVelocity(): void {
    const vx = this.body?.velocity.x ?? 0;
    if (Math.abs(vx) > 1) this.setFlipX(vx < 0);
  }

  kill(): void {
    this.disableBody(true, true);
  }
}
