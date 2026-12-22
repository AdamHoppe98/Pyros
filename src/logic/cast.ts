// Spells with a cast time (SPEC.md §5): you stand still while it charges. Moving (or dashing)
// cancels the cast. Times are in seconds.

export interface Cast {
  startedAt: number;
  durationSeconds: number;
}

export type CastStep = 'casting' | 'cancelled' | 'done';

export function startCast(now: number, durationSeconds: number): Cast {
  return { startedAt: now, durationSeconds };
}

/** 0 when the cast starts, 1 when it's ready to release. */
export function castProgress(cast: Cast, now: number): number {
  return Math.min(1, Math.max(0, (now - cast.startedAt) / cast.durationSeconds));
}

/** Where the cast stands this frame; `moving` means the player moved or dashed. */
export function stepCast(cast: Cast, now: number, moving: boolean): CastStep {
  if (moving) return 'cancelled';
  return castProgress(cast, now) >= 1 ? 'done' : 'casting';
}

// Press buffer (SPEC.md §5): a spell key (Q, E, F, R) pressed a moment too early isn't dropped.
// If only the global cooldown, or moving for a cast-time spell, stands in the way, the press waits
// a short window and the spell goes out on the first frame it can.

export interface PressChecks {
  /** Talent owned, run not over, no cast in progress, not dashing, own cooldown ready. */
  usable: boolean;
  globalCooldownReady: boolean;
  /** An enemy in range (always true for spells that need none). */
  hasTarget: boolean;
  /** Standing still (always true for spells without a cast time). */
  standingStill: boolean;
}

export type PressResult = 'cast' | 'wait' | 'refused';

/** What a spell press does now: cast, wait in the buffer, or nothing. */
export function judgePress(c: PressChecks): PressResult {
  if (!c.usable) return 'refused';
  if (!c.globalCooldownReady) return 'wait'; // target checked again when it's ready
  if (!c.hasTarget) return 'refused';
  return c.standingStill ? 'cast' : 'wait';
}

/** A waiting press lapses once `now` is past `until`. */
export function pressExpired(until: number, now: number): boolean {
  return now > until;
}
