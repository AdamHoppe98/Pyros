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
    /** The same for his outstretched hand on the throw frame: Great Fireball and Pyroblast start here. */
    throwHandOffset: { x: 26, y: -2 },
    /** Shield can't go above this share of max HP (SPEC.md §4.4). */
    shieldCapFraction: 0.5,
    /** The shield bar is full at this much shield, whatever your max HP (user, 2026-12-23). */
    shieldBarFull: 50,
    /**
     * How often one monster or boss can attack you by touch, in seconds. Each enemy has its own
     * cooldown; there is no shared invulnerability after a hit (SPEC.md §4.2).
     */
    touchAttackCooldownSeconds: 0.5,
  },
  /** Built in since 2026-12-23 (user; was a talent): every kill heals, with no cooldown. */
  cauterize: { healPerKill: 1, bossHeal: 50 },
  dash: {
    /** Dashes stored at once. More than one was Double Dash, out for now (SPEC.md §6.3). */
    charges: 1,
    speed: 900,
    durationSeconds: 0.15,
    cooldownSeconds: 2.5,
  },
  fireball: {
    intervalSeconds: 0.6,
    speed: 520,
    /** Player damage: ×2 with the difficulty rebase, then −20% (SPEC.md §9, 2026-12-17). */
    damage: 16,
    rangePx: 550,
    lifetimeSeconds: 1.4,
    radius: 6,
  },
  /** Starting ability on Q: big, piercing, one-shots a ghoul. Auto-aimed like the fireball. */
  greatFireball: {
    cooldownSeconds: 10,
    damage: 64,
    speed: 420,
    radius: 16,
    lifetimeSeconds: 1.8,
  },
  /**
   * Balance target (SPEC.md §6, "barely winnable at level 1 on Normal"). Rebased on 2026-12-17
   * (SPEC.md §9): the old "all Very high" is Normal, so HP and packs are ×2 and spawns ×1.6 as
   * often as before, against ×2 player damage and 10 starting talent points.
   */
  monsters: {
    ghoul: { hp: 40, speed: 90, contactDamage: 10, radius: 14, xp: 2, color: 0x5f7a4a, packSize: 2 },
    /** Faster than you and fragile (one fireball): you can't just outrun them. Comes in packs. */
    imp: { hp: 16, speed: 230, contactDamage: 3, radius: 10, xp: 1, color: 0xc0442a, packSize: 6 },
    /** Slow, tanky, hits hard. */
    brute: { hp: 200, speed: 60, contactDamage: 25, radius: 22, xp: 8, color: 0x6b5a4a, packSize: 2 },
    /** Map 2+: keeps its distance and spits slow, dodgeable shots. */
    spitter: { hp: 50, speed: 80, contactDamage: 8, radius: 13, xp: 3, color: 0x3aa58a, packSize: 2 },
    /** Map 3+: slow; bursts when it dies (after a warning ring), hurting only you. */
    bloater: { hp: 80, speed: 50, contactDamage: 10, radius: 20, xp: 4, color: 0x9a6ab0, packSize: 2 },
    /** Map 4+: a slow ice golem that shatters into shards when it dies. */
    shardling: { hp: 90, speed: 70, contactDamage: 15, radius: 16, xp: 4, color: 0x8fc8e8, packSize: 2 },
    /** Only from a dying Shardling, never spawned: quick, fragile (one fireball), a bit slower than you. */
    shard: { hp: 10, speed: 200, contactDamage: 4, radius: 8, xp: 1, color: 0xd8f0ff, packSize: 1 },
    /** Map 5+: a walking bomb, faster than you. No touch damage: its blast is the danger (`bombling` below). */
    bombling: { hp: 12, speed: 240, contactDamage: 0, radius: 12, xp: 2, color: 0x8a4ad0, packSize: 3 },
    /** Monster HP grows this much per minute of the run (bosses excluded). */
    hpGrowthPerMinute: 0.06,
  },
  spitter: {
    keepDistancePx: 300,
    shotEverySeconds: 2.5,
    shot: { speed: 180, damage: 8, radius: 6, lifetimeSeconds: 4 },
  },
  shardling: {
    shardCount: 3,
    /** How far from where it died the shards appear. */
    shardSpreadPx: 18,
  },
  bloater: {
    burstDelaySeconds: 0.5,
    burstRadiusPx: 90,
    /** Doubled from 20 (user, 2026-12-18): it should punish. */
    burstDamage: 40,
  },
  bombling: {
    /** This close to you it lights its fuse. From then on it can't be killed. */
    triggerPx: 60,
    fuseSeconds: 0.6,
    /** It keeps chasing you while lit, 20% slower (user, 2026-12-23). */
    litSpeedFactor: 0.8,
    blastRadiusPx: 90,
    /** 35 → 50 → 25 (user, 2026-12-23): lit bombs can't be killed, so a whole pack can hit you. */
    blastDamage: 25,
    /** The blast hurts other monsters too (not bosses), so you can lure bombs into a crowd. */
    blastMonsterDamage: 120,
  },
  chests: {
    /** Twice as often since Cauterize was nerfed (user, 2026-12-16; was 0:30, then every 60 s, at most 3). */
    firstAtSeconds: 15,
    intervalSeconds: 30,
    maxOnMap: 4,
    /** 30 → 25 (user, 2026-12-18): chests felt too strong. */
    heal: 25,
    shield: 25,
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
    /** Every boss charge hits once and kills, whatever your HP and shield (user, 2026-12-23). */
    chargeDamage: 999,
    volley: { count: 5, spreadRadians: 0.9 },
    nova: { count: 14 },
    /** Boss hit damage below doubled (user, 2026-12-18): getting hit should punish. */
    projectile: { speed: 260, damage: 30, radius: 7, lifetimeSeconds: 4 },
    /** Eruption: circles around the player that detonate when their middle has grown to the edge. */
    zones: { count: 5, radiusPx: 70, growSeconds: 1.2, damage: 40, spreadPx: 260, aheadPx: 220, behindPx: 150 },
    /** Shatter Lines: parallel lines through the player; safe gaps of gapPx − widthPx (106 px). */
    lines: { count: 8, gapPx: 150, widthPx: 44, lengthPx: 1800, growSeconds: 1.2, damage: 50 },
    /** Orb Tide: rows of orbs across the whole map from one side; gaps of spacing − 2 × radius (96 px). */
    tide: { rows: 2, rowGapPx: 140, spacingPx: 120, speed: 150, damage: 30, warningSeconds: 1.2, orbRadius: 12 },
    /**
     * Void Orb (map 5+): one ball 3× a boss shot, more than twice as fast. It follows you through
     * the cast and locks its aim for the last moment.
     */
    orb: { castSeconds: 1, aimLockSeconds: 0.25, speed: 600, damage: 50, radius: 22, lifetimeSeconds: 2.5 },
    /** Pylon Grid (map 5+): lethal beams between neighbouring pylons after the warning. */
    pylons: { spacingPx: 260, beamWidthPx: 40, warningSeconds: 5, damage: 9999 },
    /** While the pylons stand the boss rushes: about 3 attacks before the beams fire (user, 2026-12-23). */
    pylonRush: { attackEverySeconds: 0.4, recoverSeconds: 0.3 },
    /** The pylons' sparks: how far they reach, and how often they pulse (faster at the end). */
    pylonSparks: { reachPx: 60, everySeconds: 1, hurryEverySeconds: 0.4, hurrySeconds: 2 },
  },
  spawning: {
    /** Old Very high spawn frequency (×1.6) folded in: was 1.4 → 1.1 s. */
    startIntervalSeconds: 0.875,
    minIntervalSeconds: 0.6875,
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
    /** Hot Feet: each touch attack that hits you takes this off the dash cooldown (2.5 s). */
    hotFeetSecondsPerHit: 0.5,
    biggerBangDamagePerPoint: 0.1,
    hotterFlamesDamagePerPoint: 0.1,
    /** Thick Skin: every hit on you does this share less per point (user, 2026-12-26). */
    thickSkinReductionPerPoint: 0.05,
    overchargeMultiplier: 2,
    /** Rapid Fire: the auto-attack interval shrinks this share per point. */
    rapidFireIntervalPerPoint: 0.08,
    /** Wide Wave: Blast Wave reach per point; the ring still takes the same time to get there. */
    wideWaveRadiusPerPoint: 20,
  },
  /** Burning ground (SPEC.md §6.2): enemies in any patch take its damage once per tick. */
  burningGround: { tickSeconds: 0.5 },
  /**
   * Scorched Earth talent (SPEC.md §6.2, user 2026-12-22; was Fire Trail, Ember Field and Living Bomb):
   * - trail: the dash drops a patch of fire every frame along its path.
   * - embers: the ground Blast Wave covered burns, out to this share of the wave's reach.
   * - lava: Pyroblast drops circles of lava all along its path, one every `spacingPx` from the
   *   moment it leaves his hand, each the size of the orb (16 × 5).
   */
  scorchedEarth: {
    trail: { lifetimeSeconds: 2, damage: 16, radiusPx: 22 },
    embers: { lifetimeSeconds: 2, damage: 16, radiusFraction: 0.8 },
    lava: { lifetimeSeconds: 2, damage: 16, radiusPx: 80, spacingPx: 80 },
  },
  /** Combustion talent: a monster that dies may explode here after a short delay; blasts can chain. */
  combustion: { chancePerPoint: 0.1, radiusPx: 60, damage: 32, delaySeconds: 0.15 },
  /** Ricochet talent: a killing fireball flies on to the nearest other enemy this close. */
  ricochet: { rangePx: 300 },
  /** Talent ability on R: falls on the thickest crowd in range, then the ground burns. */
  meteor: {
    cooldownSeconds: 20,
    rangePx: 550,
    radiusPx: 120,
    damage: 128,
    fallSeconds: 0.6,
    burnSeconds: 2,
    burnDamage: 16,
  },
  /** Meteor Shower talent: smaller meteors on the next-thickest crowds, falling just after the first. */
  meteorShower: { extraMeteors: 2, radiusPx: 80, damage: 64, staggerSeconds: 0.15 },
  /** Talent ability on V: a totem that pulses weaker Blast Waves around itself (user, 2026-12-26). */
  fireTotem: {
    cooldownSeconds: 25,
    lifetimeSeconds: 10,
    pulseEverySeconds: 2,
    /** The first pulse comes once it has grown out of the ground. */
    firstPulseSeconds: 0.2,
    /** Share of Blast Wave's damage. */
    damageFraction: 0.5,
    /** How far beside the mage it's planted, on the side he faces. */
    besidePx: 40,
  },
  /** Ignite talent: Great Fireball and Pyroblast hits burn on for this share of their damage (user, 2026-12-26). */
  ignite: { damageFraction: 0.4, seconds: 10, tickSeconds: 1 },
  /** Backdraft talent: Blast Wave sucks enemies to its middle, from inside the circle of ground it burns (`scorchedEarth.embers`; user, 2026-12-26). */
  backdraft: {
    seconds: 2,
    /** Replaces their own walking. Faster than any monster. */
    monsterSpeed: 280,
    /** Bosses are heavier. Never while they charge or wind one up. */
    bossSpeed: 150,
    slowWithinPx: 40,
  },
  fireWard: {
    /** The gold ring shown around the mage while Fire Ward makes him untouchable. */
    ringRadiusPx: 30,
  },
  /** Spell casting (SPEC.md §5): shared cooldown so cast animations never overlap, and release timings. */
  casting: {
    globalCooldownSeconds: 0.5,
    /** The Great Fireball leaves the hand on the throw frame, this long after the key press. */
    greatFireballReleaseSeconds: 0.15,
    /** The Blast Wave ring spawns once the fire is out at his feet. */
    blastWaveReleaseSeconds: 0.25,
    /** A spell press blocked only by the global cooldown (or, for Pyroblast, by moving) waits this long. */
    castPressBufferSeconds: 0.2,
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
    damage: 64,
    cooldownSeconds: 15,
  },
  /**
   * Start-screen difficulty (SPEC.md §9). Each setting picks one step from its list;
   * index 2 is Normal. Spawn frequency multiplies the spawn rate.
   */
  difficulty: {
    steps: ['Very low', 'Low', 'Normal', 'High', 'Very high'],
    /** Around the rebased Normal (SPEC.md §9, 2026-12-17; Normal was the old Very high). */
    monsterAmount: [0.5, 0.75, 1, 1.25, 1.5],
    spawnFrequency: [0.5, 0.75, 1, 1.25, 1.5],
    monsterHp: [0.5, 0.75, 1, 1.25, 1.5],
    /** XP multiplier = (amount × frequency × HP) ^ exponent, clamped. */
    xpExponent: 0.5,
    xpMultiplierMin: 0.25,
    xpMultiplierMax: 3,
  },
  /** Milestones (SPEC.md §6.3): the perks at levels 10 and 20 (user, 2026-12-23). */
  milestones: {
    warmStartShield: 25,
    /** Ready at the start of a run. */
    shieldPotion: { shield: 50, cooldownSeconds: 120, chestCutSeconds: 30 },
  },
  progression: {
    maxLevel: 30,
    xpCurveBase: 50,
    xpCurveExponent: 1.6,
    xpKeptOnLoss: 0.5,
  },
  /**
   * Procedural motion over the art (src/logic/motion.ts): how each monster walks. Only the drawing
   * moves; hitboxes stay put. hopPx is screen px, rockRad radians, squash/breathe 0–1.
   */
  motion: {
    styles: {
      /** Shambles: slow heavy steps, big waddle. */
      ghoul: { stridesPerSecond: 3, hopPx: 2, squash: 0.08, rockRad: 0.16, breathe: 0.04, breatheHz: 0.8 },
      /** Skitters in quick little hops. */
      imp: { stridesPerSecond: 9, hopPx: 4, squash: 0.14, rockRad: 0.08, breathe: 0.05, breatheHz: 2 },
      /** Stomps: few steps, a hard squash on every landing. */
      brute: { stridesPerSecond: 2.2, hopPx: 3, squash: 0.12, rockRad: 0.07, breathe: 0.035, breatheHz: 0.6 },
      /** Sways like a plant on a stalk. */
      spitter: { stridesPerSecond: 2.4, hopPx: 1, squash: 0.06, rockRad: 0.14, breathe: 0.06, breatheHz: 0.9 },
      /** Wobbles like a water balloon. */
      bloater: { stridesPerSecond: 2, hopPx: 1, squash: 0.16, rockRad: 0.05, breathe: 0.08, breatheHz: 0.7 },
      /** Stiff ice: small hops, hardly bends. */
      shardling: { stridesPerSecond: 2.6, hopPx: 2, squash: 0.03, rockRad: 0.1, breathe: 0.02, breatheHz: 0.5 },
      /** Tumbles. */
      shard: { stridesPerSecond: 6, hopPx: 2, squash: 0.05, rockRad: 0, breathe: 0.02, breatheHz: 1, spinRadPerSecond: 9 },
      /** Bounces like a ball. */
      bombling: { stridesPerSecond: 7, hopPx: 5, squash: 0.2, rockRad: 0.05, breathe: 0.05, breatheHz: 1.5 },
    },
    /**
     * Base walks for bosses. Each boss picks one in src/config/maps.ts (`gait`) and tweaks it,
     * so every boss moves its own way. Floaters bob `hopPx` at `breatheHz` instead of stepping.
     */
    bossGaits: {
      /** Few heavy steps, a hard squash on each. */
      stomp: { stridesPerSecond: 1.8, hopPx: 4, squash: 0.14, rockRad: 0.04, breathe: 0.03, breatheHz: 0.4 },
      /** Upright and stately, a swagger from side to side. */
      march: { stridesPerSecond: 2, hopPx: 2, squash: 0.06, rockRad: 0.09, breathe: 0.03, breatheHz: 0.4 },
      /** Low and quick, hardly lifts off the ground. */
      prowl: { stridesPerSecond: 4, hopPx: 1, squash: 0.05, rockRad: 0.04, breathe: 0.03, breatheHz: 1 },
      /** Heavy body rolling side to side. */
      waddle: { stridesPerSecond: 2, hopPx: 1, squash: 0.14, rockRad: 0.14, breathe: 0.07, breatheHz: 0.6 },
      /** Hovers. */
      float: { stridesPerSecond: 1.5, hopPx: 5, squash: 0, rockRad: 0.06, breathe: 0.04, breatheHz: 0.5, float: true },
    },
    /** Squash on taking a hit (bosses use half). */
    hit: { squash: 0.22, seconds: 0.12 },
    /** A boss winding up crouches by this much and shakes. */
    windupCrouch: 0.12,
    windupTremble: { px: 2, hz: 22 },
    /** A charging boss stretches along its path and leans in. */
    chargeStretch: 0.18,
    chargeLeanRad: 0.18,
    /** A lit Bombling shakes and swells before it blows. */
    fuseTremble: { px: 2, hz: 30 },
    fuseSwell: 0.15,
  },
} as const;
