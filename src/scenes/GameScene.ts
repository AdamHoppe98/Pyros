import Phaser from 'phaser';
import { MAPS, type MapDef } from '../config/maps';
import { TUNING } from '../config/tuning';
import { TEST_MODE } from '../config/testMode';
import { GameEvent } from '../events';
import { edgeIndicator, openChest, pickChestPoint } from '../logic/chests';
import { cooldownProgress, isReady, spellBoxProgress } from '../logic/cooldown';
import { resolveDifficulty, type ResolvedDifficulty } from '../logic/difficulty';
import { addShield, applyDamage, healBy, isDead, shieldBarRatio, type Vitals } from '../logic/health';
import { addPatch, expirePatches, flameSpots, groundDamageAt, scorchStrips, type GroundPatch } from '../logic/burningGround';
import { bossKilled, bossSpawned, createRun, playerDied, playerQuit, tick, type RunState } from '../logic/runClock';
import { pickSpawnPointAhead } from '../logic/spawnAhead';
import { pickSpawnPoint, spawnIntervalAt, takeWhole, viewAround } from '../logic/spawning';
import { dashProgress, fullDash, hurryDash, rechargeDash, spendDash, type DashState } from '../logic/dash';
import { milestoneEffects, type MilestoneEffects } from '../logic/milestones';
import { handPoint } from '../logic/hand';
import { DEFAULT_BINDINGS, keyLabel, type Action, type KeyBindings } from '../logic/keybinds';
import { nextMapAfter, unlockAfterWin } from '../logic/maps';
import { isInZone, placeZones, zoneProgress, type Zone } from '../logic/zones';
import { isOnLine, lineProgress, placeLines, type IceLine } from '../logic/lines';
import { pickSide, tideOrbs, type Side, type TideRules } from '../logic/tide';
import { createGrid, isOnBeam, sparkPulse, type PylonGrid } from '../logic/pylons';
import { bomblingFuse, hpScaleAt, pickMonsterType, shatterPoints, spitterVelocity, type MonsterType } from '../logic/monsters';
import { levelInfo, xpKept } from '../logic/progression';
import { loadSave, loadTestMap, loadTestTalents, writeSave, writeTestMap } from '../logic/save';
import { quickWaveCutSeconds, talentEffects, type TalentEffects } from '../logic/talents';
import { castProgress, judgePress, pressExpired, startCast, stepCast, type Cast, type PressChecks } from '../logic/cast';
import { pullVelocity } from '../logic/pull';
import { burnIgnites, ignite } from '../logic/ignite';
import { densestSpot, findNearest, moreSpots, pickTarget } from '../logic/targeting';
import { crossedThresholds } from '../logic/thresholds';
import { Boss } from './Boss';
import { formatTime } from './format';
import { Hud } from './Hud';
import { Monster } from './Monster';
import { Projectile } from './Projectile';
import type { RunSummary } from './ResultsScene';
import { browserStore } from './storage';
import { textureKeys } from '../config/art';
import { MAP_DECORATIONS } from '../art/sprites';
import { centerCircle, playArt } from './body';
import { COLOR, textStyle } from './ui/theme';
import { bossTexture, ChestTex, groundTexture, monsterTexture, Tex } from './textures';

/** The spell keys; they share the global cooldown and the press buffer. */
const SPELLS = ['greatFireball', 'pyroblast', 'blastWave', 'meteor', 'fireTotem'] as const;
type Spell = (typeof SPELLS)[number];

/** A ring of fire while it's spreading: yours, or a weaker one from the Fire Totem. */
interface Wave {
  x: number;
  y: number;
  startedAt: number;
  damage: number;
  hit: Set<object>;
  ring: Phaser.GameObjects.Sprite;
  /** Your own Blast Wave: only that one works with Quick Wave and Scorched Earth. */
  own: boolean;
  /** Quick Wave: cooldown it has taken off so far. */
  cutSeconds: number;
}

/** The arrow keys always move; every other key comes from the player's bindings (SPEC.md §8, Controls). */
type Keys = Record<'arrowUp' | 'arrowDown' | 'arrowLeft' | 'arrowRight' | Action, Phaser.Input.Keyboard.Key>;

/**
 * Just below the mage's feet. He's 48 px tall and centred on his hitbox (art files have empty
 * room around him for throws and the dash, so the frame's edge isn't where his feet are).
 */
/**
 * Burning ground's look: small flames scattered over dark, scorched ground. Both lie under the monsters
 * and the boss warnings, so neither gets hidden. `baseY` is where the flame touches the ground.
 */
const GROUND_FIRE = { spacingPx: 36, flameAlpha: 0.85, fadeSeconds: 0.4, scorchColor: 0x2a0e04, scorchAlpha: 0.38, pixel: 4, raggedPx: 10, scorchDepth: -2, flameDepth: -1, mapDepth: -3, baseY: 0.75, embers: 0.06 };
const HP_BAR = { width: 40, height: 5, offsetY: 27 };
/** Decorations scattered on each map's ground. */
const DECORATION_COUNT = 260;
/** How far inside the screen edge the chest arrows sit. */
const CHEST_ARROW_MARGIN = 28;
/** Chest arrows sit halfway between the mage and the screen edge, where they're easy to notice (user, 2026-12-16). */
const CHEST_ARROW_REACH = 0.5;
/** Monsters in one spawn appear this close together. */
const PACK_SPREAD_PX = 40;
/**
 * Pylon Grid's look. Pylons stand over the monsters but under the boss and the mage; `baseY` is the
 * part of the art that sits on the grid point. They rise in, and the beams fade after the flash.
 */
const PYLON_LOOK = { depth: 2, baseY: 0.6, riseSeconds: 0.35, beamFadeSeconds: 0.35, edge: 0x8a2be2, core: 0xf4e0ff, spark: 0xd08aff };
/**
 * Pyroblast's fire trail, as wide as its orb: ember size and life, and how many a frame,
 * spread over the orb. Fainter than the small trail: this many big embers on top of each other burn out to white.
 */
const PYRO_TRAIL = { scale: 2.4 * TUNING.pyroblast.sizeMultiplier * 0.7, lifespanMs: 900, alpha: 0.4, perFrame: 2, spreadPx: 8 };
/** Embers a second from a small enemy, doubled by its first ignite; more ignites and bigger enemies shed more. */
const IGNITE_EMBERS = 5;
/** Pause between the run ending and the results screen. */
const END_DELAY_MS = 1500;

export class GameScene extends Phaser.Scene {
  private player!: Phaser.Physics.Arcade.Sprite;
  private vitals!: Vitals;
  private monsters!: Phaser.Physics.Arcade.Group;
  private bosses!: Phaser.Physics.Arcade.Group;
  private fireballs!: Phaser.Physics.Arcade.Group;
  private enemyShots!: Phaser.Physics.Arcade.Group;
  private greatFireballs!: Phaser.Physics.Arcade.Group;
  private chests!: Phaser.Physics.Arcade.Group;
  /** The gold glow and pinging ring under each chest on the map. */
  private chestGlows = new Map<Phaser.GameObjects.GameObject, Phaser.GameObjects.Container>();
  private keys!: Keys;
  private bindings: KeyBindings = DEFAULT_BINDINGS;
  private hpBar!: Phaser.GameObjects.Graphics;
  private telegraphs!: Phaser.GameObjects.Graphics;
  private hud!: Hud;
  /** Fire trails behind fireballs, and sparks on impacts (shared emitters, fed each frame). */
  private fireTrail!: Phaser.GameObjects.Particles.ParticleEmitter;
  private greatTrail!: Phaser.GameObjects.Particles.ParticleEmitter;
  private pyroTrail!: Phaser.GameObjects.Particles.ParticleEmitter;
  private sparks!: Phaser.GameObjects.Particles.ParticleEmitter;
  /** Rising embers on ignited enemies, drawn over them (bosses too). */
  private igniteEmbers!: Phaser.GameObjects.Particles.ParticleEmitter;
  /** Warm light around the mage, so he stays easy to find in a crowd. */
  private wardRing!: Phaser.GameObjects.Arc;
  private playerGlow!: Phaser.GameObjects.Container;

  // Run state. Set in create() because scene.start() reuses this instance.
  private run!: RunState;
  private difficulty!: ResolvedDifficulty;
  private mapIndex = 0;
  private map!: MapDef;
  /** Danger circles waiting to detonate: Eruption attacks and bloater bursts. */
  private zones: Zone[] = [];
  /** Orb Tides whose screen-edge warning is showing; the orbs come at `fireAt` (scene ms). */
  private tides: { side: Side; fireAt: number; rules: TideRules }[] = [];
  /** Shatter Lines waiting to burst. */
  private lines: IceLine[] = [];
  /** The Pylon Grid standing on the map (at most one), its pylon sprites, and when its beams fired. */
  private pylons: PylonGrid | null = null;
  private pylonPool!: Phaser.GameObjects.Group;
  private beamGfx!: Phaser.GameObjects.Graphics;
  /** The Void Orb growing in front of the boss while it's cast. */
  private orbCharge!: Phaser.GameObjects.Sprite;
  private iceSparks!: Phaser.GameObjects.Particles.ParticleEmitter;
  private tideWarnings!: Phaser.GameObjects.Graphics;
  private talents!: TalentEffects;
  private lastBlastWaveAt = 0;
  /** The rings of fire spreading now. */
  private waves: Wave[] = [];
  /** When Burning Skin last hurt each monster or boss. */
  private burnedAt = new WeakMap<object, number>();
  /** When each monster or boss last attacked you by touch (ms): every enemy has its own cooldown. */
  private touchedAt = new WeakMap<object, number>();
  /** Burning ground (Scorched Earth, Meteor), and when each enemy last burned. */
  private ground: GroundPatch[] = [];
  private groundBurnedAt = new WeakMap<object, number>();
  private groundGfx!: Phaser.GameObjects.Graphics;
  /** Flame sprites on burning ground, reused; the ones burning now are in `flames` by grid cell. */
  private flamePool!: Phaser.GameObjects.Group;
  private flames = new Map<string, { sprite: Phaser.GameObjects.Sprite; until: number }>();
  private lastMeteorAt = 0;
  private lastFireTotemAt = 0;
  /** The Fire Totem standing on the map (at most one); times in scene ms. */
  private totem: { sprite: Phaser.GameObjects.Sprite; until: number; nextPulseAt: number } | null = null;
  /** Backdraft: the circle on the ground whose enemies are being sucked to its middle, until when (ms). */
  private pull: { x: number; y: number; radiusPx: number; until: number } | null = null;
  private spawnTimer = 0;
  /** Fraction of a monster carried between spawns (difficulty can ask for 0.5 or 1.5 per spawn). */
  private spawnCarry = 0;
  private nextChestAt = 0;
  private fireTimer = 0;
  private dash!: DashState;
  /** Dash pressed during a dash (Double Dash): the next one starts when this one ends. */
  private dashQueued = false;
  /** Perks from levels 10 and 20. Test mode has them all. */
  private milestones!: MilestoneEffects;
  private lastPotionAt = 0;
  private dashUntil = 0;
  private lastGreatFireballAt = 0;
  /** When the last spell (Q, E, F) was cast: the global cooldown runs from here. */
  private lastCastAt = 0;
  private lastPyroblastAt = 0;
  /** A spell with a cast time being charged (Pyroblast); times in seconds. */
  private cast: Cast | null = null;
  /** A spell press that waits for the global cooldown (or, for Pyroblast, to stand still); `until` in ms. */
  private queuedPress: { spell: Spell; until: number } | null = null;
  /** Did the player press a move key this frame? Moving cancels a cast. */
  private moving = false;
  /** A cast or dash animation owns the mage's sprite until this time (ms). */
  private actionUntil = 0;
  private facing = new Phaser.Math.Vector2(1, 0);
  private kills = 0;
  /** XP earned this run, before the loss penalty. */
  private runXp = 0;
  private level = 1;
  private ended = false;

  constructor() {
    super('Game');
  }

