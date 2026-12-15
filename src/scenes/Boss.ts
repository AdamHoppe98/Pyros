import Phaser from 'phaser';
import type { BossDef } from '../config/maps';
import { TUNING } from '../config/tuning';
import { createBrain, stepBrain, type AttackRules, type BrainOutput, type BrainState } from '../logic/bossBrain';
import type { Point } from '../logic/geometry';
import { centerCircle, playArt } from './body';

export type { BossDef };

const TELEGRAPH_COLOR = 0xff2a2a;
/** The line that grows along a charge lane. Same orange as the growing middle of Eruption circles. */
const CHARGE_LINE_COLOR = 0xff5a00;
/** For bosses without a charge attack; never used by their brain. */
const NO_CHARGE = { speed: 0, durationSeconds: 0 };

/** A pooled boss. Its behaviour comes from the pure boss brain in src/logic. */
export class Boss extends Phaser.Physics.Arcade.Sprite {
  def!: BossDef;
  hp = 0;
  /** Starting HP: the boss's base HP times the map's and the difficulty's HP multipliers. */
  maxHp = 0;
  private brain: BrainState = createBrain();

  spawn(x: number, y: number, def: BossDef, textureKey: string, hpMultiplier: number): void {
    this.setTexture(textureKey);
    this.enableBody(true, x, y, true, true);
    this.def = def;
    this.maxHp = Math.round(def.hp * hpMultiplier);
    this.hp = this.maxHp;
    this.brain = createBrain();
    centerCircle(this, def.radius);
    this.setCollideWorldBounds(true).setDepth(9);
    playArt(this, 'idle');
    this.clearTint().setTintMode(Phaser.TintModes.MULTIPLY);
  }

  /** Runs the brain for one frame and applies its velocity. Returns what the boss wants to fire. */
  think(dt: number, player: Point): BrainOutput['fire'] {
    const out = stepBrain(this.brain, dt, this, player, this.def, this.attackRules());
    this.brain = out.brain;
    this.setVelocity(out.velocity.x, out.velocity.y);
    return out.fire;
  }

  /** Red warnings on the ground while the boss winds up, so every attack can be dodged. */
  drawTelegraph(g: Phaser.GameObjects.Graphics): void {
    if (this.brain.phase !== 'windup' || !this.brain.attack) return;
    const rules = this.attackRules();
    const progress = this.brain.phaseTime / rules.windupSeconds;
    const alpha = 0.15 + 0.35 * progress;
    const aim = this.brain.aimAngle;

    switch (this.brain.attack) {
      case 'charge': {
        const length = rules.charge.speed * rules.charge.durationSeconds + this.def.radius;
        const half = this.def.radius;
        const dir = { x: Math.cos(aim), y: Math.sin(aim) };
        const side = { x: -dir.y * half, y: dir.x * half };
        const end = { x: this.x + dir.x * length, y: this.y + dir.y * length };
        const V = Phaser.Math.Vector2;
        const corners = [
          new V(this.x + side.x, this.y + side.y),
          new V(end.x + side.x, end.y + side.y),
          new V(end.x - side.x, end.y - side.y),
          new V(this.x - side.x, this.y - side.y),
        ];
        // A steady lane, and a line growing from the boss to its end: when it gets there, the boss charges.
        g.fillStyle(TELEGRAPH_COLOR, 0.15).fillPoints(corners, true);
        g.lineStyle(2, TELEGRAPH_COLOR, 0.8).strokePoints(corners, true);
        const reach = Math.min(1, progress);
        g.lineStyle(6, CHARGE_LINE_COLOR, 0.9).lineBetween(this.x, this.y, this.x + dir.x * length * reach, this.y + dir.y * length * reach);
        break;
      }
      case 'zones': {
        // Eruption: the boss gathers fire; the circles themselves appear around the player.
        g.lineStyle(3, TELEGRAPH_COLOR, alpha + 0.2).strokeCircle(this.x, this.y, this.def.radius + 10 + 30 * (1 - progress));
        g.fillStyle(TELEGRAPH_COLOR, alpha * 0.5).fillCircle(this.x, this.y, this.def.radius + 6);
        break;
      }
      // Volley and nova have no tell (user's choice, 2026-12-15): the shots are slow enough to dodge.
      case 'volley':
      case 'nova':
        break;
    }
  }

  isCharging(): boolean {
    return this.brain.phase === 'charge';
  }

  /** Damage for touching the player: the charge hits harder than plain contact. */
  touchDamage(): number {
    return this.isCharging() && this.def.charge ? this.def.charge.damage : this.def.contactDamage;
  }

  /** Shared attack rules plus this boss's own charge. */
  /** Shared attack rules, this boss's charge, and its remix overrides (SPEC.md §4.6). */
  private attackRules(): AttackRules {
    const shared = TUNING.bossAttacks;
    const o = this.def.overrides ?? {};
    return {
      windupSeconds: o.windupSeconds ?? shared.windupSeconds,
      recoverSeconds: o.recoverSeconds ?? shared.recoverSeconds,
      volley: o.volley ?? shared.volley,
      nova: o.nova ?? shared.nova,
      charge: this.def.charge ?? NO_CHARGE,
    };
  }

  /** Settings for this boss's Eruption circles. */
  zoneStats() {
    return this.def.overrides?.zones ?? TUNING.bossAttacks.zones;
  }

  /** Stats for this boss's projectiles. */
  projectileStats() {
    const base = TUNING.bossAttacks.projectile;
    return { ...base, speed: this.def.overrides?.projectileSpeed ?? base.speed };
  }

  kill(): void {
    this.disableBody(true, true);
  }
}
