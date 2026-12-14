// Times are in seconds. `lastUsed` is -Infinity before the first use.

export function isReady(now: number, lastUsed: number, cooldown: number): boolean {
  return now - lastUsed >= cooldown;
}

/** 0 right after use, 1 when ready. */
export function cooldownProgress(now: number, lastUsed: number, cooldown: number): number {
  return Math.min(1, Math.max(0, (now - lastUsed) / cooldown));
}
