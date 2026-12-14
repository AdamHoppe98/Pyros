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
