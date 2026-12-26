import Phaser from 'phaser';
import type { BossDef } from '../config/maps';
import { TUNING } from '../config/tuning';
import { behaviourAt, createBrain, isEnraged, isOrbLocked, rushed, stepBrain, type AttackRules, type BrainOutput, type BrainState } from '../logic/bossBrain';
import type { Point } from '../logic/geometry';
import { advanceStride, chargePose, movePose, REST_POSE, windupPose, withHit, withTremble, type Pose } from '../logic/motion';
import type { Ignite } from '../logic/ignite';
import { centerCircle, playArt } from './body';
import { drawPosed, type Posed } from './motion';

export type { BossDef };

const TELEGRAPH_COLOR = 0xff2a2a;
/** The bar that fills a charge lane. Same orange as the growing middle of Eruption circles. */
const CHARGE_FILL_COLOR = 0xff5a00;
/** For bosses without a charge attack; never used by their brain. */
const NO_CHARGE = { speed: 0, durationSeconds: 0 };

/** A pooled boss. Its behaviour comes from the pure boss brain in src/logic. */
export class Boss extends Phaser.Physics.Arcade.Sprite implements Posed {
  def!: BossDef;
  hp = 0;
  /** Starting HP: the boss's base HP times the map's and the difficulty's HP multipliers. */
  maxHp = 0;
  private brain: BrainState = createBrain();
  /** This charge has hit the player already: each one hits at most once. */
  chargeHasHit = false;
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

  spawn(x: number, y: number, def: BossDef, textureKey: string, hpMultiplier: number): void {
    this.setTexture(textureKey);
    this.enableBody(true, x, y, true, true);
    this.def = def;
    this.maxHp = Math.round(def.hp * hpMultiplier);
    this.hp = this.maxHp;
    this.brain = createBrain();
    this.hitAt = -Infinity;
    this.ignites = [];
    this.stride = 0;
    centerCircle(this, def.radius);
    this.setCollideWorldBounds(true).setDepth(9);
    playArt(this, 'idle');
    this.clearTint().setTintMode(Phaser.TintModes.MULTIPLY);
  }

  /** Runs the brain for one frame and applies its velocity. Returns what the boss wants to fire. */
  think(dt: number, player: Point, pylonsUp: boolean): BrainOutput['fire'] {
    let behaviour = behaviourAt(this.def, this.hp / this.maxHp);
    let rules = this.attackRules();
    if (pylonsUp) ({ behaviour, rules } = rushed(behaviour, rules, TUNING.bossAttacks.pylonRush));
    const out = stepBrain(this.brain, dt, this, player, behaviour, rules);
    if (out.brain.phase === 'charge' && this.brain.phase !== 'charge') this.chargeHasHit = false;
    this.brain = out.brain;
    this.setVelocity(out.velocity.x, out.velocity.y);
    return out.fire;
  }

  /**
   * Walks, crouches before a charge and stretches into it. Other attacks get no tell on the boss
   * (SPEC.md §4.3), so their windup looks like standing.
   */
  preUpdate(time: number, delta: number): void {
    super.preUpdate(time, delta);
    if (!this.def) return;
    const M = TUNING.motion;
    const now = this.scene.time.now / 1000;
    const { phase, attack, phaseTime, aimAngle } = this.brain;
    let pose: Pose;
    if (phase === 'charge') {
      pose = chargePose(aimAngle, M.chargeStretch, M.chargeLeanRad);
    } else if (phase === 'windup' && attack === 'charge') {
      const progress = phaseTime / this.attackRules().windupSeconds;
      pose = withTremble(windupPose(progress, M.windupCrouch), progress, now, M.windupTremble);
    } else {
      const v = this.body?.velocity;
      const speedFraction = v && this.def.speed > 0 ? Math.hypot(v.x, v.y) / this.def.speed : 0;
      this.stride = advanceStride(this.stride, delta / 1000, speedFraction, this.def.gait);
      pose = movePose(this.stride, now, speedFraction, this.def.gait);
    }
    this.pose = withHit(pose, now - this.hitAt / 1000, { squash: M.hit.squash / 2, seconds: M.hit.seconds });
  }

