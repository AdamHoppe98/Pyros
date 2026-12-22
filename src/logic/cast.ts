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

// Press buffer (SPEC.md §5): a cast key pressed while still moving isn't dropped. It waits a
// short window and the cast starts on the first frame you stand still.

export type BufferedPress = 'start' | 'wait' | 'expired';

/** A buffered press waits until `until`; it starts once you stop moving, and lapses after. */
export function stepBufferedPress(until: number, now: number, moving: boolean): BufferedPress {
  if (now > until) return 'expired';
  return moving ? 'wait' : 'start';
}
