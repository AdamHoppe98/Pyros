import Phaser from 'phaser';
import type { MonsterType } from '../logic/monsters';
import { TUNING } from '../config/tuning';
import { advanceStride, movePose, REST_POSE, withHit, withSwell, withTremble, type Pose } from '../logic/motion';
import type { Ignite } from '../logic/ignite';
import { centerCircle, playArt } from './body';
import { drawPosed, type Posed } from './motion';

/** A pooled monster. Reset with `spawn` instead of creating a new one. */
export class Monster extends Phaser.Physics.Arcade.Sprite implements Posed {
  type: MonsterType = 'ghoul';
  hp = 0;
  speed = 0;
  contactDamage = 0;
  xp = 0;
  /** Spitters: when the next shot goes out (scene time, ms). */
  nextShotAt = 0;
  /** Bomblings: when the lit fuse runs out (scene time, ms), or null while unlit. */
  fuseEndsAt: number | null = null;
  /** When it last took damage (scene time, ms), for the hit squash. */
  hitAt = -Infinity;
  /** Burns from Ignite, each on its own timer. */
  ignites: Ignite[] = [];
  pose: Pose = REST_POSE;
  private stride = 0;

  constructor(scene: Phaser.Scene, x: number, y: number, texture: string, frame?: string | number) {
    super(scene, x, y, texture, frame);
    drawPosed(this);
  }

  spawn(type: MonsterType, x: number, y: number, stats: { hp: number; speed: number; contactDamage: number; radius: number; xp: number }): void {
    this.enableBody(true, x, y, true, true);
    this.type = type;
    this.hp = stats.hp;
    this.speed = stats.speed;
    this.contactDamage = stats.contactDamage;
    this.xp = stats.xp;
    this.fuseEndsAt = null;
    this.hitAt = -Infinity;
    this.ignites = [];
    this.stride = Math.random() * 2; // out of step with its pack
    centerCircle(this, stats.radius);
    this.clearTint().setTintMode(Phaser.TintModes.MULTIPLY);
    playArt(this, 'walk');
  }

  preUpdate(time: number, delta: number): void {
    super.preUpdate(time, delta);
    const M = TUNING.motion;
    const style = M.styles[this.type];
    const v = this.body?.velocity;
    const speedFraction = v && this.speed > 0 ? Math.hypot(v.x, v.y) / this.speed : 0;
    const now = this.scene.time.now;
    this.stride = advanceStride(this.stride, delta / 1000, speedFraction, style);
    let pose = withHit(movePose(this.stride, now / 1000, speedFraction, style), (now - this.hitAt) / 1000, M.hit);
    if (this.fuseEndsAt !== null) {
      const lit = 1 - (this.fuseEndsAt - now) / (TUNING.bombling.fuseSeconds * 1000);
      pose = withSwell(withTremble(pose, lit, now / 1000, M.fuseTremble), M.fuseSwell * Math.min(1, Math.max(0, lit)));
    }
    this.pose = pose;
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