  create(): void {
    this.run = createRun(TUNING.run);
    this.spawnTimer = 0;
    this.spawnCarry = 0;
    this.nextChestAt = TUNING.chests.firstAtSeconds;
    this.chestGlows.clear();
    this.fireTimer = 0;
    this.dashQueued = false;
    this.lastPotionAt = -Infinity;
    this.dashUntil = 0;
    this.lastGreatFireballAt = -Infinity;
    this.lastCastAt = -Infinity;
    this.lastPyroblastAt = -Infinity;
    this.cast = null;
    this.queuedPress = null;
    this.moving = false;
    this.actionUntil = 0;
    this.lastBlastWaveAt = -Infinity;
    this.waves = [];
    this.burnedAt = new WeakMap();
    this.touchedAt = new WeakMap();
    this.ground = [];
    this.groundBurnedAt = new WeakMap();
    this.lastMeteorAt = -Infinity;
    this.lastFireTotemAt = -Infinity;
    this.totem = null;
    this.pull = null;
    this.facing = new Phaser.Math.Vector2(1, 0);
    this.kills = 0;
    this.runXp = 0;
    const save = loadSave(browserStore());
    this.bindings = save.keys;
    this.level = levelInfo(save.totalXp).level;
    this.difficulty = resolveDifficulty(save.difficulty);
    // Test mode can play any map (chosen on the start screen, stored apart from the save).
    this.mapIndex = TEST_MODE ? loadTestMap(browserStore()) : save.selectedMap;
    this.map = MAPS[this.mapIndex] ?? MAPS[0]!;
    this.zones = [];
    this.tides = [];
    this.lines = [];
    this.pylons = null;
    // Test mode plays its own build (see TalentScene).
    this.talents = talentEffects(TEST_MODE ? loadTestTalents(browserStore()) : save.talents);
    this.milestones = milestoneEffects(TEST_MODE ? TUNING.progression.maxLevel : this.level);
    this.dash = fullDash(TUNING.dash.charges);
    this.ended = false;

    const { width, height } = TUNING.world;
    this.physics.world.setBounds(0, 0, width, height);
    this.add.tileSprite(0, 0, width, height, groundTexture(this.mapIndex)).setOrigin(0).setDepth(GROUND_FIRE.mapDepth);
    this.scatterDecorations();
    this.add.graphics().lineStyle(6, 0xff5a00, 0.8).strokeRect(0, 0, width, height);
    this.telegraphs = this.add.graphics().setDepth(1);
    // Above monsters and bosses, below the HUD: the edge warning must be seen.
    this.tideWarnings = this.add.graphics().setDepth(50);

    this.beamGfx = this.add.graphics().setDepth(PYLON_LOOK.depth);
    this.pylonPool = this.add.group({ classType: Phaser.GameObjects.Sprite });
    this.orbCharge = this.add.sprite(0, 0, Tex.VoidOrb).setDepth(12).setVisible(false);
    playArt(this.orbCharge, 'fx');

    this.player = this.physics.add.sprite(width / 2, height / 2, Tex.Player).setDepth(10);
    playArt(this.player, 'idle');
    this.playerGlow = this.add
      .container(this.player.x, this.player.y, [
        this.add.circle(0, 0, 44, 0xff7a1a, 0.08),
        this.add.circle(0, 0, 28, 0xffa040, 0.12),
      ])
      .setDepth(9)
      .setBlendMode(Phaser.BlendModes.ADD);
    // After physics has moved the player, so the glow never trails behind (e.g. while dashing).
    // Fire Ward: a gold ring around the mage while a Pyroblast cast makes him untouchable.
    this.wardRing = this.add.circle(this.player.x, this.player.y, TUNING.fireWard.ringRadiusPx)
      .setStrokeStyle(3, 0xffc23d, 0.9).setFillStyle(0xffc23d, 0.12).setDepth(11).setVisible(false);
    const syncGlow = () => {
      this.playerGlow.setPosition(this.player.x, this.player.y);
      this.wardRing.setPosition(this.player.x, this.player.y).setVisible(this.isWarded());
    };
    this.events.on(Phaser.Scenes.Events.POST_UPDATE, syncGlow);
    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => this.events.off(Phaser.Scenes.Events.POST_UPDATE, syncGlow));
    centerCircle(this.player, TUNING.player.radius);
    this.player.setCollideWorldBounds(true);
    this.vitals = addShield({ hp: this.talents.maxHp, maxHp: this.talents.maxHp, shield: 0 }, this.milestones.startShield); // Warm Start

    this.monsters = this.physics.add.group({ classType: Monster, maxSize: TUNING.spawning.maxAlive });
    this.bosses = this.physics.add.group({ classType: Boss, maxSize: 1 });
    this.fireballs = this.physics.add.group({ classType: Projectile, maxSize: 100 });
    // Room for a 3-row Orb Tide (about 150 orbs) on top of volleys and spitter shots.
    this.enemyShots = this.physics.add.group({ classType: Projectile, maxSize: 400 });
    this.greatFireballs = this.physics.add.group({ classType: Projectile, maxSize: 5 });
    // Timed chests plus one per boss.
    this.chests = this.physics.add.group({ maxSize: TUNING.chests.maxOnMap + this.map.bosses.length, allowGravity: false, immovable: true });

    this.physics.add.collider(this.monsters, this.monsters); // keeps monsters from stacking into one blob
    this.physics.add.overlap(
      this.fireballs,
      this.monsters,
      (f, m) => this.onFireballHitMonster(f as Projectile, m as Monster),
      (f, m) => !(f as Projectile).piercesMonsters && !(m as Monster).isLit,
    );
    this.physics.add.overlap(this.fireballs, this.bosses, (f, b) => this.onFireballHitBoss(f as Projectile, b as Boss));
    // Great Fireballs fly through everything and hit each target once.
    this.physics.add.overlap(this.greatFireballs, this.monsters, (g, m) => {
      if (!(g as Projectile).firstHit(m)) return;
      this.greatFireballImpact(g as Projectile, (m as Monster).x, (m as Monster).y);
      this.orbHit(m as Monster, (g as Projectile).hitDamage());
    }, (_g, m) => !(m as Monster).isLit);
    this.physics.add.overlap(this.greatFireballs, this.bosses, (g, b) => {
      if (!(g as Projectile).firstHit(b)) return;
      this.greatFireballImpact(g as Projectile, (g as Projectile).x, (g as Projectile).y);
      this.orbHit(b as Boss, (g as Projectile).hitDamage());
    });
    this.physics.add.overlap(this.player, this.monsters, (_p, m) => {
      this.burn(m as Monster);
      if ((m as Monster).contactDamage > 0) this.touchAttack(m as Monster, (m as Monster).contactDamage);
    });
    this.physics.add.overlap(this.player, this.bosses, (_p, b) => {
      const boss = b as Boss;
      this.burn(boss);
      if (!boss.isCharging()) this.touchAttack(boss, boss.def.contactDamage);
      // A charge lands even right after this boss touched you, but only once.
      else if (!boss.chargeHasHit) boss.chargeHasHit = this.touchAttack(boss, TUNING.bossAttacks.chargeDamage, { ignoreCooldown: true });
    });
    this.physics.add.overlap(this.player, this.enemyShots, (_p, s) => this.onBossShotHit(s as Projectile));
    this.physics.add.overlap(this.player, this.chests, (_p, c) => this.onChestOpened(c as Phaser.Physics.Arcade.Sprite));

    // No camera bounds: the mage stays in the middle of the screen, even at the map edge (SPEC.md §7).
    this.cameras.main.startFollow(this.player, true, 0.15, 0.15);

    this.keys = this.input.keyboard!.addKeys({
      arrowUp: 'UP', arrowDown: 'DOWN', arrowLeft: 'LEFT', arrowRight: 'RIGHT', ...this.bindings,
    }) as Keys;
    // Events, not polling: a tap shorter than one frame never shows up in JustDown.
    this.keys.dash.on('down', () => this.tryDash(this.time.now));
    for (const spell of SPELLS) this.keys[spell].on('down', () => this.pressSpell(spell, this.time.now));
    this.keys.shieldPotion.on('down', () => this.drinkShieldPotion(this.time.now));
    this.input.keyboard!.on('keydown-ESC', () => this.pauseRun());

    // The Pause overlay asks us to quit. Scene events outlive a restart, so remove it on shutdown.
    this.events.on('quit-run', this.quitRun, this);
    this.events.once('shutdown', () => this.events.off('quit-run', this.quitRun, this));

