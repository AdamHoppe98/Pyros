// Every balance number lives here. See SPEC.md for where each value comes from.

export const TUNING = {
  run: {
    startClockSeconds: 180,
    firstBossAtSeconds: 120,
    bossKillBonusSeconds: 180,
    nextBossDelaySeconds: 120,
    bossCount: 3,
  },
  progression: {
    maxLevel: 30,
    xpCurveBase: 50,
    xpCurveExponent: 1.6,
    xpKeptOnLoss: 0.5,
  },
} as const;
