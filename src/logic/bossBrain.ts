import type { Point } from './geometry';

// Boss behaviour as a small state machine (SPEC.md §4.3):
// move → windup (telegraph, aim locked) → attack → recover → move …

/**
 * `zones` (Eruption) fires no projectiles: the scene places danger circles around the player.
 * `tide` (Orb Tide) neither: the scene warns at a screen edge, then sends a wall of orbs.
 * `lines` (Shatter Lines) neither: the scene places parallel danger lines through the player.
 * `orb` (Void Orb) is one big, fast ball with its own cast time; it follows you until just before the throw.
 * `pylons` (Pylon Grid) fires no projectiles: the scene raises the grid.
 */
export type AttackKind = 'charge' | 'volley' | 'nova' | 'zones' | 'tide' | 'lines' | 'orb' | 'pylons';

/** Enrage (SPEC.md §4.6): below this share of its HP, a boss attacks this often instead. */
export interface Enrage {
  belowHpFraction: number;
  attackEverySeconds: number;
}

export function isEnraged(hpFraction: number, enrage: Enrage | undefined): boolean {
  return enrage !== undefined && hpFraction < enrage.belowHpFraction;
}

/** The behaviour the brain runs on: enraged bosses attack more often. */
export function behaviourAt<B extends BossBehaviour>(behaviour: B & { enrage?: Enrage }, hpFraction: number): BossBehaviour {
  return isEnraged(hpFraction, behaviour.enrage)
    ? { ...behaviour, attackEverySeconds: behaviour.enrage!.attackEverySeconds }
    : behaviour;
}

export interface BossBehaviour {
  speed: number;
  /** Distance the boss tries to keep from the player. 0 = walk right up. */
  preferredRange: number;
  attackEverySeconds: number;
  /** Used in order, then repeated. */
  attacks: readonly AttackKind[];
}

export interface AttackRules {
  windupSeconds: number;
  recoverSeconds: number;
  charge: { speed: number; durationSeconds: number };
  volley: { count: number; spreadRadians: number };
  nova: { count: number };
  /** The Void Orb has its own windup, and keeps aiming until `aimLockSeconds` before the throw. */
  orb: { castSeconds: number; aimLockSeconds: number };
}

/** While a Pylon Grid stands, its boss attacks much faster (SPEC.md §4.6). Never slower than it already is. */
export function rushed<B extends BossBehaviour>(behaviour: B, rules: AttackRules, rush: { attackEverySeconds: number; recoverSeconds: number }) {
  return {
    behaviour: { ...behaviour, attackEverySeconds: Math.min(behaviour.attackEverySeconds, rush.attackEverySeconds) },
    rules: { ...rules, recoverSeconds: Math.min(rules.recoverSeconds, rush.recoverSeconds) },
  };
}

export interface BrainState {
  phase: 'move' | 'windup' | 'charge' | 'recover';
  phaseTime: number;
  attackIndex: number;
  attack: AttackKind | null;
  /** Locked when the windup starts, except for the Void Orb. */
  aimAngle: number;
}

export interface BrainOutput {
  brain: BrainState;
  velocity: Point;
  /** Projectiles to spawn this step, as angles in radians. */
  fire: { attack: AttackKind; angles: number[] } | null;
}

/** Inside this band around `preferredRange` the boss stands still instead of jittering. */
const RANGE_TOLERANCE = 25;
const STILL: Point = { x: 0, y: 0 };

export function createBrain(): BrainState {
  return { phase: 'move', phaseTime: 0, attackIndex: 0, attack: null, aimAngle: 0 };
}

export function stepBrain(
  brain: BrainState,
  dt: number,
  boss: Point,
  player: Point,
  behaviour: BossBehaviour,
  rules: AttackRules,
): BrainOutput {
  const t = brain.phaseTime + dt;

  switch (brain.phase) {
    case 'move': {
      if (t >= behaviour.attackEverySeconds) {
        const attack = behaviour.attacks[brain.attackIndex % behaviour.attacks.length] ?? null;
        const aimAngle = Math.atan2(player.y - boss.y, player.x - boss.x);
        return { brain: { ...brain, phase: 'windup', phaseTime: 0, attack, aimAngle }, velocity: STILL, fire: null };
      }
      return { brain: { ...brain, phaseTime: t }, velocity: approach(boss, player, behaviour), fire: null };
    }

    case 'windup': {
      if (t < windupFor(brain.attack, rules)) {
        const aiming = brain.attack === 'orb' && !isOrbLocked(t, rules.orb);
        const aimAngle = aiming ? Math.atan2(player.y - boss.y, player.x - boss.x) : brain.aimAngle;
        return { brain: { ...brain, phaseTime: t, aimAngle }, velocity: STILL, fire: null };
      }
      const next = { ...brain, phaseTime: 0, attackIndex: brain.attackIndex + 1 };
      if (brain.attack === 'charge') {
        return { brain: { ...next, phase: 'charge' }, velocity: polar(brain.aimAngle, rules.charge.speed), fire: null };
      }
      const fire = brain.attack ? { attack: brain.attack, angles: attackAngles(brain.attack, brain.aimAngle, rules) } : null;
      return { brain: { ...next, phase: 'recover' }, velocity: STILL, fire };
    }

    case 'charge': {
      if (t < rules.charge.durationSeconds) {
        return { brain: { ...brain, phaseTime: t }, velocity: polar(brain.aimAngle, rules.charge.speed), fire: null };
      }
      return { brain: { ...brain, phase: 'recover', phaseTime: 0 }, velocity: STILL, fire: null };
    }

    case 'recover': {
      if (t < rules.recoverSeconds) return { brain: { ...brain, phaseTime: t }, velocity: STILL, fire: null };
      return { brain: { ...brain, phase: 'move', phaseTime: 0, attack: null }, velocity: STILL, fire: null };
    }
  }
}

export function windupFor(attack: AttackKind | null, rules: AttackRules): number {
  return attack === 'orb' ? rules.orb.castSeconds : rules.windupSeconds;
}

/** The last moment of a Void Orb cast: it no longer follows the player. */
export function isOrbLocked(castTime: number, orb: AttackRules['orb']): boolean {
  return castTime >= orb.castSeconds - orb.aimLockSeconds;
}

function approach(boss: Point, player: Point, behaviour: BossBehaviour): Point {
  const dx = player.x - boss.x;
  const dy = player.y - boss.y;
  const dist = Math.hypot(dx, dy);
  const gap = dist - behaviour.preferredRange;
  if (dist === 0 || Math.abs(gap) <= RANGE_TOLERANCE) return STILL;
  const sign = gap > 0 ? 1 : -1;
  return { x: (dx / dist) * behaviour.speed * sign, y: (dy / dist) * behaviour.speed * sign };
}

function polar(angle: number, length: number): Point {
  return { x: Math.cos(angle) * length, y: Math.sin(angle) * length };
}

export function attackAngles(attack: AttackKind, aim: number, rules: AttackRules): number[] {
  if (attack === 'volley') {
    const { count, spreadRadians } = rules.volley;
    if (count === 1) return [aim];
    return Array.from({ length: count }, (_, i) => aim - spreadRadians / 2 + (spreadRadians * i) / (count - 1));
  }
  if (attack === 'orb') return [aim];
  if (attack === 'nova') {
    const { count } = rules.nova;
    return Array.from({ length: count }, (_, i) => aim + (Math.PI * 2 * i) / count);
  }
  return [];
}
