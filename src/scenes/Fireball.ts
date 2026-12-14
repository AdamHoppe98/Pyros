import Phaser from 'phaser';

/** A pooled fireball projectile. */
export class Fireball extends Phaser.Physics.Arcade.Image {
  damage = 0;
  private expiresAt = 0;

  launch(from: { x: number; y: number }, to: { x: number; y: number }, now: number,
    stats: { speed: number; damage: number; lifetimeSeconds: number; radius: number }): void {
    this.enableBody(true, from.x, from.y, true, true);
    this.setCircle(stats.radius);
    this.damage = stats.damage;
    this.expiresAt = now + stats.lifetimeSeconds * 1000;
    const angle = Math.atan2(to.y - from.y, to.x - from.x);
    this.setVelocity(Math.cos(angle) * stats.speed, Math.sin(angle) * stats.speed);
  }

  isExpired(now: number): boolean {
    return now >= this.expiresAt;
  }

  kill(): void {
    this.disableBody(true, true);
  }
}
