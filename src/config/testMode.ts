import type { RunRules } from '../logic/runClock';

/**
 * Dev-only playtest mode, switched on with `?test` in the URL:
 * boss 1 spawns at once and each next boss spawns the moment the previous one dies.
 * When talent abilities arrive (SPEC.md §13, M5), test mode also unlocks all of them
 * without spending points.
 */
export const TEST_MODE = import.meta.env.DEV && new URLSearchParams(window.location.search).has('test');

export function runRulesFor(rules: RunRules): RunRules {
  if (!TEST_MODE) return rules;
  return { ...rules, firstBossAtSeconds: 0, nextBossDelaySeconds: 0 };
}
