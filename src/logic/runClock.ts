// The run's countdown and boss schedule (SPEC.md §4.1).

export interface RunRules {
  startClockSeconds: number;
  firstBossAtSeconds: number;
  bossKillBonusSeconds: number;
  nextBossDelaySeconds: number;
  bossCount: number;
}

export interface RunState {
  rules: RunRules;
  /** Seconds since the run started. */
  elapsed: number;
  /** Seconds left on the countdown. */
  clock: number;
  bossesKilled: number;
  bossAlive: boolean;
  /** Elapsed time when the next boss is due, or null while a boss is alive or after the last one. */
  nextBossAt: number | null;
  outcome: 'running' | 'won' | 'lost';
  lossReason: 'time' | 'killed' | 'quit' | null;
}

// Float sums of frame deltas land a hair short of exact times.
const EPSILON = 1e-9;

export function createRun(rules: RunRules): RunState {
  return {
    rules,
    elapsed: 0,
    clock: rules.startClockSeconds,
    bossesKilled: 0,
    bossAlive: false,
    nextBossAt: rules.firstBossAtSeconds,
    outcome: 'running',
    lossReason: null,
  };
}

/** Advance the run by `dt` seconds. `spawnBoss` is true on the tick a boss is due. */
export function tick(run: RunState, dt: number): { run: RunState; spawnBoss: boolean } {
  if (run.outcome !== 'running') return { run, spawnBoss: false };

  const elapsed = run.elapsed + dt;
  const clock = Math.max(0, run.clock - dt);
  if (clock <= EPSILON) {
    return { run: { ...run, elapsed, clock: 0, outcome: 'lost', lossReason: 'time' }, spawnBoss: false };
  }
  const spawnBoss = !run.bossAlive && run.nextBossAt !== null && elapsed >= run.nextBossAt - EPSILON;
  return { run: { ...run, elapsed, clock }, spawnBoss };
}

export function bossSpawned(run: RunState): RunState {
  return { ...run, bossAlive: true, nextBossAt: null };
}

export function bossKilled(run: RunState): RunState {
  const bossesKilled = run.bossesKilled + 1;
  const won = bossesKilled >= run.rules.bossCount;
  return {
    ...run,
    bossesKilled,
    bossAlive: false,
    clock: run.clock + run.rules.bossKillBonusSeconds,
    nextBossAt: won ? null : run.elapsed + run.rules.nextBossDelaySeconds,
    outcome: won ? 'won' : run.outcome,
  };
}

/** Leaving a run from the pause menu counts as a loss. */
export function playerQuit(run: RunState): RunState {
  if (run.outcome !== 'running') return run;
  return { ...run, outcome: 'lost', lossReason: 'quit' };
}

export function playerDied(run: RunState): RunState {
  if (run.outcome !== 'running') return run;
  return { ...run, outcome: 'lost', lossReason: 'killed' };
}
