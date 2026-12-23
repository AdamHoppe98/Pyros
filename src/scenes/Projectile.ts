import Phaser from 'phaser';
import { centerCircle, playArt } from './body';

/** A pooled projectile: the player's fireballs and the bosses' shots. */
export class Projectile extends Phaser.Physics.Arcade.Sprite {
  damage = 0;
  /** Aimed at the boss: flies through monsters so it always reaches the boss. */
  piercesMonsters = false;
  /** Targets already hit, so a projectile that flies through things hits each one only once. */
  private hitTargets = new Set<object>();
  /** Damage multiplier for the very first target hit (Overcharge). */
  firstHitMultiplier = 1;
  /** Ricochet: kills left that send this fireball on to another enemy. */
  bouncesLeft = 0;
  /** A Pyroblast orb (Living Bomb leaves lava where it first hits). */
  isPyroblast = false;
  /** Where it last dropped lava (Living Bomb), or null before the first drop. */
  lastDrop: { x: number; y: number } | null = null;
  private hasHit = false;
  private expiresAt = 0;

  launch(from: { x: number; y: number }, angle: number, now: number,
    stats: { speed: number; damage: number; lifetimeSeconds: number; radius: number }): void {
    this.enableBody(true, from.x, from.y, true, true);
    centerCircle(this, stats.radius);
    playArt(this, 'fx');
    // Phaser 4.3 bug: an overlap between two circles whose boxes touch but circles don't
    // runs a real collision and changes both velocities (World.separateCircle). Projectiles
    // never need separating, so opt out; the overlap callbacks still fire.
    const body = this.body as Phaser.Physics.Arcade.Body;
    body.customSeparateX = true;
    body.customSeparateY = true;
    this.damage = stats.damage;
    this.piercesMonsters = false;
    this.hitTargets.clear();
    this.firstHitMultiplier = 1;
    this.bouncesLeft = 0;
    this.isPyroblast = false;
    this.lastDrop = null;
    this.hasHit = false;
    this.expiresAt = now + stats.lifetimeSeconds * 1000;
    this.setVelocity(Math.cos(angle) * stats.speed, Math.sin(angle) * stats.speed);
    // Flame art flies right; turn it to its direction (round shots don't mind).
    this.setRotation(angle);
  }

  /** True the first time this projectile touches `target`, false after that. */
  firstHit(target: object): boolean {
    if (this.hitTargets.has(target)) return false;
    this.hitTargets.add(target);
    return true;
  }

  /** Has it hit anything yet (piercing projectiles keep flying after a hit)? */
  get hasHitSomething(): boolean {
    return this.hasHit;
  }

  /** Damage for the hit happening now: the first hit gets `firstHitMultiplier`. */
  hitDamage(): number {
    const damage = this.hasHit ? this.damage : this.damage * this.firstHitMultiplier;
    this.hasHit = true;
    return damage;
  }

  isExpired(now: number): boolean {
    return now >= this.expiresAt;
  }

  kill(): void {
    this.setDepth(0); // pooled: a Void Orb flies above the monsters, the next shot shouldn't
    this.disableBody(true, true);
  }
}