  /** Warnings while the boss winds up. Only the charge has one (SPEC.md §4.3). */
  drawTelegraph(g: Phaser.GameObjects.Graphics): void {
    if (this.brain.phase !== 'windup' || !this.brain.attack) return;
    const rules = this.attackRules();
    const progress = this.brain.phaseTime / rules.windupSeconds;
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
        // The lane fills like a bar, from the boss to its end; when it's full, the boss charges.
        g.fillStyle(TELEGRAPH_COLOR, 0.12).fillPoints(corners, true);
        const reach = Math.min(1, progress);
        const fillEnd = { x: this.x + dir.x * length * reach, y: this.y + dir.y * length * reach };
        g.fillStyle(CHARGE_FILL_COLOR, 0.45).fillPoints(
          [
            new V(this.x + side.x, this.y + side.y),
            new V(fillEnd.x + side.x, fillEnd.y + side.y),
            new V(fillEnd.x - side.x, fillEnd.y - side.y),
            new V(this.x - side.x, this.y - side.y),
          ],
          true,
        );
        g.lineStyle(2, TELEGRAPH_COLOR, 0.8).strokePoints(corners, true);
        break;
      }
      // No tell on the boss for these (user's choice, 2026-12-15). Volley and nova shots are slow
      // enough to dodge on sight; Eruption's circles carry their own warning (the growing middle).
      case 'volley':
      case 'nova':
      case 'zones':
      case 'lines': // the lines carry their own warning, like Eruption's circles
      case 'pylons': // the pylons themselves are the warning
      case 'orb': // the ball growing in front of the boss, drawn by the scene
      case 'tide': // its warning is at the screen edge, drawn by the scene
        break;
    }
  }

  /** The Void Orb being cast: where it hovers, how big it has grown (0–1), and whether its aim is locked. */
  orbCast(player: Point): (Point & { progress: number; locked: boolean }) | null {
    if (this.brain.phase !== 'windup' || this.brain.attack !== 'orb') return null;
    const { castSeconds } = this.orbStats();
    return {
      ...this.orbPoint(player),
      progress: Math.min(1, this.brain.phaseTime / castSeconds),
      locked: isOrbLocked(this.brain.phaseTime, this.orbStats()),
    };
  }

  /** Where the Void Orb hovers and leaves from: at the boss's edge, but never past a player standing close. */
  orbPoint(player: Point): Point {
    const reach = Math.min(this.def.radius, Math.hypot(player.x - this.x, player.y - this.y));
    return { x: this.x + Math.cos(this.brain.aimAngle) * reach, y: this.y + Math.sin(this.brain.aimAngle) * reach };
  }

  /** Charging, or showing the lane it's about to charge down. */
  isChargingOrAiming(): boolean {
    return this.isCharging() || (this.brain.phase === 'windup' && this.brain.attack === 'charge');
  }

  isCharging(): boolean {
    return this.brain.phase === 'charge';
  }

  /** Shared attack rules, this boss's charge, and its remix overrides (SPEC.md §4.6). */
  private attackRules(): AttackRules {
    const shared = TUNING.bossAttacks;
    const o = this.def.overrides ?? {};
    return {
      windupSeconds: o.windupSeconds ?? shared.windupSeconds,
      recoverSeconds: o.recoverSeconds ?? shared.recoverSeconds,
      volley: o.volley ?? shared.volley,
      nova: o.nova ?? shared.nova,
      orb: this.orbStats(),
      charge: this.def.charge ?? NO_CHARGE,
    };
  }

  /** Settings for this boss's Eruption circles. */
  zoneStats() {
    return this.def.overrides?.zones ?? TUNING.bossAttacks.zones;
  }

  /** Settings for this boss's Shatter Lines. */
  lineStats() {
    return this.def.overrides?.lines ?? TUNING.bossAttacks.lines;
  }

  /** Settings for this boss's Void Orb. */
  orbStats() {
    return this.def.overrides?.orb ?? TUNING.bossAttacks.orb;
  }

  /** Settings for this boss's Pylon Grid. */
  pylonRules() {
    return this.def.overrides?.pylons ?? TUNING.bossAttacks.pylons;
  }

  /** Below its enrage HP share (SPEC.md §4.6), it attacks more often. */
  isEnraged(): boolean {
    return isEnraged(this.hp / this.maxHp, this.def.enrage);
  }

  /** Settings for this boss's Orb Tide. */
  tideRules() {
    return this.def.overrides?.tide ?? TUNING.bossAttacks.tide;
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
