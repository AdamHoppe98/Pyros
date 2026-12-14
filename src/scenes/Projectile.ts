import Phaser from 'phaser';

/** A pooled projectile: the player's fireballs and the bosses' shots. */
export class Projectile extends Phaser.Physics.Arcade.Image {
  damage = 0;
  /** Aimed at the boss: flies through monsters so it always reaches the boss. */
  piercesMonsters = false;
  /** Targets already hit, so a projectile that flies through things hits each one only once. */
  private hitTargets = new Set<object>();
  private expiresAt = 0;

  launch(from: { x: number; y: number }, angle: number, now: number,
    stats: { speed: number; damage: number; lifetimeSeconds: number; radius: number }): void {
    this.enableBody(true, from.x, from.y, true, true);
    this.setCircle(stats.radius);
    this.damage = stats.damage;
    this.piercesMonsters = false;
    this.hitTargets.clear();
    this.expiresAt = now + stats.lifetimeSeconds * 1000;
    this.setVelocity(Math.cos(angle) * stats.speed, Math.sin(angle) * stats.speed);
  }

  /** True the first time this projectile touches `target`, false after that. */
  firstHit(target: object): boolean {
    if (this.hitTargets.has(target)) return false;
    this.hitTargets.add(target);
    return true;
  }

  isExpired(now: number): boolean {
    return now >= this.expiresAt;
  }

  kill(): void {
    this.disableBody(true, true);
  }
}
