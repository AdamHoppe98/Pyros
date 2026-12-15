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
    /** Shield can't go above this share of max HP (SPEC.md §4.4). */
    shieldCapFraction: 0.5,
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
  /**
   * Balance target (SPEC.md §6, "barely winnable at level 1 on Normal"): monster HP
   * arriving per second starts near 14 and reaches ~50 by boss 3, against ~35–45
   * HP/s of killing power at level 1 (fireball + Great Fireball).
   */
  monsters: {
    ghoul: { hp: 20, speed: 90, contactDamage: 10, radius: 14, xp: 2, color: 0x5f7a4a, packSize: 1 },
    /** Faster than you and fragile (one fireball): you can't just outrun them. Comes in packs. */
    imp: { hp: 10, speed: 230, contactDamage: 3, radius: 10, xp: 1, color: 0xc0442a, packSize: 3 },
    /** Slow, tanky, hits hard. */
    brute: { hp: 100, speed: 60, contactDamage: 25, radius: 22, xp: 8, color: 0x6b5a4a, packSize: 1 },
    /** Monster HP grows this much per minute of the run (bosses excluded). */
    hpGrowthPerMinute: 0.06,
    /** Spawn weights over the run. */
    mix: [
      { fromSeconds: 0, weights: { ghoul: 1, imp: 0, brute: 0 } },
      { fromSeconds: 45, weights: { ghoul: 3, imp: 1, brute: 0 } },
      { fromSeconds: 90, weights: { ghoul: 11, imp: 5, brute: 4 } },
      { fromSeconds: 240, weights: { ghoul: 9, imp: 6, brute: 5 } },
    ],
  },
  chests: {
    firstAtSeconds: 30,
    intervalSeconds: 60,
    maxOnMap: 3,
    heal: 30,
    shield: 30,
    xp: 15,
    /** Spawn far enough away that you have to go and get it. */
    minDistance: 500,
    maxDistance: 1100,
    edgeMargin: 80,
    radius: 16,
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
      // Level-1 bots ran out of time with 10–200 HP left at 1400 (2026-12-14).
      hp: 1300,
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
    startIntervalSeconds: 1.4,
    minIntervalSeconds: 1.1,
    rampSeconds: 480,
    /** How far outside the camera view monsters appear. */
    marginPx: 64,
    /** Share of spawns placed ahead of you while you move, so running away leads into new monsters. */
    aheadChance: 0.3,
    /** How far from straight ahead those spawns may land, in radians (±). */
    aheadSpreadRadians: 0.7,
    maxAlive: 300,
  },
  run: {
    startClockSeconds: 180,
    firstBossAtSeconds: 120,
    bossKillBonusSeconds: 180,
    nextBossDelaySeconds: 120,
    bossCount: 3,
  },
  /** Talent values (SPEC.md §6.2). Per-point values multiply by points spent. */
  talents: {
    rowUnlockPoints: 3,
    quickFuseSecondsPerPoint: 1,
    toughenedHpPerPoint: 10,
    flameGuardShieldPerPoint: 10,
    biggerBangDamagePerPoint: 0.1,
    hotterFlamesDamagePerPoint: 0.1,
    concussiveBlastDamagePerPoint: 0.1,
    cauterizeHealPerPoint: 1,
    burningSkinDamagePerPoint: 10,
    burningSkinIntervalSeconds: 0.5,
    overchargeMultiplier: 2,
  },
  fireblast: {
    rangePx: 300,
    damage: 30,
    cooldownSeconds: 5,
  },
  blastWave: {
    radiusPx: 180,
    durationSeconds: 0.4,
    damage: 40,
    cooldownSeconds: 15,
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
