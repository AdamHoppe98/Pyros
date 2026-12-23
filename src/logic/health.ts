import { TUNING } from '../config/tuning';

export interface Vitals {
  hp: number;
  maxHp: number;
  shield: number;
}

/** Shield absorbs damage first, then HP takes the rest (SPEC.md §4.4). */
export function applyDamage(v: Vitals, amount: number): Vitals {
  const damage = Math.max(0, amount);
  const absorbed = Math.min(v.shield, damage);
  return {
    ...v,
    shield: v.shield - absorbed,
    hp: Math.max(0, v.hp - (damage - absorbed)),
  };
}

export function isDead(v: Vitals): boolean {
  return v.hp <= 0;
}

/** Shield can't go above this (SPEC.md §4.4). */
export function shieldCap(v: Vitals): number {
  return v.maxHp * TUNING.player.shieldCapFraction;
}

/** How full the shield bar is, 0–1. */
export function shieldBarRatio(v: Vitals): number {
  return Math.min(1, v.shield / TUNING.player.shieldBarFull);
}

export function addShield(v: Vitals, amount: number): Vitals {
  return { ...v, shield: Math.min(shieldCap(v), v.shield + Math.max(0, amount)) };
}

export function healBy(v: Vitals, amount: number): Vitals {
  return { ...v, hp: Math.min(v.maxHp, v.hp + Math.max(0, amount)) };
}
