// Ignite (SPEC.md §6.2): a Great Fireball or Pyroblast hit sets its target on fire for a share of
// the hit's damage. Every hit is its own burn with its own timer: they add up and never refresh
// each other. Timers count down in game time, so a paused game doesn't burn.

export interface Ignite {
  damagePerTick: number;
  ticksLeft: number;
  secondsToTick: number;
}

export interface IgniteRules {
  damageFraction: number;
  seconds: number;
  tickSeconds: number;
}

export function ignite(hitDamage: number, rules: IgniteRules): Ignite {
  const ticks = Math.round(rules.seconds / rules.tickSeconds);
  return { damagePerTick: (hitDamage * rules.damageFraction) / ticks, ticksLeft: ticks, secondsToTick: rules.tickSeconds };
}

/** `dt` seconds of burning: the damage all of them deal together, and the ones still going. */
export function burnIgnites(ignites: readonly Ignite[], dt: number, rules: IgniteRules): { damage: number; left: Ignite[] } {
  let damage = 0;
  const left: Ignite[] = [];
  for (const i of ignites) {
    let { ticksLeft, secondsToTick } = i;
    secondsToTick -= dt;
    while (secondsToTick <= 0 && ticksLeft > 0) {
      damage += i.damagePerTick;
      ticksLeft--;
      secondsToTick += rules.tickSeconds;
    }
    if (ticksLeft > 0) left.push({ ...i, ticksLeft, secondsToTick });
  }
  return { damage, left };
}