    this.hpBar = this.add.graphics().setDepth(11);
    this.groundGfx = this.add.graphics().setDepth(GROUND_FIRE.scorchDepth);
    this.flamePool = this.add.group({ classType: Phaser.GameObjects.Sprite });
    this.flames.clear();
    this.createFireEffects();
    this.hud = new Hud(this);
  }

  update(time: number, delta: number): void {
    if (this.ended) return;
    const dt = delta / 1000;

    const ticked = tick(this.run, dt);
    this.run = ticked.run;
    if (ticked.spawnBoss) this.spawnBoss();

    this.movePlayer(time);
    this.updateQueuedPress(time);
    this.updateCast(time);
    this.chasePlayer();
    this.updateBoss(dt, time);
    this.updateBackdraft(time);
    this.spitterShots(time);
    this.updateZones(time);
    this.updateLines(time);
    this.updateTides(time);
    this.updatePylons(time);
    this.updateBomblings(time);
    this.spawnMonsters(dt);
    this.spawnTimedChest();
    this.autoFire(dt, time);
    this.updateFireTotem(time);
    this.expireProjectiles(time);
    this.emitTrails();
    this.updateBlastWaves(time);
    this.updateBurningGround(time);
    this.updateIgnites(dt);

    this.drawHpBar();
    this.updateHud(time);

    if (this.run.outcome !== 'running') this.endRun();
  }

  // ── Player ────────────────────────────────────────────────────────────

  /** The move keys held right now, as a unit vector (zero when standing still). */
  private moveInput(): Phaser.Math.Vector2 {
    const k = this.keys;
    return new Phaser.Math.Vector2(
      Number(k.arrowRight.isDown || k.right.isDown) - Number(k.arrowLeft.isDown || k.left.isDown),
      Number(k.arrowDown.isDown || k.down.isDown) - Number(k.arrowUp.isDown || k.up.isDown),
    ).normalize();
  }

  private movePlayer(now: number): void {
    const input = this.moveInput();
    if (input.lengthSq() > 0) this.facing = input.clone();
    this.moving = input.lengthSq() > 0;

    this.dash = rechargeDash(this.dash, now / 1000, TUNING.dash.charges, TUNING.dash.cooldownSeconds);
    if (this.isDashing(now)) return; // dash velocity holds until it ends
    if (this.dashQueued) {
      this.tryDash(now);
      return;
    }

    this.player.setVelocity(input.x * TUNING.player.speed, input.y * TUNING.player.speed);
    // Walk or idle, facing the way he moves (the art faces right), unless a cast or dash is playing.
    if (now < this.actionUntil) return;
    playArt(this.player, input.lengthSq() > 0 ? 'walk' : 'idle');
    if (input.x !== 0) this.player.setFlipX(input.x < 0);
  }

  private tryDash(now: number): void {
    const { speed, durationSeconds, cooldownSeconds, charges: max } = TUNING.dash;
    this.dash = rechargeDash(this.dash, now / 1000, max, cooldownSeconds);
    if (this.isDashing(now)) {
      this.dashQueued = this.dash.charges > 0; // don't cut this dash short, go on right after it
      return;
    }
    this.dashQueued = false;
    const spent = spendDash(this.dash, now / 1000, max);
    if (this.ended || !spent) return;
    this.cancelCast(); // the dash always works, so you can dodge out of a cast
    this.queuedPress = null; // and it drops a waiting spell press
    this.dash = spent;
    this.dashUntil = now + durationSeconds * 1000;
    this.player.setVelocity(this.facing.x * speed, this.facing.y * speed);
    this.leaveAfterimage();
    // Lean then stretch out: the animation plays as the dash moves, with no delay before it.
    if (this.facing.x !== 0) this.player.setFlipX(this.facing.x < 0);
    this.playAction('dash');
    if (this.talents.dashShield > 0) this.vitals = addShield(this.vitals, this.talents.dashShield); // Flame Guard
    this.events.emit(GameEvent.DashUsed);
  }

  /** Shield Potion (level 20 Milestone): works any time, also while casting or dashing. Not wasted on a full shield. */
  private drinkShieldPotion(now: number): void {
    const { shield, cooldownSeconds } = TUNING.milestones.shieldPotion;
    if (this.ended || !this.milestones.shieldPotion || !isReady(now / 1000, this.lastPotionAt / 1000, cooldownSeconds)) return;
    const next = addShield(this.vitals, shield);
    const gained = Math.round(next.shield - this.vitals.shield);
    if (gained <= 0) return;
    this.vitals = next;
    this.lastPotionAt = now;
    const { x, y } = this.player;
    const ring = this.add.circle(x, y, 24).setStrokeStyle(4, 0x7fd8ff, 1).setDepth(12);
    this.tweens.add({ targets: ring, scale: 2.2, alpha: 0, duration: 450, ease: 'Quad.Out', onComplete: () => ring.destroy() });
    this.floatText(x, y - 34, `+${gained} shield`, COLOR.shield);
    this.events.emit(GameEvent.ShieldPotionUsed);
  }

  /** A short text that rises and fades. */
  private floatText(x: number, y: number, message: string, color: string): void {
    const text = this.add.text(x, y, message, textStyle(18, color)).setOrigin(0.5).setDepth(20);
    this.tweens.add({ targets: text, y: text.y - 40, alpha: 0, duration: 1400, onComplete: () => text.destroy() });
  }

  private isDashing(now: number): boolean {
    return now < this.dashUntil;
  }

  /** Fire Ward: nothing hurts you while you cast Pyroblast (SPEC.md §6.2). */
  private isWarded(): boolean {
    return this.talents.fireWard && this.cast !== null;
  }

  private leaveAfterimage(): void {
    const ghost = this.add.image(this.player.x, this.player.y, Tex.Player).setDepth(9).setAlpha(0.6).setTint(0xff3b00);
    this.tweens.add({ targets: ghost, alpha: 0, scale: 1.4, duration: 300, onComplete: () => ghost.destroy() });
  }

  /**
   * A monster or boss touching you attacks at most once per touch-attack cooldown. The cooldown
   * belongs to that enemy alone: other enemies and other attacks can still hit you meanwhile.
   * Returns whether it landed.
   */
  private touchAttack(enemy: Monster | Boss, amount: number, opts: { ignoreCooldown?: boolean } = {}): boolean {
    const now = this.time.now;
    if (this.ended || this.isWarded()) return false;
    const last = this.touchedAt.get(enemy) ?? -Infinity;
    const ready = isReady(now / 1000, last / 1000, TUNING.player.touchAttackCooldownSeconds);
    if (!opts.ignoreCooldown && !ready) return false;
    // Hot Feet: being hit by touch brings the dash back sooner.
    if (ready) this.dash = hurryDash(this.dash, this.talents.dashCutPerTouchSeconds);
    this.touchedAt.set(enemy, now);
    this.damagePlayer(amount);
    return true;
  }

  /** Every hit lands, also during a dash, unless you're warded (Fire Ward). There is no shared invulnerability window. */
  private damagePlayer(amount: number): void {
    if (this.ended || this.isWarded()) return;
    this.vitals = applyDamage(this.vitals, amount);
    this.events.emit(GameEvent.PlayerHit);
    this.cameras.main.shake(80, 0.004);
    this.flash(this.player, 0xff4040, 100);
    if (isDead(this.vitals)) {
      this.run = playerDied(this.run);
      this.events.emit(GameEvent.PlayerDied);
    }
  }

  private onBossShotHit(shot: Projectile): void {
    if (!shot.active) return;
    shot.kill(); // Fire Ward absorbs the shot: it's gone, and damagePlayer deals nothing
    this.damagePlayer(shot.damage);
  }

  // ── Monsters ──────────────────────────────────────────────────────────

  private chasePlayer(): void {
    for (const m of this.activeMonsters()) {
      if (m.type === 'spitter') {
        const v = spitterVelocity(m, this.player, TUNING.spitter.keepDistancePx, m.speed);
        m.setVelocity(v.x, v.y);
      } else {
        // A lit Bombling keeps coming, a bit slower.
        this.physics.moveToObject(m, this.player, m.isLit ? m.speed * TUNING.bombling.litSpeedFactor : m.speed);
      }
      m.faceVelocity();
    }
  }

  /** Spitters fire a slow shot at you every few seconds. */
  private spitterShots(now: number): void {
    const { shotEverySeconds, shot: stats } = TUNING.spitter;
    for (const m of this.activeMonsters()) {
      if (m.type !== 'spitter' || now < m.nextShotAt) continue;
      m.nextShotAt = now + shotEverySeconds * 1000 * Phaser.Math.FloatBetween(0.85, 1.15);
      const shot = this.enemyShots.get() as Projectile | null;
      if (!shot) return;
      shot.setTexture(Tex.SpitterShot);
      shot.launch(m, Math.atan2(this.player.y - m.y, this.player.x - m.x), now, stats);
    }
  }

  /**
   * Bomblings (SPEC.md §4.6): close to you they light the fuse and keep chasing, a bit slower, in a
   * danger circle; then they blow up. The blast hurts you and other monsters. A lit one can't be killed.
   */
  private updateBomblings(now: number): void {
    const b = TUNING.bombling;
    for (const m of this.activeMonsters()) {
      if (m.type !== 'bombling' || !m.active) continue; // an earlier blast this frame may have killed it
      const wasLit = m.fuseEndsAt !== null;
      m.fuseEndsAt = bomblingFuse(m.fuseEndsAt, m, this.player, now, b);
      if (m.fuseEndsAt === null) continue;
      if (!wasLit) {
        playArt(m, 'fuse');
        this.events.emit(GameEvent.BomblingLit, m.x, m.y);
      }
      if (now < m.fuseEndsAt) {
        this.drawDangerCircle(m, b.blastRadiusPx, 1 - (m.fuseEndsAt - now) / (b.fuseSeconds * 1000));
        continue;
      }
      // It's gone without a kill, XP or heal: only killing it before it's lit earns those.
      const at = { x: m.x, y: m.y };
      m.kill();
      this.explosion(at.x, at.y, b.blastRadiusPx);
      this.sparks.explode(16, at.x, at.y);
      this.events.emit(GameEvent.BomblingExploded, at.x, at.y);
      for (const other of this.activeMonsters()) {
        const reach = b.blastRadiusPx + (other.body as Phaser.Physics.Arcade.Body).halfWidth;
        if (Phaser.Math.Distance.Between(at.x, at.y, other.x, other.y) <= reach) this.damageMonster(other, b.blastMonsterDamage);
      }
      const zone = { ...at, radius: b.blastRadiusPx, startAt: 0, detonateAt: now, damage: b.blastDamage };
      if (isInZone(zone, this.player, TUNING.player.radius)) this.damagePlayer(b.blastDamage);
    }
  }

  /** "A circle with a growing middle" always means: get out before it's full. */
  private drawDangerCircle(at: { x: number; y: number }, radius: number, progress: number): void {
    this.telegraphs.fillStyle(0xff2a2a, 0.12).fillCircle(at.x, at.y, radius);
    this.telegraphs.lineStyle(2, 0xff2a2a, 0.9).strokeCircle(at.x, at.y, radius);
    this.telegraphs.fillStyle(0xff5a00, 0.45).fillCircle(at.x, at.y, radius * progress);
  }

  /**
   * Danger circles: an inner circle grows to the edge, then the circle detonates and hurts
   * you if you're in it. Used by Eruption and by bloater bursts.
   */
  private updateZones(now: number): void {
    for (const z of this.zones) {
      this.drawDangerCircle(z, z.radius, zoneProgress(z, now));
      if (now < z.detonateAt) continue;
      this.explosion(z.x, z.y, z.radius);
      if (isInZone(z, this.player, TUNING.player.radius)) this.damagePlayer(z.damage);
    }
    this.zones = this.zones.filter((z) => now < z.detonateAt);
  }

  /**
   * Orb Tide (SPEC.md §4.6): the screen edge on the tide's side glows red with arrows, then a
   * wall of orbs enters just off-screen there and crosses the whole map. Orbs only hit the player.
   */
  private updateTides(now: number): void {
    this.tideWarnings.clear();
    const view = this.cameras.main.worldView;
    for (const tide of this.tides) {
      if (now < tide.fireAt) {
        this.drawTideWarning(tide.side, view, now);
        continue;
      }
      for (const o of tideOrbs(tide.side, this.physics.world.bounds, view, tide.rules, Math.random)) {
        const orb = this.enemyShots.get() as Projectile | null;
        if (!orb) break;
        orb.setTexture(Tex.TideOrb);
        orb.launch(o, o.angle, now, { speed: tide.rules.speed, damage: tide.rules.damage, radius: tide.rules.orbRadius, lifetimeSeconds: o.lifetimeSeconds });
      }
    }
    this.tides = this.tides.filter((t) => now < t.fireAt);
  }

  /** A pulsing red band along one edge of the view, with arrows pointing the way the tide moves. */
  private drawTideWarning(side: Side, view: Phaser.Geom.Rectangle, now: number): void {
    const g = this.tideWarnings;
    const band = 70;
    const pulse = 0.6 + 0.4 * Math.abs(Math.sin(now / 120));
    const horizontal = side === 'west' || side === 'east';
    // The band fades from the edge inwards.
    for (let i = 0; i < 7; i++) {
      const d = (i * band) / 7;
      const w = band / 7;
      g.fillStyle(0xff2a2a, 0.32 * pulse * (1 - i / 7));
      if (side === 'west') g.fillRect(view.x + d, view.y, w, view.height);
      if (side === 'east') g.fillRect(view.right - d - w, view.y, w, view.height);
      if (side === 'north') g.fillRect(view.x, view.y + d, view.width, w);
      if (side === 'south') g.fillRect(view.x, view.bottom - d - w, view.width, w);
    }
    // Arrows along the edge, pointing into the screen.
    const angle = side === 'west' ? 0 : side === 'east' ? Math.PI : side === 'north' ? Math.PI / 2 : -Math.PI / 2;
    const length = horizontal ? view.height : view.width;
    const inset = band / 2;
    g.fillStyle(0xffd0a0, 0.9 * pulse);
    for (let along = 90; along < length; along += 180) {
      const cx = horizontal ? (side === 'west' ? view.x + inset : view.right - inset) : view.x + along;
      const cy = horizontal ? view.y + along : side === 'north' ? view.y + inset : view.bottom - inset;
      const p = (a: number, r: number) => ({ x: cx + Math.cos(angle + a) * r, y: cy + Math.sin(angle + a) * r });
      const tip = p(0, 16);
      const left = p(2.5, 16);
      const right = p(-2.5, 16);
      g.fillTriangle(tip.x, tip.y, left.x, left.y, right.x, right.y);
    }
  }

  /**
   * Shatter Lines (SPEC.md §4.6): drawn like Eruption circles, a faint red band with a red edge
   * and an orange core widening from the middle line; then they burst into ice and hit you if
   * you're on one.
   */
  private updateLines(now: number): void {
    const V = Phaser.Math.Vector2;
    const band = (l: IceLine, half: number) => {
      const dx = l.x2 - l.x1;
      const dy = l.y2 - l.y1;
      const len = Math.hypot(dx, dy);
      const nx = (-dy / len) * half;
      const ny = (dx / len) * half;
      return [new V(l.x1 + nx, l.y1 + ny), new V(l.x2 + nx, l.y2 + ny), new V(l.x2 - nx, l.y2 - ny), new V(l.x1 - nx, l.y1 - ny)];
    };
    for (const l of this.lines) {
      const corners = band(l, l.halfWidth);
      this.telegraphs.fillStyle(0xff2a2a, 0.12).fillPoints(corners, true);
      this.telegraphs.lineStyle(2, 0xff2a2a, 0.9).strokePoints(corners, true);
      this.telegraphs.fillStyle(0xff5a00, 0.45).fillPoints(band(l, l.halfWidth * lineProgress(l, now)), true);
      if (now < l.detonateAt) continue;
      // Burst: ice splinters along the line.
      const len = Math.hypot(l.x2 - l.x1, l.y2 - l.y1);
      for (let d = 0; d <= len; d += 40) {
        const t = d / len;
        this.iceSparks.explode(3, l.x1 + (l.x2 - l.x1) * t, l.y1 + (l.y2 - l.y1) * t);
      }
      if (isOnLine(l, this.player, TUNING.player.radius)) this.damagePlayer(l.damage);
    }
    if (this.lines.some((l) => now >= l.detonateAt)) this.cameras.main.shake(120, 0.005);
    this.lines = this.lines.filter((l) => now < l.detonateAt);
  }

  /** Pylon Grid (SPEC.md §4.6): raise a pylon on every crossing of a new grid. */
  private raisePylons(boss: Boss, now: number): void {
    this.clearPylons();
    this.pylons = createGrid(this.physics.world.bounds, boss.pylonRules(), now);
    for (const x of this.pylons.xs) for (const y of this.pylons.ys) {
      const pylon = this.pylonPool.get(x, y, Tex.Pylon) as Phaser.GameObjects.Sprite;
      pylon.setActive(true).setVisible(true).setOrigin(0.5, PYLON_LOOK.baseY).setDepth(PYLON_LOOK.depth).setAlpha(1);
      playArt(pylon, 'fx');
    }
  }

  private clearPylons(): void {
    this.pylons = null;
    this.beamGfx.clear();
    for (const p of this.pylonPool.getChildren() as Phaser.GameObjects.Sprite[]) p.setActive(false).setVisible(false);
  }

  /**
   * Sparks reach out from every pylon until the beams fire: one flash that kills you if you stand
   * between two pylons (only Fire Ward saves you). Then the grid fades away.
   */
  private updatePylons(now: number): void {
    const grid = this.pylons;
    if (!grid) return;
    const g = this.beamGfx.clear();
    const look = PYLON_LOOK;
    const fade = 1 - (now - grid.fireAt) / (look.beamFadeSeconds * 1000);
    if (fade <= 0) {
      this.clearPylons();
      return;
    }
    const rise = Math.min(1, (now - grid.startAt) / (look.riseSeconds * 1000));
    for (const p of this.pylonPool.getChildren() as Phaser.GameObjects.Sprite[]) {
      if (p.active) p.setScale(1, rise).setAlpha(Math.min(1, fade));
    }

    // Only what's on screen is drawn; the grid covers the whole map.
    const view = this.playerView();
    const { spacingPx } = grid;
    const xs = grid.xs.filter((x) => x > view.x - spacingPx && x < view.x + view.width + spacingPx);
    const ys = grid.ys.filter((y) => y > view.y - spacingPx && y < view.y + view.height + spacingPx);

    if (now < grid.fireAt) {
      const sparks = TUNING.bossAttacks.pylonSparks;
      const pulse = sparkPulse(grid, now, sparks) * rise;
      const reach = sparks.reachPx * pulse;
      for (const x of xs) for (const y of ys) {
        for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]] as const) {
          // No spark where no beam will come: past the outermost pylons.
          const nx = dx === 0 || (dx > 0 ? x < grid.xs[grid.xs.length - 1]! : x > grid.xs[0]!);
          const ny = dy === 0 || (dy > 0 ? y < grid.ys[grid.ys.length - 1]! : y > grid.ys[0]!);
          if (!nx || !ny) continue;
          g.lineStyle(10, look.edge, 0.35 * pulse).lineBetween(x, y, x + dx * reach, y + dy * reach);
          g.lineStyle(4, look.spark, 0.95 * pulse).lineBetween(x, y, x + dx * reach, y + dy * reach);
        }
      }
      return;
    }

    // The beams, as wide as the part that kills.
    const beam = (width: number, color: number, alpha: number) => {
      g.lineStyle(width, color, alpha * fade);
      const [left, right] = [xs[0]!, xs[xs.length - 1]!];
      const [top, bottom] = [ys[0]!, ys[ys.length - 1]!];
      for (const x of xs) if (ys.length > 1) g.lineBetween(x, top, x, bottom);
      for (const y of ys) if (xs.length > 1) g.lineBetween(left, y, right, y);
    };
    beam(grid.halfWidth * 2, look.edge, 0.55);
    beam(grid.halfWidth, look.spark, 0.8);
    beam(grid.halfWidth * 0.5, look.core, 1);

    if (grid.damage > 0) {
      this.cameras.main.shake(200, 0.008);
      this.events.emit(GameEvent.PylonsFired);
      if (isOnBeam(grid, this.player, TUNING.player.radius)) this.damagePlayer(grid.damage);
      grid.damage = 0; // one flash: what's left is only the light fading
    }
  }

  private addZone(x: number, y: number, radius: number, delaySeconds: number, damage: number): void {
    const now = this.time.now;
    this.zones.push({ x, y, radius, startAt: now, detonateAt: now + delaySeconds * 1000, damage });
  }

  private spawnMonsters(dt: number): void {
    this.spawnTimer += dt;
    const interval = spawnIntervalAt(this.run.elapsed, TUNING.spawning) / (this.difficulty.spawnFrequency * this.map.spawnRate);
    while (this.spawnTimer >= interval) {
      this.spawnTimer -= interval;
      const type = pickMonsterType(this.run.elapsed, this.map.mix, Math.random);
      const pack = takeWhole(this.spawnCarry, this.difficulty.monsterAmount * TUNING.monsters[type].packSize);
      this.spawnCarry = pack.carry;
      const p = this.pickMonsterSpawnPoint();
      for (let i = 0; i < pack.count; i++) {
        const x = Phaser.Math.Clamp(p.x + Phaser.Math.Between(-PACK_SPREAD_PX, PACK_SPREAD_PX), 0, TUNING.world.width);
        const y = Phaser.Math.Clamp(p.y + Phaser.Math.Between(-PACK_SPREAD_PX, PACK_SPREAD_PX), 0, TUNING.world.height);
        if (!this.spawnMonster(type, x, y)) return; // pool is full
      }
    }
  }

  /** Usually anywhere just off-screen; sometimes ahead of you while you move. */
  private pickMonsterSpawnPoint() {
    const { marginPx, aheadChance, aheadSpreadRadians } = TUNING.spawning;
    const view = this.playerView();
    const world = this.physics.world.bounds;
    if (Math.random() < aheadChance && !this.isDashing(this.time.now)) {
      const v = this.player.body!.velocity;
      const ahead = pickSpawnPointAhead(view, world, marginPx, v, aheadSpreadRadians, Math.random);
      if (ahead) return ahead;
    }
    return pickSpawnPoint(view, world, marginPx, Math.random);
  }

  /** A dying Shardling breaks into Shards around where it stood. */
  private shatter(monster: Monster): void {
    const { shardCount, shardSpreadPx } = TUNING.shardling;
    this.iceSparks.explode(14, monster.x, monster.y);
    for (const p of shatterPoints(monster, shardCount, shardSpreadPx, Math.random)) {
      if (!this.spawnMonster('shard', p.x, p.y)) return; // pool is full
    }
  }

  private spawnMonster(type: MonsterType, x: number, y: number): boolean {
    const monster = this.monsters.get() as Monster | null;
    if (!monster) return false;
    const stats = TUNING.monsters[type];
    const scale = this.difficulty.monsterHp * this.map.monsterHp * hpScaleAt(this.run.elapsed, TUNING.monsters.hpGrowthPerMinute);
    monster.setTexture(monsterTexture(type));
    monster.spawn(type, x, y, { ...stats, hp: Math.round(stats.hp * scale) });
    // Spread out first shots so a pack of spitters doesn't fire in sync.
    monster.nextShotAt = this.time.now + TUNING.spitter.shotEverySeconds * 1000 * Phaser.Math.FloatBetween(0.5, 1);
    return true;
  }

  private onFireballHitMonster(fireball: Projectile, monster: Monster): void {
    if (!fireball.active || !monster.active) return;
    this.impactAt(fireball.x, fireball.y, 1);
    fireball.kill();
    this.damageMonster(monster, fireball.damage);
    if (!monster.active) this.ricochet(fireball, monster);
  }

  /** Ricochet: a fireball that killed flies on from there to the nearest other enemy. */
  private ricochet(fireball: Projectile, killed: Phaser.Physics.Arcade.Sprite): void {
    if (fireball.bouncesLeft <= 0) return;
    const others = this.enemiesInRange(Infinity).filter((e) => e !== killed && e.active);
    const next = findNearest(killed, others, TUNING.ricochet.rangePx);
    if (!next) return;
    this.launchFireball(next, this.time.now, { from: { x: killed.x, y: killed.y }, damage: fireball.damage, bounces: fireball.bouncesLeft - 1 });
  }

  private damageMonster(monster: Monster, amount: number): void {
    if (!monster.active || monster.isLit) return; // a lit Bombling dies only to its own explosion
    monster.hp -= amount;
    if (monster.hp <= 0) {
      monster.kill();
      if (monster.type === 'shardling') this.shatter(monster);
      if (monster.type === 'bloater') {
        const { burstRadiusPx, burstDelaySeconds, burstDamage } = TUNING.bloater;
        this.addZone(monster.x, monster.y, burstRadiusPx, burstDelaySeconds, burstDamage);
      }
      this.kills++;
      this.runXp += monster.xp;
      this.healOnKill(TUNING.cauterize.healPerKill);
      if (Math.random() < this.talents.combustionChance) this.combust(monster.x, monster.y);
      this.events.emit(GameEvent.MonsterKilled, monster.x, monster.y);
      return;
    }
    monster.hitAt = this.time.now;
    this.flash(monster, 0xffffff, 60);
    this.events.emit(GameEvent.MonsterHit);
  }

  /**
   * Combustion: a dying monster bursts a moment later, hurting the enemies around it. A monster the
   * burst kills can burst too; the delay makes a chain run visibly through a crowd.
   */
  private combust(x: number, y: number): void {
    const c = TUNING.combustion;
    this.time.delayedCall(c.delaySeconds * 1000, () => {
      if (this.ended) return;
      this.playOnce(Tex.GreatExplosion, x, y, 1.1);
      this.sparks.explode(14, x, y);
      for (const enemy of this.enemiesInRange(Infinity)) {
        const reach = c.radiusPx + (enemy.body as Phaser.Physics.Arcade.Body).halfWidth;
        if (Phaser.Math.Distance.Between(x, y, enemy.x, enemy.y) <= reach) this.damageEnemy(enemy, c.damage);
      }
      this.events.emit(GameEvent.Combustion, x, y);
    });
  }

  // ── Bosses ────────────────────────────────────────────────────────────

  private spawnBoss(): void {
    const index = this.run.bossesKilled;
    const def = this.map.bosses[index];
    const boss = this.bosses.get() as Boss | null;
    if (!def || !boss) return;
    const p = pickSpawnPoint(this.playerView(), this.physics.world.bounds, def.radius + TUNING.spawning.marginPx, Math.random);
    boss.spawn(p.x, p.y, def, bossTexture(this.mapIndex, index), this.difficulty.monsterHp * this.map.bossHp);
    this.run = bossSpawned(this.run);
    this.hud.showBanner(`${def.name.toUpperCase()}\nhas arrived`);
    this.events.emit(GameEvent.BossSpawned, index);
  }

  private activeBoss(): Boss | null {
    return (this.bosses.getFirstAlive() as Boss | null) ?? null;
  }

  private updateBoss(dt: number, now: number): void {
    this.telegraphs.clear();
    const boss = this.activeBoss();
    this.orbCharge.setVisible(false);
    if (!boss) return;
    const fire = boss.think(dt, this.player, this.pylons !== null && now < this.pylons.fireAt);
    // The Void Orb grows in front of the boss; a white ring means it no longer follows you.
    const orb = boss.orbCast(this.player);
    if (orb) {
      this.orbCharge.setVisible(true).setPosition(orb.x, orb.y).setScale(0.2 + 0.8 * orb.progress);
      if (orb.locked) this.telegraphs.lineStyle(3, 0xffffff, 0.9).strokeCircle(orb.x, orb.y, boss.orbStats().radius + 6);
    }
    boss.drawTelegraph(this.telegraphs);
    // Enraged: a pulsing pale ring around the boss.
    if (boss.isEnraged()) {
      const pulse = 0.5 + 0.5 * Math.abs(Math.sin(now / 160));
      this.telegraphs.lineStyle(4, 0xd8f0ff, 0.5 + 0.4 * pulse).strokeCircle(boss.x, boss.y, boss.def.radius + 10 + 4 * pulse);
    }
    if (!fire) return;
    if (fire.attack === 'zones') {
      const z = boss.zoneStats();
      // Ahead/behind follow where you're running, or where you last faced when standing still.
      const v = this.player.body!.velocity;
      const heading = v.lengthSq() > 0 ? v.clone().normalize() : this.facing;
      for (const p of placeZones(this.player, heading, z, this.physics.world.bounds, Math.random)) {
        this.addZone(p.x, p.y, z.radiusPx, z.growSeconds, z.damage);
      }
    }
    if (fire.attack === 'lines') {
      const l = boss.lineStats();
      for (const seg of placeLines(this.player, Math.random() * Math.PI, l, Math.random)) {
        this.lines.push({ ...seg, halfWidth: l.widthPx / 2, startAt: now, detonateAt: now + l.growSeconds * 1000, damage: l.damage });
      }
    }
    if (fire.attack === 'tide') {
      this.tides.push({ side: pickSide(Math.random), fireAt: now + boss.tideRules().warningSeconds * 1000, rules: boss.tideRules() });
    }
    if (fire.attack === 'pylons') this.raisePylons(boss, now);
    const isOrb = fire.attack === 'orb';
    for (const angle of fire.angles) {
      const shot = this.enemyShots.get() as Projectile | null;
      if (!shot) break;
      shot.setTexture(isOrb ? Tex.VoidOrb : Tex.BossShot).setDepth(isOrb ? 8 : 0);
      shot.launch(isOrb ? boss.orbPoint(this.player) : boss, angle, now, isOrb ? boss.orbStats() : boss.projectileStats());
    }
    this.events.emit(GameEvent.BossAttack, fire.attack);
  }

  private onFireballHitBoss(fireball: Projectile, boss: Boss): void {
    if (!fireball.active || !boss.active) return;
    this.impactAt(fireball.x, fireball.y, 1);
    fireball.kill();
    this.damageBoss(boss, fireball.damage);
    if (!boss.active) this.ricochet(fireball, boss);
  }

  private damageBoss(boss: Boss, amount: number): void {
    if (!boss.active) return;
    const before = boss.hp / boss.maxHp;
    boss.hp -= amount;
    boss.hitAt = this.time.now;
    const after = boss.hp / boss.maxHp;

    for (const _ of crossedThresholds(before, after, boss.def.summonAtHpFractions)) this.summonAround(boss);
    const enrage = boss.def.enrage;
    if (enrage && after > 0) {
      for (const _ of crossedThresholds(before, after, [enrage.belowHpFraction])) {
        this.hud.showBanner(`${boss.def.name.toUpperCase()}\nis enraged!`, COLOR.shield);
        this.events.emit(GameEvent.BossEnraged);
      }
    }

    if (boss.hp <= 0) {
      boss.kill();
      this.telegraphs.clear();
      this.clearPylons(); // the grid falls with its boss
      this.orbCharge.setVisible(false);
      this.run = bossKilled(this.run);
      this.runXp += boss.def.xp;
      this.healOnKill(TUNING.cauterize.bossHeal);
      this.spawnChest(boss.x, boss.y);
      this.events.emit(GameEvent.BossKilled, this.run.bossesKilled);
      if (this.run.outcome === 'running') {
        this.hud.showBanner(`${boss.def.name.toUpperCase()} defeated\n+${formatTime(TUNING.run.bossKillBonusSeconds)}`, '#ffc23d');
      }
      return;
    }
    this.flash(boss, 0xffffff, 60);
    this.events.emit(GameEvent.BossHit);
  }

  private summonAround(boss: Boss): void {
    const count = boss.def.summonCount;
    const radius = boss.def.radius + 60;
    for (let i = 0; i < count; i++) {
      const a = (Math.PI * 2 * i) / count;
      const x = Phaser.Math.Clamp(boss.x + Math.cos(a) * radius, 0, TUNING.world.width);
      const y = Phaser.Math.Clamp(boss.y + Math.sin(a) * radius, 0, TUNING.world.height);
      this.spawnMonster(boss.def.summonType, x, y);
    }
  }

  // ── Chests ────────────────────────────────────────────────────────────

  private spawnTimedChest(): void {
    if (this.run.elapsed < this.nextChestAt) return;
    this.nextChestAt += TUNING.chests.intervalSeconds;
    if (this.chests.countActive() >= TUNING.chests.maxOnMap) return;
    const p = pickChestPoint(this.player, this.physics.world.bounds, TUNING.chests, Math.random);
    this.spawnChest(p.x, p.y);
  }

  private spawnChest(x: number, y: number): void {
    const chest = this.chests.get(x, y, ChestTex.Chest) as Phaser.Physics.Arcade.Sprite | null;
    if (!chest) return;
    chest.enableBody(true, x, y, true, true).setDepth(5);
    playArt(chest, 'fx');
    this.addChestGlow(chest, x, y);
    this.events.emit(GameEvent.ChestSpawned, x, y);
  }

  /** A pulsing gold glow and a ring that keeps pinging outward, so a chest stands out from the ground. */
  private addChestGlow(chest: Phaser.GameObjects.GameObject, x: number, y: number): void {
    const glow = this.add.container(x, y, [
      this.add.circle(0, 0, 46, 0xffc23d, 0.1),
      this.add.circle(0, 0, 30, 0xffd870, 0.16),
    ]).setDepth(4).setBlendMode(Phaser.BlendModes.ADD);
    this.tweens.add({ targets: glow, scale: 1.2, duration: 700, yoyo: true, repeat: -1, ease: 'Sine.InOut' });
    const ring = this.add.circle(0, 0, 30).setStrokeStyle(3, 0xffc23d, 0.9);
    glow.add(ring);
    this.tweens.add({ targets: ring, scale: { from: 0.8, to: 2 }, alpha: { from: 1, to: 0 }, duration: 1100, repeat: -1, ease: 'Quad.Out' });
    this.chestGlows.set(chest, glow);
  }

  private onChestOpened(chest: Phaser.Physics.Arcade.Sprite): void {
    if (!chest.active || this.ended) return;
    chest.disableBody(true, true);
    const glow = this.chestGlows.get(chest);
    if (glow) {
      this.tweens.killTweensOf([glow, ...glow.list]);
      glow.destroy();
      this.chestGlows.delete(chest);
    }
    const { heal, shield, xp } = TUNING.chests;
    this.vitals = openChest(this.vitals, { heal, shield });
    this.runXp += xp;
    this.lastPotionAt -= TUNING.milestones.shieldPotion.chestCutSeconds * 1000;
    this.events.emit(GameEvent.ChestOpened);
    this.floatText(chest.x, chest.y - 20, `+${heal} HP  +${shield} shield  +${xp} XP`, COLOR.gold);
  }

  // ── Fireballs ─────────────────────────────────────────────────────────

  private autoFire(dt: number, now: number): void {
    const { rangePx } = TUNING.fireball;
    const intervalSeconds = this.talents.autoAttackIntervalSeconds; // Rapid Fire
    // Hold the timer at "ready" while nothing is in range, so the next fireball goes out at once.
    this.fireTimer = Math.min(this.fireTimer + dt, intervalSeconds);
    if (this.fireTimer < intervalSeconds) return;

    const boss = this.activeBoss();
    const target = pickTarget<Phaser.Physics.Arcade.Sprite>(this.player, this.hittableMonsters(), boss, rangePx);
    if (!target) return;
    this.launchFireball(target, now);
    // Twin Flame: a second shot at the nearest enemy that isn't the main target.
    if (this.talents.twinFlame) {
      const others = this.enemiesInRange(rangePx).filter((e) => e !== target);
      const second = findNearest(this.player, others, rangePx);
      if (second) this.launchFireball(second, now);
    }
    this.fireTimer = 0;
  }

  /** A fireball from his hand, or a Ricochet bounce from where the last one killed. */
  private launchFireball(target: Phaser.Physics.Arcade.Sprite, now: number,
    bounce?: { from: { x: number; y: number }; damage: number; bounces: number }): void {
    const fireball = this.fireballs.get() as Projectile | null;
    if (!fireball) return;
    const stats = TUNING.fireball;
    // From his flaming hand, with a small flash.
    const from = bounce?.from ?? this.handPoint();
    fireball.setTexture(Tex.Fireball).setDepth(8);
    fireball.launch(from, Math.atan2(target.y - from.y, target.x - from.x), now, {
      ...stats,
      damage: bounce?.damage ?? stats.damage * this.talents.autoAttackDamageMult,
    });
    fireball.piercesMonsters = target === this.activeBoss();
    fireball.bouncesLeft = bounce?.bounces ?? this.talents.ricochetBounces;
    if (bounce) return;
    this.playOnce(Tex.CastFlash, from.x, from.y, 0.8);
    this.events.emit(GameEvent.FireballCast);
  }

  /** Q: a big piercing fireball, auto-aimed like the normal one. Needs an enemy in range (SPEC.md §5). */
  private castGreatFireball(now: number): void {
    this.lastGreatFireballAt = now;
    this.lastCastAt = now;
    this.playAction('cast');
    // He winds up and sweeps his arm forward; the orb leaves on the throw, aimed at that moment.
    this.time.delayedCall(TUNING.casting.greatFireballReleaseSeconds * 1000, () => this.releaseGreatFireball());
  }

  private releaseGreatFireball(): void {
    if (this.ended) return;
    const { rangePx } = TUNING.fireball;
    const target = pickTarget<Phaser.Physics.Arcade.Sprite>(this.player, this.hittableMonsters(), this.activeBoss(), rangePx);
    if (target) this.faceTowards(target.x - this.player.x);
    else this.faceTowards(this.facing.x);
    // From his hand (after turning), with a big flash.
    const hand = this.handPoint(TUNING.player.throwHandOffset);
    const angle = target ? Math.atan2(target.y - hand.y, target.x - hand.x) : Math.atan2(this.facing.y, this.facing.x);
    this.playOnce(Tex.CastFlash, hand.x, hand.y, 1.8);
    this.launchGreatFireball(hand, angle);
    // Twin Orbs: a second orb at the nearest other enemy in range.
    const second = this.talents.twinOrbs && target
      ? findNearest(this.player, this.enemiesInRange(rangePx).filter((e) => e !== target), rangePx)
      : null;
    if (second) this.launchGreatFireball(hand, Math.atan2(second.y - hand.y, second.x - hand.x));
    this.events.emit(GameEvent.GreatFireballCast);
  }

  private launchGreatFireball(from: { x: number; y: number }, angle: number): void {
    const orb = this.greatFireballs.get() as Projectile | null;
    if (!orb) return;
    const stats = TUNING.greatFireball;
    orb.setTexture(Tex.GreatFireball).setDepth(8).setScale(1);
    orb.launch(from, angle, this.time.now, { ...stats, damage: stats.damage * this.talents.greatFireballDamageMult });
    if (this.talents.overcharge) orb.firstHitMultiplier = TUNING.talents.overchargeMultiplier;
  }

  /** A Great Fireball or Pyroblast hits an enemy: its damage, and with Ignite a burn on top. */
  private orbHit(enemy: Monster | Boss, damage: number): void {
    // Lit first: if the hit kills, the pooled sprite may already be someone else afterwards.
    if (this.talents.ignite) enemy.ignites.push(ignite(damage, TUNING.ignite));
    this.damageEnemy(enemy, damage);
  }

  /** Ignite: everything on fire takes its burns' damage and sheds embers. */
  private updateIgnites(dt: number): void {
    const boss = this.activeBoss();
    const enemies: (Monster | Boss)[] = boss ? [...this.activeMonsters(), boss] : this.activeMonsters();
    for (const enemy of enemies) {
      if (enemy.ignites.length === 0 || !enemy.active) continue;
      const { damage, left } = burnIgnites(enemy.ignites, dt, TUNING.ignite);
      enemy.ignites = left;
      const r = (enemy.body as Phaser.Physics.Arcade.Body).halfWidth;
      if (Math.random() < IGNITE_EMBERS * dt * (1 + left.length) * (r / 14)) {
        this.igniteEmbers.emitParticleAt(enemy.x + Phaser.Math.FloatBetween(-r, r), enemy.y + Phaser.Math.FloatBetween(-r, r * 0.8), 1);
      }
      if (damage > 0) this.damageEnemy(enemy, damage);
    }
  }

  /** Is any enemy (boss or monster) within this range of the player? Greys out Q and E in the HUD. */
  private hasTargetWithin(rangePx: number): boolean {
    return pickTarget<Phaser.Physics.Arcade.Sprite>(this.player, this.hittableMonsters(), this.activeBoss(), rangePx) !== null;
  }

  /**
   * A spell key (Q, E, F, R, V) went down. Spells share a global cooldown so their animations never
   * overlap (the dash doesn't), and none goes out during a cast. A press that only has to wait for
   * the global cooldown, or for you to stand still (Pyroblast), waits a moment (SPEC.md §5).
   * A newer press replaces a waiting one.
   */
  private pressSpell(spell: Spell, now: number): void {
    this.queuedPress = null;
    const result = judgePress(this.pressChecks(spell, now));
    if (result === 'cast') this.castSpell(spell, now);
    if (result === 'wait') this.queuedPress = { spell, until: now + TUNING.casting.castPressBufferSeconds * 1000 };
  }

  /** A waiting press goes out on the first frame it can, or lapses. */
  private updateQueuedPress(now: number): void {
    const q = this.queuedPress;
    if (!q) return;
    const result = pressExpired(q.until / 1000, now / 1000) ? 'refused' : judgePress(this.pressChecks(q.spell, now));
    if (result === 'wait') return;
    this.queuedPress = null;
    if (result === 'cast') this.castSpell(q.spell, now);
  }

  private pressChecks(spell: Spell, now: number): PressChecks {
    const ready = (last: number, cooldownSeconds: number) => isReady(now / 1000, last / 1000, cooldownSeconds);
    const free = !this.ended && !this.cast;
    const checks: PressChecks = {
      usable: false,
      globalCooldownReady: ready(this.lastCastAt, TUNING.casting.globalCooldownSeconds),
      hasTarget: this.hasTargetWithin(TUNING.fireball.rangePx),
      standingStill: true,
    };
    switch (spell) {
      case 'greatFireball':
        return { ...checks, usable: free && ready(this.lastGreatFireballAt, this.talents.greatFireballCooldownSeconds) };
      case 'pyroblast':
        return {
          ...checks,
          usable: free && this.talents.pyroblast && !this.isDashing(now) && ready(this.lastPyroblastAt, TUNING.pyroblast.cooldownSeconds),
          // The keys as held now: key events come before update, so last frame's flag may be stale.
          standingStill: this.moveInput().lengthSq() === 0,
        };
      case 'blastWave':
        return { ...checks, usable: free && this.talents.blastWave && ready(this.lastBlastWaveAt, TUNING.blastWave.cooldownSeconds), hasTarget: true };
      case 'meteor':
        return { ...checks, usable: free && this.talents.meteor && ready(this.lastMeteorAt, TUNING.meteor.cooldownSeconds), hasTarget: this.meteorSpot() !== null };
      case 'fireTotem':
        return { ...checks, usable: free && this.talents.fireTotem && ready(this.lastFireTotemAt, TUNING.fireTotem.cooldownSeconds), hasTarget: true };
    }
  }

  private castSpell(spell: Spell, now: number): void {
    if (spell === 'greatFireball') this.castGreatFireball(now);
    if (spell === 'pyroblast') this.castPyroblast(now);
    if (spell === 'blastWave') this.castBlastWave(now);
    if (spell === 'meteor') this.castMeteor(now);
    if (spell === 'fireTotem') this.plantFireTotem(now);
  }

  /** Play a cast or dash animation; walk and idle wait until it's done. */
  private playAction(name: string): void {
    const ms = playArt(this.player, name, true);
    this.actionUntil = this.time.now + ms;
  }

  /** Turn the mage to throw at something on his left or right. */
  private faceTowards(dx: number): void {
    if (Math.abs(dx) > 0.01) this.player.setFlipX(dx < 0);
  }

  // ── Talent abilities and effects ──────────────────────────────────────

  /**
   * E: stand still and charge (SPEC.md §5, cast time), then throw a huge Great Fireball. Needs an
   * enemy in range to start. Moving or dashing cancels it at no cost; see updateCast.
   * Pressed while moving, the press waits a moment for you to stand still (pressSpell).
   */
  private castPyroblast(now: number): void {
    const castSeconds = TUNING.pyroblast.castSeconds;
    this.cast = startCast(now / 1000, castSeconds);
    this.playAction('castHold');
    this.actionUntil = now + castSeconds * 1000; // hold the swell until the throw
    this.events.emit(GameEvent.PyroblastCastStarted);
  }

  private updateCast(now: number): void {
    if (!this.cast) return;
    const step = stepCast(this.cast, now / 1000, this.moving);
    if (step === 'cancelled') this.cancelCast();
    if (step === 'done') {
      this.cast = null;
      this.releasePyroblast(now);
    }
  }

  /** Drop a cast in progress: no cooldown, no global cooldown. */
  private cancelCast(): void {
    if (!this.cast) return;
    this.cast = null;
    this.actionUntil = 0;
    this.events.emit(GameEvent.CastCancelled);
  }

  private releasePyroblast(now: number): void {
    const target = pickTarget<Phaser.Physics.Arcade.Sprite>(this.player, this.hittableMonsters(), this.activeBoss(), TUNING.fireball.rangePx);
    if (!target) {
      // Nothing left in range: the flame fizzles and the cooldown is kept.
      this.actionUntil = 0;
      this.playOnce(Tex.Fizzle, this.handPoint().x, this.handPoint().y, 1.8);
      return;
    }
    const orb = this.greatFireballs.get() as Projectile | null;
    if (!orb) return;
    this.lastPyroblastAt = now;
    this.lastCastAt = now;
    this.faceTowards(target.x - this.player.x);
    this.playAction('castQuick');
    const hand = this.handPoint(TUNING.player.throwHandOffset);
    const angle = Math.atan2(target.y - hand.y, target.x - hand.x);
    this.playOnce(Tex.CastFlash, hand.x, hand.y, 4);

    const { sizeMultiplier, damageMultiplier } = TUNING.pyroblast;
    const stats = TUNING.greatFireball;
    orb.setTexture(Tex.GreatFireball).setDepth(8).setScale(sizeMultiplier);
    orb.launch(hand, angle, this.time.now, { ...stats, damage: stats.damage * damageMultiplier });
    orb.isPyroblast = true;
    this.events.emit(GameEvent.PyroblastCast);
  }

  /**
   * R: a meteor falls on the thickest crowd in range (not the boss or the nearest enemy), after a
   * warning circle. Instant to cast; the ground it hits burns. SPEC.md §6.2.
   */
  /** Where a meteor would land now: the thickest crowd in range, or null if none. */
  private meteorSpot(): { x: number; y: number } | null {
    const m = TUNING.meteor;
    return densestSpot(this.player, this.enemiesInRange(m.rangePx + m.radiusPx), m.rangePx, m.radiusPx);
  }

  private castMeteor(now: number): void {
    const m = TUNING.meteor;
    const spot = this.meteorSpot();
    if (!spot) return; // nothing in range: keep the cooldown (pressChecks already checked)
    this.lastMeteorAt = now;
    this.lastCastAt = now;
    this.faceTowards(spot.x - this.player.x);
    this.playAction('meteor');
    this.events.emit(GameEvent.MeteorCast);
    this.dropMeteor(spot, m.radiusPx, m.damage, 0);

    // Meteor Shower: smaller meteors on the next-thickest crowds, just after the first.
    if (!this.talents.meteorShower) return;
    const s = TUNING.meteorShower;
    const enemies = this.enemiesInRange(m.rangePx + s.radiusPx);
    moreSpots(this.player, enemies, spot, m.radiusPx, m.rangePx, s.radiusPx, s.extraMeteors)
      .forEach((p, i) => this.dropMeteor(p, s.radiusPx, s.damage, (i + 1) * s.staggerSeconds * 1000));
  }

  /** A red circle marks the spot while a meteor falls in from the upper left; it lands after `fallSeconds`. */
  private dropMeteor(spot: { x: number; y: number }, radius: number, damage: number, delayMs: number): void {
    const m = TUNING.meteor;
    const size = radius / m.radiusPx; // smaller meteors look smaller
    const warning = this.add.graphics().setDepth(2);
    const rock = this.add.sprite(spot.x - 260, spot.y - 520, Tex.GreatFireball).setScale(2.5 * size).setDepth(17).setVisible(false);
    rock.setRotation(Math.atan2(520, 260));
    playArt(rock, 'fx');
    this.tweens.add({
      targets: rock, x: spot.x, y: spot.y, delay: delayMs, duration: m.fallSeconds * 1000, ease: 'Quad.easeIn',
      onStart: () => rock.setVisible(true),
      onUpdate: (tween) => {
        warning.clear();
        warning.lineStyle(3, 0xff4a2a, 0.9).strokeCircle(spot.x, spot.y, radius);
        warning.fillStyle(0xff4a2a, 0.15 + 0.2 * tween.progress).fillCircle(spot.x, spot.y, radius * tween.progress);
        this.greatTrail.emitParticleAt(rock.x, rock.y, 2);
      },
      onComplete: () => {
        warning.destroy();
        rock.destroy();
        if (!this.ended) this.meteorImpact(spot.x, spot.y, radius, damage);
      },
    });
  }

  private meteorImpact(x: number, y: number, radius: number, damage: number): void {
    const m = TUNING.meteor;
    const size = radius / m.radiusPx;
    this.playOnce(Tex.GreatExplosion, x, y, 2.5 * size);
    this.sparks.explode(Math.round(60 * size), x, y);
    this.cameras.main.shake(260 * size, 0.012 * size);
    for (const enemy of this.enemiesInRange(Infinity)) {
      const reach = radius + (enemy.body as Phaser.Physics.Arcade.Body).halfWidth;
      if (Phaser.Math.Distance.Between(x, y, enemy.x, enemy.y) <= reach) this.damageEnemy(enemy, damage);
    }
    this.addGround(x, y, radius, m.burnDamage, m.burnSeconds);
    this.events.emit(GameEvent.MeteorImpact);
  }

  /** V: a totem beside him that pulses weaker Blast Waves until it burns out. Needs no target. */
  private plantFireTotem(now: number): void {
    const t = TUNING.fireTotem;
    this.lastFireTotemAt = now;
    this.lastCastAt = now;
    this.playAction('totem');
    const { width, height } = TUNING.world;
    const x = Phaser.Math.Clamp(this.player.x + (this.player.flipX ? -t.besidePx : t.besidePx), 0, width);
    const y = Phaser.Math.Clamp(this.player.y, 0, height);
    const sprite = this.add.sprite(x, y, Tex.Totem).setDepth(8);
    playArt(sprite, 'fx');
    // It grows out of the ground.
    this.tweens.add({ targets: sprite, scaleY: { from: 0.1, to: 1 }, duration: 200, ease: 'Back.Out' });
    this.sparks.explode(16, x, y + sprite.height / 2);
    this.totem = { sprite, until: now + t.lifetimeSeconds * 1000, nextPulseAt: now + t.firstPulseSeconds * 1000 };
    this.events.emit(GameEvent.FireTotemPlaced, x, y);
  }

  /** The totem sends out a ring every couple of seconds: Blast Wave's reach, part of its damage, no burning ground. */
  private updateFireTotem(now: number): void {
    if (!this.totem) return;
    const t = TUNING.fireTotem;
    const { sprite, until, nextPulseAt } = this.totem;
    if (now >= until) {
      this.playOnce(Tex.Fizzle, sprite.x, sprite.y, 2);
      this.sparks.explode(12, sprite.x, sprite.y);
      sprite.destroy();
      this.totem = null;
      this.events.emit(GameEvent.FireTotemBurnedOut);
      return;
    }
    sprite.setAlpha(Math.min(1, 0.4 + (until - now) / 1000)); // fades a little in its last moments
    if (now < nextPulseAt) return;
    this.totem.nextPulseAt = nextPulseAt + t.pulseEverySeconds * 1000;
    this.startWave(sprite.x, sprite.y, TUNING.blastWave.damage * t.damageFraction, false);
    this.tweens.add({ targets: sprite, scaleX: { from: 1.25, to: 1 }, scaleY: { from: 0.8, to: 1 }, duration: 250, ease: 'Quad.Out' });
    this.events.emit(GameEvent.FireTotemPulse, sprite.x, sprite.y);
  }

  /**
   * Backdraft: for a moment Blast Wave sucks monsters and the boss inside the circle on the ground to its middle. Runs after
   * they've picked their own way, and replaces it. A boss's charge and its warning lane stay true.
   */
  private updateBackdraft(now: number): void {
    if (!this.pull) return;
    if (now >= this.pull.until) {
      this.pull = null;
      return;
    }
    const b = TUNING.backdraft;
    const circle = { radiusPx: this.pull.radiusPx, slowWithinPx: b.slowWithinPx };
    for (const m of this.activeMonsters()) {
      const v = pullVelocity(m, this.pull, b.monsterSpeed, circle);
      if (v) m.setVelocity(v.x, v.y);
    }
    const boss = this.activeBoss();
    const v = boss && !boss.isChargingOrAiming() ? pullVelocity(boss, this.pull, b.bossSpeed, circle) : null;
    if (v) boss!.setVelocity(v.x, v.y);

    // Embers spiral in to the middle. No circle on the ground: those mean danger.
    const turn = now / 1000;
    const arms = 6;
    for (let i = 0; i < arms; i++) {
      const inward = (turn * 1.2 + i / arms) % 1;
      const angle = (i / arms) * Math.PI * 2 + turn * 3 + inward * 2;
      const radius = circle.radiusPx * (1 - inward);
      this.greatTrail.emitParticleAt(this.pull.x + Math.cos(angle) * radius, this.pull.y + Math.sin(angle) * radius, 1);
    }
  }

  /** F: hands down, fire at his feet, then a ring of fire spreads from where he stands; see updateBlastWaves. */
  private castBlastWave(now: number): void {
    this.lastBlastWaveAt = now;
    this.lastCastAt = now;
    this.playAction('blast');
    this.time.delayedCall(TUNING.casting.blastWaveReleaseSeconds * 1000, () => {
      if (this.ended) return;
      const { x, y } = this.player;
      this.startWave(x, y, TUNING.blastWave.damage, true);
      // The circle Scorched Earth burns, a bit inside the wave's reach; the same size without that talent.
      const radiusPx = this.talents.blastWaveRadiusPx * TUNING.scorchedEarth.embers.radiusFraction;
      if (this.talents.backdraft) this.pull = { x, y, radiusPx, until: this.time.now + TUNING.backdraft.seconds * 1000 };
      this.events.emit(GameEvent.BlastWaveCast);
    });
  }

  private startWave(x: number, y: number, damage: number, own: boolean): void {
    const ring = this.add.sprite(x, y, Tex.BlastWave).setDepth(6).setScale(0.02);
    playArt(ring, 'fx');
    this.waves.push({ x, y, startedAt: this.time.now, damage, hit: new Set(), ring, own, cutSeconds: 0 });
  }

  private updateBlastWaves(now: number): void {
    this.waves = this.waves.filter((wave) => this.spreadWave(wave, now));
  }

  /** One frame of a ring of fire. Returns false once it has reached its end. */
  private spreadWave(wave: Wave, now: number): boolean {
    const { durationSeconds } = TUNING.blastWave;
    const radiusPx = this.talents.blastWaveRadiusPx; // Wide Wave
    const progress = Math.min(1, (now - wave.startedAt) / (durationSeconds * 1000));
    const radius = radiusPx * progress;

    for (const enemy of this.enemiesInRange(Infinity)) {
      if (wave.hit.has(enemy)) continue;
      const reach = radius + (enemy.body as Phaser.Physics.Arcade.Body).halfWidth;
      if (Phaser.Math.Distance.Between(wave.x, wave.y, enemy.x, enemy.y) <= reach) {
        wave.hit.add(enemy);
        this.damageEnemy(enemy, wave.damage);
        if (wave.own && this.talents.quickWave) {
          // Quick Wave: every hit takes time off the cooldown this wave started.
          const cut = quickWaveCutSeconds(wave.hit.size);
          this.lastBlastWaveAt -= (cut - wave.cutSeconds) * 1000;
          wave.cutSeconds = cut;
        }
      }
    }

    // The ring of fire grows from its middle out to the wave's reach, shedding embers, and fades at the end.
    const { ring } = wave;
    ring.setScale(Math.max(0.02, radius / (ring.width / 2)));
    ring.setAlpha(progress < 0.75 ? 1 : 1 - (progress - 0.75) / 0.25);
    for (let i = 0; i < 8; i++) {
      const a = Math.random() * Math.PI * 2;
      this.greatTrail.emitParticleAt(wave.x + Math.cos(a) * radius, wave.y + Math.sin(a) * radius, 1);
    }
    if (progress < 1) return true;
    // Scorched Earth: most of the ground your own ring covered keeps burning.
    if (wave.own && this.talents.scorchedEarth) {
      const ember = TUNING.scorchedEarth.embers;
      this.addGround(wave.x, wave.y, radiusPx * ember.radiusFraction, ember.damage, ember.lifetimeSeconds);
    }
    ring.destroy();
    return false;
  }

  /** Burning Skin: whatever touches you burns, at most once per interval per enemy. */
  private burn(enemy: Monster | Boss): void {
    const damage = this.talents.burningSkinDamage;
    if (damage <= 0 || !enemy.active) return;
    const now = this.time.now;
    if (now - (this.burnedAt.get(enemy) ?? -Infinity) < TUNING.talents.burningSkinIntervalSeconds * 1000) return;
    this.burnedAt.set(enemy, now);
    this.damageEnemy(enemy, damage);
  }

  /**
   * Burning ground (SPEC.md §6.2): Scorched Earth drops patches while dashing, and adds them after
   * Blast Wave and along Pyroblast's path; Meteor adds its own. Enemies in a patch burn on a shared tick.
   */
  private updateBurningGround(now: number): void {
    const sec = now / 1000;
    if (this.talents.scorchedEarth && this.isDashing(now)) {
      const t = TUNING.scorchedEarth.trail;
      this.addGround(this.player.x, this.player.y, t.radiusPx, t.damage, t.lifetimeSeconds);
    }
    this.ground = expirePatches(this.ground, sec);
    this.groundGfx.clear();
    this.updateFlames(sec);
    if (this.ground.length === 0) return;

    for (const s of scorchStrips(this.ground, sec, GROUND_FIRE)) {
      this.groundGfx.fillStyle(GROUND_FIRE.scorchColor, GROUND_FIRE.scorchAlpha * s.strength).fillRect(s.x, s.y, s.width, GROUND_FIRE.pixel);
    }
    for (const p of this.ground) {
      // A few embers, in proportion to the patch's area; the flames carry the look.
      const embers = (p.radius / 22) ** 2 * GROUND_FIRE.embers;
      for (let i = 0; i < Math.floor(embers) + (Math.random() < embers % 1 ? 1 : 0); i++) {
        const a = Math.random() * Math.PI * 2;
        const r = Math.sqrt(Math.random()) * p.radius;
        this.fireTrail.emitParticleAt(p.x + Math.cos(a) * r, p.y + Math.sin(a) * r, 1);
      }
    }
    const tickMs = TUNING.burningGround.tickSeconds * 1000;
    for (const enemy of this.enemiesInRange(Infinity)) {
      const damage = groundDamageAt(this.ground, enemy.x, enemy.y, (enemy.body as Phaser.Physics.Arcade.Body).halfWidth);
      if (damage <= 0 || now - (this.groundBurnedAt.get(enemy) ?? -Infinity) < tickMs) continue;
      this.groundBurnedAt.set(enemy, now);
      this.damageEnemy(enemy, damage);
    }
  }

  private addGround(x: number, y: number, radius: number, damage: number, lifetimeSeconds: number): void {
    const until = this.time.now / 1000 + lifetimeSeconds;
    this.ground = addPatch(this.ground, { x, y, radius, damage, until });
    for (const spot of flameSpots({ x, y, radius }, GROUND_FIRE.spacingPx)) {
      const burning = this.flames.get(spot.key);
      if (burning) burning.until = Math.max(burning.until, until);
      else this.flames.set(spot.key, { sprite: this.lightFlame(spot.x, spot.y), until });
    }
  }

  private lightFlame(x: number, y: number): Phaser.GameObjects.Sprite {
    const flame = this.flamePool.get(x, y, Tex.BurningGround) as Phaser.GameObjects.Sprite;
    flame.setActive(true).setVisible(true).setOrigin(0.5, GROUND_FIRE.baseY).setDepth(GROUND_FIRE.flameDepth).setAlpha(GROUND_FIRE.flameAlpha);
    flame.setFlipX(Math.random() < 0.5);
    playArt(flame, 'fx');
    flame.anims.setProgress(Math.random()); // so they don't all flicker in step
    return flame;
  }

  /** Flames fade out with their ground, then go back to the pool. */
  private updateFlames(sec: number): void {
    for (const [key, { sprite, until }] of this.flames) {
      if (sec < until) {
        sprite.setAlpha(GROUND_FIRE.flameAlpha * Math.min(1, (until - sec) / GROUND_FIRE.fadeSeconds));
        continue;
      }
      sprite.anims.stop();
      this.flamePool.killAndHide(sprite);
      this.flames.delete(key);
    }
  }

  /** Cauterize: every kill heals a little (no cooldown), a boss kill heals a lot. */
  private healOnKill(amount: number): void {
    this.vitals = healBy(this.vitals, amount);
  }

  private damageEnemy(enemy: Phaser.Physics.Arcade.Sprite, amount: number): void {
    if (enemy instanceof Boss) this.damageBoss(enemy, amount);
    else this.damageMonster(enemy as Monster, amount);
  }

  /** Hittable monsters plus the boss, within `range` of the player. */
  private enemiesInRange(range: number): Phaser.Physics.Arcade.Sprite[] {
    const boss = this.activeBoss();
    const all: Phaser.Physics.Arcade.Sprite[] = boss ? [...this.hittableMonsters(), boss] : this.hittableMonsters();
    if (range === Infinity) return all;
    return all.filter((e) => Phaser.Math.Distance.Between(this.player.x, this.player.y, e.x, e.y) <= range);
  }

  private explosion(x: number, y: number, radius = 48): void {
    const blast = this.add.sprite(x, y, Tex.Explosion).setDepth(15);
    blast.setScale((radius * 2) / blast.width);
    blast.once(Phaser.Animations.Events.ANIMATION_COMPLETE, () => blast.destroy());
    playArt(blast, 'fx');
  }

  /** Scatter the map's small decorations (rocks, bones, reeds …) on the ground. Same layout every run. */
  private scatterDecorations(): void {
    const names = MAP_DECORATIONS[this.mapIndex] ?? [];
    const rng = new Phaser.Math.RandomDataGenerator([`decor-${this.mapIndex}`]);
    for (let i = 0; i < DECORATION_COUNT; i++) {
      const name = rng.pick([...names]);
      this.add
        .image(rng.between(40, TUNING.world.width - 40), rng.between(40, TUNING.world.height - 40), textureKeys.decoration(name))
        .setFlipX(rng.frac() < 0.5)
        .setAlpha(0.9)
        .setDepth(0.5);
    }
  }

  private expireProjectiles(now: number): void {
    for (const group of [this.fireballs, this.enemyShots, this.greatFireballs]) {
      for (const p of group.getChildren() as Projectile[]) {
        if (!p.active || !p.isExpired(now)) continue;
        // Ran out of range: a puff of smoke (the Great Fireball's is bigger).
        if (group === this.fireballs) this.playOnce(Tex.Fizzle, p.x, p.y, 1);
        if (group === this.greatFireballs) this.playOnce(Tex.Fizzle, p.x, p.y, 1.8);
        p.kill();
      }
    }
  }

  // ── Fire effects ──────────────────────────────────────────────────────

  private createFireEffects(): void {
    const fire = [0xfff0a0, 0xffc23d, 0xff8a1a, 0xd0381a];
    const trail = (scale: number, lifespan: number, alpha = 0.9) =>
      this.add
        .particles(0, 0, textureKeys.ember, {
          emitting: false,
          lifespan: { min: lifespan * 0.6, max: lifespan },
          speed: { min: 5, max: 35 },
          scale: { start: scale, end: 0 },
          alpha: { start: alpha, end: 0 },
          tint: fire,
          blendMode: Phaser.BlendModes.ADD,
        })
        .setDepth(7);
    this.fireTrail = trail(1.2, 320);
    this.greatTrail = trail(2.4, 520);
    this.pyroTrail = trail(PYRO_TRAIL.scale, PYRO_TRAIL.lifespanMs, PYRO_TRAIL.alpha);
    this.sparks = this.add
      .particles(0, 0, textureKeys.ember, {
        emitting: false,
        lifespan: { min: 220, max: 480 },
        speed: { min: 80, max: 240 },
        scale: { start: 1.2, end: 0 },
        tint: fire,
        blendMode: Phaser.BlendModes.ADD,
      })
      .setDepth(16);
    this.igniteEmbers = this.add
      .particles(0, 0, textureKeys.ember, {
        emitting: false,
        lifespan: { min: 300, max: 600 },
        speedX: { min: -12, max: 12 },
        speedY: { min: -60, max: -25 },
        scale: { start: 2, end: 0 },
        tint: fire,
        blendMode: Phaser.BlendModes.ADD,
      })
      .setDepth(10);
    // Ice splinters: Shatter Lines bursting and Shardlings breaking.
    this.iceSparks = this.add
      .particles(0, 0, textureKeys.ember, {
        emitting: false,
        lifespan: { min: 200, max: 450 },
        speed: { min: 60, max: 200 },
        scale: { start: 1.4, end: 0 },
        tint: [0xffffff, 0xd8f0ff, 0x8fc8e8],
      })
      .setDepth(16);
  }

  /** Leave a trail of fire and embers behind every flying fireball. */
  private emitTrails(): void {
    for (const f of this.fireballs.getChildren() as Projectile[]) if (f.active) this.fireTrail.emitParticleAt(f.x, f.y, 1);
    for (const g of this.greatFireballs.getChildren() as Projectile[]) {
      if (!g.active) continue;
      if (!g.isPyroblast) {
        this.greatTrail.emitParticleAt(g.x + Phaser.Math.Between(-6, 6), g.y + Phaser.Math.Between(-6, 6), 3);
        continue;
      }
      // Each ember on its own spot, or they'd clump at this size.
      const spread = PYRO_TRAIL.spreadPx * TUNING.pyroblast.sizeMultiplier;
      for (let i = 0; i < PYRO_TRAIL.perFrame; i++) {
        this.pyroTrail.emitParticleAt(g.x + Phaser.Math.Between(-spread, spread), g.y + Phaser.Math.Between(-spread, spread), 1);
      }
      if (this.talents.scorchedEarth) this.dropLava(g);
    }
  }

  /** Scorched Earth: a circle of lava where Pyroblast is now, then one every `spacingPx` along its path. */
  private dropLava(orb: Projectile): void {
    const lava = TUNING.scorchedEarth.lava;
    const last = orb.lastDrop;
    if (last && Phaser.Math.Distance.Between(last.x, last.y, orb.x, orb.y) < lava.spacingPx) return;
    orb.lastDrop = { x: orb.x, y: orb.y };
    this.addGround(orb.x, orb.y, lava.radiusPx, lava.damage, lava.lifetimeSeconds);
  }

  /**
   * The Great Fireball hits: a big explosion and a small screen shake on its first hit (where
   * you're looking; the end of its flight is usually off-screen), smaller bursts after that.
   * It keeps flying through.
   */
  private greatFireballImpact(orb: Projectile, x: number, y: number): void {
    if (orb.hasHitSomething) {
      this.impactAt(x, y, 1.3);
      return;
    }
    // A Pyroblast (a scaled-up orb) explodes bigger and shakes harder.
    const size = Math.max(1, orb.scaleX * 0.6);
    this.playOnce(Tex.GreatExplosion, x, y, size);
    this.sparks.explode(Math.round(24 * size), x, y);
    this.cameras.main.shake(150 * Math.sqrt(size), 0.006 * Math.sqrt(size));
  }

  /** A fireball hits: an animated burst and a spray of sparks. */
  private impactAt(x: number, y: number, scale: number): void {
    this.playOnce(Tex.FireImpact, x, y, scale);
    this.sparks.explode(Math.round(6 * scale), x, y);
  }

  /** An effect sprite that plays its animation once and removes itself. */
  private playOnce(key: string, x: number, y: number, scale: number): void {
    const fx = this.add.sprite(x, y, key).setScale(scale).setDepth(15);
    fx.once(Phaser.Animations.Events.ANIMATION_COMPLETE, () => fx.destroy());
    if (playArt(fx, 'fx') === 0) fx.destroy();
  }

  /** His flaming hand, on the side he faces. */
  private handPoint(offset: { x: number; y: number } = TUNING.player.handOffset) {
    return handPoint(this.player, this.player.flipX, offset);
  }

  // ── Pause and run end ─────────────────────────────────────────────────

  private pauseRun(): void {
    if (this.ended) return;
    this.scene.pause();
    this.scene.launch('Pause');
  }

  private quitRun(): void {
    this.run = playerQuit(this.run);
  }

  private endRun(): void {
    this.ended = true;
    this.physics.pause();
    this.telegraphs.clear();
    this.drawHpBar();
    const won = this.run.outcome === 'won';
    this.events.emit(won ? GameEvent.RunWon : GameEvent.RunLost);

    const text = won ? 'VICTORY' : this.run.lossReason === 'time' ? "TIME'S UP" : this.run.lossReason === 'quit' ? 'RUN ABANDONED' : 'YOU DIED';
    this.hud.showBanner(text, won ? '#ffc23d' : '#ff3b2a');

    const outcome = won ? 'won' : 'lost';
    const store = browserStore();
    const save = loadSave(store);
    // Difficulty and map scale the XP (SPEC.md §9, §4.6), then a loss keeps only part of it.
    const xpMultiplier = this.difficulty.xpMultiplier * this.map.xp;
    const earned = Math.round(this.runXp * xpMultiplier);
    const kept = xpKept(earned, outcome);
    // A win opens the next map. Test mode can play any map, so it doesn't unlock real ones.
    const unlockedMap = won && !TEST_MODE ? unlockAfterWin(save.unlockedMap, this.mapIndex, MAPS.length) : save.unlockedMap;
    // After a win the start screen has the next map chosen (SPEC.md §4.5).
    const nextMapIndex = nextMapAfter(outcome, this.mapIndex, MAPS.length);
    const selectedMap = !TEST_MODE && nextMapIndex !== null ? nextMapIndex : save.selectedMap;
    if (TEST_MODE && nextMapIndex !== null) writeTestMap(store, nextMapIndex);
    writeSave(store, { ...save, totalXp: save.totalXp + kept, unlockedMap, selectedMap });

    const summary: RunSummary = {
      outcome,
      lossReason: this.run.lossReason,
      elapsed: this.run.elapsed,
      kills: this.kills,
      bossesKilled: this.run.bossesKilled,
      bossCount: this.run.rules.bossCount,
      xpRaw: this.runXp,
      xpMultiplier,
      mapName: this.map.name,
      newMapName: unlockedMap > save.unlockedMap ? MAPS[unlockedMap]!.name : null,
      nextMapIndex,
      xpEarned: earned,
      xpKept: kept,
      mapIndex: this.mapIndex,
      totalXpBefore: save.totalXp,
      totalXpAfter: save.totalXp + kept,
    };
    this.time.delayedCall(END_DELAY_MS, () => this.scene.start('Results', summary));
  }

  // ── Drawing ───────────────────────────────────────────────────────────

  private drawHpBar(): void {
    const { width, height, offsetY } = HP_BAR;
    const x = this.player.x - width / 2;
    const y = this.player.y + offsetY;
    const ratio = this.vitals.hp / this.vitals.maxHp;
    this.hpBar.clear();
    this.hpBar.fillStyle(0x000000, 0.7).fillRect(x - 1, y - 1, width + 2, height + 2);
    this.hpBar.fillStyle(ratio > 0.3 ? 0x4ccf4c : 0xe0402a).fillRect(x, y, width * ratio, height);
    // Shield: a blue bar just above the HP bar, full at 50 shield.
    if (this.vitals.shield > 0) {
      this.hpBar.fillStyle(0x000000, 0.7).fillRect(x - 1, y - 6, width + 2, 5);
      this.hpBar.fillStyle(0x7fd8ff).fillRect(x, y - 5, width * shieldBarRatio(this.vitals), 3);
    }
  }

  /** The dash's HUD box: a plain cooldown, or with Double Dash the stored dashes and the next one coming back. */
  private dashBox(now: number) {
    const max: number = TUNING.dash.charges;
    const recharge = dashProgress(this.dash, now / 1000, max, TUNING.dash.cooldownSeconds);
    const box = { key: keyLabel(this.bindings.dash), icon: textureKeys.icon('flame-dash'), ready: this.dash.charges > 0 ? 1 : recharge };
    return max > 1 ? { ...box, charges: this.dash.charges, recharge } : box;
  }

  private updateHud(now: number): void {
    const boss = this.activeBoss();
    // Spell boxes also dim during the global cooldown.
    const gcd = cooldownProgress(now / 1000, this.lastCastAt / 1000, TUNING.casting.globalCooldownSeconds);
    this.hud.update({
      clock: this.run.clock,
      kills: this.kills,
      bossesKilled: this.run.bossesKilled,
      bossCount: this.run.rules.bossCount,
      monstersAlive: this.monsters.countActive(),
      boss: boss ? { name: boss.def.name, hp: boss.hp, maxHp: boss.maxHp } : null,
      chestArrows: (this.chests.getChildren() as Phaser.Physics.Arcade.Sprite[])
        .filter((c) => c.active)
        .map((c) => edgeIndicator(this.cameras.main.worldView, c, CHEST_ARROW_MARGIN, CHEST_ARROW_REACH))
        .filter((a) => a !== null),
      mapName: this.map.name,
      level: this.level,
      runXp: this.runXp,
      cast: this.cast ? castProgress(this.cast, now / 1000) : null,
      abilities: [
        this.dashBox(now),
        {
          key: keyLabel(this.bindings.greatFireball), icon: textureKeys.icon('great-fireball'),
          ready: spellBoxProgress(cooldownProgress(now / 1000, this.lastGreatFireballAt / 1000, this.talents.greatFireballCooldownSeconds), gcd),
          inRange: this.hasTargetWithin(TUNING.fireball.rangePx),
        },
        ...(this.talents.pyroblast
          ? [{
              key: keyLabel(this.bindings.pyroblast), icon: textureKeys.icon('pyroblast'),
              ready: spellBoxProgress(cooldownProgress(now / 1000, this.lastPyroblastAt / 1000, TUNING.pyroblast.cooldownSeconds), gcd),
              inRange: this.hasTargetWithin(TUNING.fireball.rangePx),
            }]
          : []),
        ...(this.talents.meteor
          ? [{
              key: keyLabel(this.bindings.meteor), icon: textureKeys.icon('meteor'),
              ready: spellBoxProgress(cooldownProgress(now / 1000, this.lastMeteorAt / 1000, TUNING.meteor.cooldownSeconds), gcd),
              inRange: this.hasTargetWithin(TUNING.meteor.rangePx),
            }]
          : []),
        ...(this.talents.blastWave
          ? [{ key: keyLabel(this.bindings.blastWave), icon: textureKeys.icon('blast-wave'), ready: spellBoxProgress(cooldownProgress(now / 1000, this.lastBlastWaveAt / 1000, TUNING.blastWave.cooldownSeconds), gcd) }]
          : []),
        ...(this.talents.fireTotem
          ? [{ key: keyLabel(this.bindings.fireTotem), icon: textureKeys.icon('fire-totem'), ready: spellBoxProgress(cooldownProgress(now / 1000, this.lastFireTotemAt / 1000, TUNING.fireTotem.cooldownSeconds), gcd) }]
          : []),
        ...(this.milestones.shieldPotion
          ? [{
              key: keyLabel(this.bindings.shieldPotion), icon: textureKeys.icon('shield-potion'),
              ready: cooldownProgress(now / 1000, this.lastPotionAt / 1000, TUNING.milestones.shieldPotion.cooldownSeconds),
            }]
          : []),
      ],
    });
  }

  private flash(target: Phaser.GameObjects.Components.Tint, color: number, ms: number): void {
    target.setTint(color).setTintMode(Phaser.TintModes.FILL);
    this.time.delayedCall(ms, () => target.clearTint().setTintMode(Phaser.TintModes.MULTIPLY));
  }

  /** What the player sees, worked out from their position (the camera's own view lags on the first frame). */
  private playerView() {
    return viewAround(this.player, this.scale.gameSize);
  }

  /** Monsters you can aim at and hurt: all but lit Bomblings, so no shot is wasted on them. */
  private hittableMonsters(): Monster[] {
    return this.activeMonsters().filter((m) => !m.isLit);
  }

  private activeMonsters(): Monster[] {
    return (this.monsters.getChildren() as Monster[]).filter((m) => m.active);
  }
}
