// Flame Dash charges. The game stores one (TUNING.dash.charges); more is ready for Double Dash,
// a perk that is out for now (SPEC.md §6.3). Charges come back one at a time, each after a full
// cooldown. With one charge this is a plain cooldown. Times in seconds.

export interface DashState {
  charges: number;
  /** When the charge now coming back started its cooldown. Means nothing while full. */
  rechargingSince: number;
}

export function fullDash(maxCharges: number): DashState {
  return { charges: maxCharges, rechargingSince: 0 };
}

export function rechargeDash(state: DashState, now: number, maxCharges: number, cooldown: number): DashState {
  let { charges, rechargingSince } = state;
  while (charges < maxCharges && now - rechargingSince >= cooldown) {
    charges++;
    rechargingSince += cooldown;
  }
  return { charges, rechargingSince };
}

/** Spends a charge, or returns null when there is none. A charge already coming back keeps its progress. */
export function spendDash(state: DashState, now: number, maxCharges: number): DashState | null {
  if (state.charges < 1) return null;
  return { charges: state.charges - 1, rechargingSince: state.charges === maxCharges ? now : state.rechargingSince };
}

/** Hot Feet: the charge coming back is ready `seconds` sooner. A full dash gains nothing. */
export function hurryDash(state: DashState, seconds: number): DashState {
  return { ...state, rechargingSince: state.rechargingSince - seconds };
}

/** 0–1: how far the next charge is; 1 when full. */
export function dashProgress(state: DashState, now: number, maxCharges: number, cooldown: number): number {
  if (state.charges >= maxCharges) return 1;
  return Math.min(1, Math.max(0, (now - state.rechargingSince) / cooldown));
}
