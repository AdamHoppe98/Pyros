// Every balance number lives here. See SPEC.md for where each value comes from.

export const TUNING = {
  world: {
    width: 4000,
    height: 4000,
  },
  player: {
    maxHp: 100,
    speed: 220,
    radius: 16,
    /** Seconds of invulnerability after a monster hits you. */
    hitCooldownSeconds: 0.5,
  },
  fireball: {
    intervalSeconds: 0.6,
    speed: 520,
    damage: 10,
    rangePx: 550,
    lifetimeSeconds: 1.4,
    radius: 6,
  },
  monsters: {
    ghoul: {
      hp: 30,
      speed: 90,
      contactDamage: 10,
      radius: 14,
    },
  },
  spawning: {
    startIntervalSeconds: 1.0,
    minIntervalSeconds: 0.25,
    rampSeconds: 300,
    /** How far outside the camera view monsters appear. */
    marginPx: 64,
    maxAlive: 300,
  },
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
