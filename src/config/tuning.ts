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
  dash: {
    speed: 900,
    durationSeconds: 0.15,
    cooldownSeconds: 2.5,
  },
  fireball: {
    intervalSeconds: 0.6,
    speed: 520,
    damage: 10,
    rangePx: 550,
    lifetimeSeconds: 1.4,
    radius: 6,
  },
  /** Starting ability on Q: big, piercing, one-shots a ghoul. Auto-aimed like the fireball. */
  greatFireball: {
    cooldownSeconds: 10,
    damage: 40,
    speed: 420,
    radius: 16,
    lifetimeSeconds: 1.8,
  },
  monsters: {
    ghoul: {
      hp: 30,
      speed: 90,
      contactDamage: 10,
      radius: 14,
      xp: 2,
    },
  },
  bossAttacks: {
    windupSeconds: 0.8,
    recoverSeconds: 0.7,
    volley: { count: 5, spreadRadians: 0.9 },
    nova: { count: 14 },
    projectile: { speed: 260, damage: 15, radius: 7, lifetimeSeconds: 4 },
  },
  /** In spawn order. The last one ends the run. HP is set so boss 1 is beatable at level 1. */
  bosses: [
    {
      name: 'The Charger',
      xp: 50,
      color: 0x8a3b2e,
      hp: 500,
      radius: 40,
      speed: 70,
      contactDamage: 25,
      preferredRange: 0,
      attackEverySeconds: 3,
      attacks: ['charge'],
      /** Getting hit by the charge kills you outright. */
      charge: { speed: 1000, durationSeconds: 0.45, damage: 9999 },
      summonAtHpFractions: [],
      summonCount: 0,
    },
    {
      name: 'The Caster',
      xp: 100,
      color: 0x5b3a8a,
      hp: 900,
      radius: 36,
      speed: 80,
      contactDamage: 20,
      preferredRange: 350,
      attackEverySeconds: 2.2,
      attacks: ['volley', 'volley', 'nova'],
      charge: null,
      summonAtHpFractions: [],
      summonCount: 0,
    },
    {
      name: 'The Warlord',
      xp: 200,
      color: 0x2e2e2e,
      hp: 1400,
      radius: 48,
      speed: 85,
      contactDamage: 30,
      preferredRange: 150,
      attackEverySeconds: 2.2,
      attacks: ['charge', 'volley', 'nova'],
      charge: { speed: 650, durationSeconds: 0.55, damage: 30 },
      summonAtHpFractions: [0.5, 0.25],
      summonCount: 8,
    },
  ],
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
  /**
   * Start-screen difficulty (SPEC.md §9). Each setting picks one step from its list;
   * index 2 is Normal. Spawn frequency multiplies the spawn rate.
   */
  difficulty: {
    steps: ['Very low', 'Low', 'Normal', 'High', 'Very high'],
    monsterAmount: [0.5, 0.75, 1, 1.5, 2],
    spawnFrequency: [0.6, 0.8, 1, 1.25, 1.6],
    monsterHp: [0.5, 0.75, 1, 1.5, 2],
    /** XP multiplier = (amount × frequency × HP) ^ exponent, clamped. */
    xpExponent: 0.5,
    xpMultiplierMin: 0.25,
    xpMultiplierMax: 3,
  },
  progression: {
    maxLevel: 30,
    xpCurveBase: 50,
    xpCurveExponent: 1.6,
    xpKeptOnLoss: 0.5,
  },
} as const;
