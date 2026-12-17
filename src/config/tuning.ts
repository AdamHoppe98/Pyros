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
    /** Where his flaming hand is, from his centre, facing right; fireballs start here. */
    handOffset: { x: 16, y: -4 },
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
    /** Map 2+: keeps its distance and spits slow, dodgeable shots. */
    spitter: { hp: 25, speed: 80, contactDamage: 8, radius: 13, xp: 3, color: 0x3aa58a, packSize: 1 },
    /** Map 3+: slow; bursts when it dies (after a warning ring), hurting only you. */
    bloater: { hp: 40, speed: 50, contactDamage: 10, radius: 20, xp: 4, color: 0x9a6ab0, packSize: 1 },
    /** Monster HP grows this much per minute of the run (bosses excluded). */
    hpGrowthPerMinute: 0.06,
  },
  spitter: {
    keepDistancePx: 300,
    shotEverySeconds: 2.5,
    shot: { speed: 180, damage: 8, radius: 6, lifetimeSeconds: 4 },
  },
  bloater: {
    burstDelaySeconds: 0.5,
    burstRadiusPx: 90,
    burstDamage: 20,
  },
  chests: {
    /** Twice as often since Cauterize was nerfed (user, 2026-12-16; was 0:30, then every 60 s, at most 3). */
    firstAtSeconds: 15,
    intervalSeconds: 30,
    maxOnMap: 4,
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
    /** Eruption: circles around the player that detonate when their middle has grown to the edge. */
    zones: { count: 5, radiusPx: 70, growSeconds: 1.2, damage: 20, spreadPx: 260, aheadPx: 220, behindPx: 150 },
    /** Orb Tide: rows of orbs across the whole map from one side; gaps of spacing − 2 × radius (96 px). */
    tide: { rows: 2, rowGapPx: 140, spacingPx: 120, speed: 150, damage: 15, warningSeconds: 1.2, orbRadius: 12 },
  },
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
  /** Boss rush (SPEC.md §4.1): boss 1 at once, each next boss right after the last one dies. */
  run: {
    startClockSeconds: 180,
    firstBossAtSeconds: 0,
    bossKillBonusSeconds: 180,
    nextBossDelaySeconds: 0,
    bossCount: 3,
  },
  /** Talent values (SPEC.md §6.2). Per-point values multiply by points spent. */
  talents: {
    /** Points per row above: row 2 opens at 3 points spent above it, row 3 at 6, and so on. */
    rowUnlockPoints: 3,
    /** Points a level-1 player starts with; each level after that adds one. */
    startingPoints: 10,
    quickFuseSecondsPerPoint: 1,
    /** Quick Wave: each enemy a Blast Wave hits takes this off its cooldown, up to the max. */
    quickWaveSecondsPerHit: 1,
    quickWaveMaxSeconds: 10,
    toughenedHpPerPoint: 10,
    flameGuardShieldPerPoint: 2,
    biggerBangDamagePerPoint: 0.1,
    hotterFlamesDamagePerPoint: 0.1,
    cauterizeHealPerPoint: 1,
    /** Cauterize heals at most this often, so one Blast Wave into a crowd isn't a full heal. */
    cauterizeCooldownSeconds: 1,
    burningSkinDamagePerPoint: 10,
    burningSkinIntervalSeconds: 0.5,
    overchargeMultiplier: 2,
  },
  /** Spell casting (SPEC.md §5): shared cooldown so cast animations never overlap, and release timings. */
  casting: {
    globalCooldownSeconds: 0.5,
    /** The Great Fireball leaves the hand on the throw frame, this long after the key press. */
    greatFireballReleaseSeconds: 0.15,
    /** The Blast Wave ring spawns once the fire is out at his feet. */
    blastWaveReleaseSeconds: 0.25,
  },
  /** Talent ability on E (SPEC.md §6.2): a cast, then a Great Fireball this many times bigger and stronger. */
  pyroblast: {
    castSeconds: 1,
    cooldownSeconds: 15,
    sizeMultiplier: 5,
    damageMultiplier: 5,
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
