// Times are in seconds. `lastUsed` is -Infinity before the first use.

export function isReady(now: number, lastUsed: number, cooldown: number): boolean {
  return now - lastUsed >= cooldown;
}

/** 0 right after use, 1 when ready. */
export function cooldownProgress(now: number, lastUsed: number, cooldown: number): number {
  return Math.min(1, Math.max(0, (now - lastUsed) / cooldown));
}

/**
 * What a spell's HUD box shows: its own cooldown while it recharges, otherwise the
 * global cooldown. Casting another spell must not reset a recharging box (SPEC.md §5).
 */
export function spellBoxProgress(own: number, globalCooldown: number): number {
  return own < 1 ? own : globalCooldown;
}
