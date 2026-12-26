import type { AttackKind, Enrage } from '../logic/bossBrain';
import type { PylonRules } from '../logic/pylons';
import type { MixSchedule, MonsterType } from '../logic/monsters';
import type { MotionStyle } from '../logic/motion';
import type { TideRules } from '../logic/tide';
import { TUNING } from './tuning';

// The maps (SPEC.md §4.6): played in order, each with its own bosses, monster mix and scaling.

/** Shared boss bodies (SPEC.md §4.6). A new boss can be an old model in new colours. */
export const BOSS_MODELS = ['beast', 'caster', 'king'] as const;
export type BossModel = (typeof BOSS_MODELS)[number];

/** Optional parts drawn over a model. */
export const BOSS_EXTRAS = ['flameCrown', 'eggSacs', 'iceCrown', 'voidCrown'] as const;
export type BossExtra = (typeof BOSS_EXTRAS)[number];

/** How a boss looks: a model, its colours, and any extras on top. */
export interface BossLook {
  model: BossModel;
  /** Body colour; lighter and darker shades are made from it. */
  main: number;
  /** Trim, claws, crown and orb colour (default gold). */
  accent?: number;
  /** Eyes and magic (default yellow). */
  glow?: number;
  extras?: readonly BossExtra[];
}

export interface BossDef {
  name: string;
  look: BossLook;
  /** How it walks: one of `TUNING.motion.bossGaits`, tweaked (SPEC.md §11). */
  gait: MotionStyle;
  xp: number;
  /** Before the map's and the difficulty's boss HP multipliers. */
  hp: number;
  radius: number;
  speed: number;
  contactDamage: number;
  preferredRange: number;
  attackEverySeconds: number;
  /** Used in order, then repeated. */
  attacks: readonly AttackKind[];
  /** Charge settings for bosses that charge. Every charge kills (`TUNING.bossAttacks.chargeDamage`). */
  charge: { speed: number; durationSeconds: number } | null;
  summonAtHpFractions: readonly number[];
  summonType: MonsterType;
  summonCount: number;
  /** Changes to the shared TUNING.bossAttacks values, so bosses can be remixed. */
  overrides?: {
    windupSeconds?: number;
    recoverSeconds?: number;
    volley?: { count: number; spreadRadians: number };
    nova?: { count: number };
    projectileSpeed?: number;
    zones?: { count: number; radiusPx: number; growSeconds: number; damage: number; spreadPx: number; aheadPx: number; behindPx: number };
    tide?: TideRules;
    lines?: { count: number; gapPx: number; widthPx: number; lengthPx: number; growSeconds: number; damage: number };
    orb?: { castSeconds: number; aimLockSeconds: number; speed: number; damage: number; radius: number; lifetimeSeconds: number };
    pylons?: PylonRules;
  };
  /** Attacks more often below a share of its HP (SPEC.md §4.6). */
  enrage?: Enrage;
}

export interface MapDef {
  name: string;
  ground: { base: number; alt: number; speck: number };
  monsterHp: number;
  spawnRate: number;
  bossHp: number;
  xp: number;
  /** Spawn weights over the run. */
  mix: MixSchedule;
  /** In spawn order. The last one ends the run. */
  bosses: readonly [BossDef, BossDef, BossDef];
}

const TIDE = TUNING.bossAttacks.tide;
const GAIT = TUNING.motion.bossGaits;
const LINES = TUNING.bossAttacks.lines;

export const MAPS: readonly MapDef[] = [
  {
    name: 'Ashen Fields',
    ground: { base: 0x2a201a, alt: 0x33271f, speck: 0x1f1813 },
    monsterHp: 1,
    spawnRate: 1,
    bossHp: 1,
    xp: 1,
    mix: [
      { fromSeconds: 0, weights: { ghoul: 1 } },
      { fromSeconds: 45, weights: { ghoul: 3, imp: 1 } },
      { fromSeconds: 90, weights: { ghoul: 11, imp: 5, brute: 4 } },
      { fromSeconds: 240, weights: { ghoul: 9, imp: 6, brute: 5 } },
    ],
    // HP is set so boss 1 is beatable at level 1.
    bosses: [
      {
        name: 'The Charger', look: { model: 'beast', main: 0x8a3b2e },
        gait: { ...GAIT.stomp, stridesPerSecond: 2.6, hopPx: 3, breathe: 0.06, breatheHz: 1.2 }, // a bull, panting
        xp: 50, hp: 1000, radius: 40, speed: 70, contactDamage: 25,
        preferredRange: 0, attackEverySeconds: 3, attacks: ['charge'],
        charge: { speed: 1000, durationSeconds: 0.45 },
        summonAtHpFractions: [], summonType: 'ghoul', summonCount: 0,
      },
      {
        name: 'The Caster', look: { model: 'caster', main: 0x5b3a8a, glow: 0xe0a0ff },
        gait: GAIT.float,
        xp: 100, hp: 1800, radius: 36, speed: 80, contactDamage: 20,
        preferredRange: 350, attackEverySeconds: 2.2, attacks: ['volley', 'tide', 'volley', 'nova'],
        charge: null, summonAtHpFractions: [], summonType: 'ghoul', summonCount: 0,
        overrides: { tide: { ...TIDE, rows: 1 } },
      },
      {
        // Level-1 bots ran out of time with 10–200 HP left at 1400 (2026-12-14).
        name: 'The Warlord', look: { model: 'king', main: 0x2e2e2e },
        gait: GAIT.march,
        xp: 200, hp: 2600, radius: 48, speed: 85, contactDamage: 30,
        preferredRange: 150, attackEverySeconds: 2.2, attacks: ['charge', 'volley', 'nova'],
        charge: { speed: 650, durationSeconds: 0.55 },
        summonAtHpFractions: [0.5, 0.25], summonType: 'ghoul', summonCount: 8,
      },
    ],
  },
  {
    name: 'Cinder Marsh',
    ground: { base: 0x1e2418, alt: 0x252c1d, speck: 0x141a10 },
    monsterHp: 1.3,
    spawnRate: 1.25,
    bossHp: 1.4,
    xp: 1.5,
    mix: [
      { fromSeconds: 0, weights: { ghoul: 3, imp: 1 } },
      { fromSeconds: 30, weights: { ghoul: 6, imp: 3, spitter: 2 } },
      { fromSeconds: 90, weights: { ghoul: 8, imp: 5, brute: 4, spitter: 3 } },
      { fromSeconds: 240, weights: { ghoul: 7, imp: 6, brute: 5, spitter: 4 } },
    ],
    bosses: [
      {
        name: 'The Brood Mother', look: { model: 'beast', main: 0x8a5a2e, extras: ['eggSacs'] },
        gait: GAIT.waddle, // heaving under her egg sacs
        xp: 80, hp: 1200, radius: 44, speed: 55, contactDamage: 25,
        preferredRange: 250, attackEverySeconds: 2.6, attacks: ['nova'],
        charge: null, summonAtHpFractions: [0.66, 0.33], summonType: 'imp', summonCount: 9,
        overrides: { nova: { count: 12 } },
      },
      {
        name: 'The Hunter', look: { model: 'beast', main: 0x3a6b3a, accent: 0xc8d890, glow: 0xd8ff60 },
        gait: GAIT.prowl,
        xp: 160, hp: 2000, radius: 34, speed: 95, contactDamage: 25,
        preferredRange: 0, attackEverySeconds: 1.4, attacks: ['charge', 'charge', 'zones'],
        charge: { speed: 900, durationSeconds: 0.4 },
        summonAtHpFractions: [], summonType: 'ghoul', summonCount: 0,
        overrides: { windupSeconds: 0.55, recoverSeconds: 0.35 },
      },
      {
        name: 'The Storm Caller', look: { model: 'caster', main: 0x2e4a8a, accent: 0x9fe0ff, glow: 0x9fe0ff },
        gait: { ...GAIT.float, hopPx: 8, breatheHz: 0.8, rockRad: 0.1 }, // high on the wind
        xp: 320, hp: 2800, radius: 46, speed: 75, contactDamage: 25,
        preferredRange: 380, attackEverySeconds: 2.0, attacks: ['volley', 'zones', 'tide', 'nova', 'volley'],
        charge: null, summonAtHpFractions: [0.5], summonType: 'spitter', summonCount: 4,
        overrides: { volley: { count: 7, spreadRadians: 1.2 }, nova: { count: 18 } },
      },
    ],
  },
  {
    name: 'Obsidian Keep',
    ground: { base: 0x1f1a24, alt: 0x27202e, speck: 0x15111a },
    monsterHp: 1.7,
    spawnRate: 1.5,
    bossHp: 1.9,
    xp: 2,
    mix: [
      { fromSeconds: 0, weights: { ghoul: 3, imp: 2, spitter: 1 } },
      { fromSeconds: 30, weights: { ghoul: 6, imp: 4, spitter: 2, bloater: 2 } },
      { fromSeconds: 90, weights: { ghoul: 7, imp: 5, brute: 4, spitter: 3, bloater: 3 } },
      { fromSeconds: 240, weights: { ghoul: 6, imp: 6, brute: 5, spitter: 4, bloater: 4 } },
    ],
    bosses: [
      {
        name: 'The Juggernaut', look: { model: 'beast', main: 0x4a2e2e, accent: 0x6a6070 },
        gait: { ...GAIT.stomp, stridesPerSecond: 1.5, squash: 0.18 }, // the heaviest steps in the game
        xp: 120, hp: 1400, radius: 50, speed: 80, contactDamage: 30,
        preferredRange: 0, attackEverySeconds: 2.4, attacks: ['charge'],
        charge: { speed: 1100, durationSeconds: 0.45 },
        summonAtHpFractions: [0.5], summonType: 'brute', summonCount: 3,
        overrides: { windupSeconds: 0.6 },
      },
      {
        name: 'The Sorcerer', look: { model: 'caster', main: 0x6a2e8a, glow: 0xe0a0ff },
        gait: { ...GAIT.float, hopPx: 3, breatheHz: 0.6, rockRad: 0.03 }, // low and steady
        xp: 240, hp: 2200, radius: 36, speed: 85, contactDamage: 25,
        preferredRange: 360, attackEverySeconds: 2.0, attacks: ['volley', 'zones', 'volley', 'tide', 'nova'],
        charge: null, summonAtHpFractions: [], summonType: 'ghoul', summonCount: 0,
        overrides: {
          volley: { count: 7, spreadRadians: 1.0 }, nova: { count: 20 }, projectileSpeed: 340, tide: { ...TIDE, rows: 3 },
          zones: { count: 7, radiusPx: 70, growSeconds: 1.1, damage: 50, spreadPx: 300, aheadPx: 220, behindPx: 150 },
        },
      },
      {
        name: 'The Pyre King', look: { model: 'king', main: 0x8a1a1a, accent: 0xff8a1a, glow: 0xffb040, extras: ['flameCrown'] },
        gait: { ...GAIT.march, breathe: 0.06, breatheHz: 1.4 }, // flickers like a flame
        xp: 480, hp: 3000, radius: 52, speed: 95, contactDamage: 35,
        preferredRange: 180, attackEverySeconds: 1.8, attacks: ['charge', 'zones', 'volley', 'tide', 'nova'],
        charge: { speed: 800, durationSeconds: 0.5 },
        summonAtHpFractions: [0.66, 0.33], summonType: 'imp', summonCount: 9,
        overrides: {
          windupSeconds: 0.65, volley: { count: 7, spreadRadians: 1.1 }, nova: { count: 16 }, projectileSpeed: 300, tide: { ...TIDE, rows: 3 },
          zones: { count: 6, radiusPx: 80, growSeconds: 1.0, damage: 60, spreadPx: 300, aheadPx: 230, behindPx: 160 },
        },
      },
    ],
  },
  {
    name: 'Shattered Glacier',
    ground: { base: 0x8fa9ba, alt: 0x9ab4c4, speck: 0x7a93a4 },
    monsterHp: 2.2,
    spawnRate: 1.75,
    bossHp: 2.5,
    xp: 2.5,
    mix: [
      { fromSeconds: 0, weights: { ghoul: 3, imp: 2, spitter: 1 } },
      { fromSeconds: 30, weights: { ghoul: 5, imp: 4, shardling: 2, spitter: 2, bloater: 1 } },
      { fromSeconds: 90, weights: { ghoul: 6, imp: 5, brute: 3, shardling: 3, spitter: 3, bloater: 3 } },
      { fromSeconds: 240, weights: { ghoul: 6, imp: 6, brute: 4, shardling: 4, spitter: 4, bloater: 4 } },
    ],
    bosses: [
      {
        name: 'The Rime Hound', look: { model: 'beast', main: 0x5a8ab0, accent: 0xf0f8ff, glow: 0xa8e4ff },
        gait: { ...GAIT.prowl, stridesPerSecond: 3.4, hopPx: 5, squash: 0.12 }, // bounds
        xp: 160, hp: 1500, radius: 40, speed: 100, contactDamage: 25,
        preferredRange: 0, attackEverySeconds: 1.6, attacks: ['charge', 'charge', 'lines'],
        charge: { speed: 950, durationSeconds: 0.4 },
        summonAtHpFractions: [], summonType: 'ghoul', summonCount: 0,
        overrides: { windupSeconds: 0.7, lines: LINES },
      },
      {
        name: 'The Frost Witch', look: { model: 'caster', main: 0xe8f0f8, accent: 0x9fe0ff, glow: 0x9fe0ff },
        gait: { ...GAIT.float, hopPx: 6, breatheHz: 0.3, rockRad: 0.12 }, // a slow drift
        xp: 320, hp: 2400, radius: 36, speed: 85, contactDamage: 25,
        preferredRange: 380, attackEverySeconds: 1.9, attacks: ['volley', 'lines', 'tide', 'volley', 'nova'],
        charge: null, summonAtHpFractions: [0.5], summonType: 'shardling', summonCount: 4,
        overrides: { volley: { count: 7, spreadRadians: 1.1 }, nova: { count: 18 }, projectileSpeed: 320, tide: { ...TIDE, rows: 3 } },
      },
      {
        name: 'The Frozen King', look: { model: 'king', main: 0x1e2a44, accent: 0x9fe0ff, glow: 0xa8e4ff, extras: ['iceCrown'] },
        gait: { ...GAIT.march, stridesPerSecond: 1.8, hopPx: 1, squash: 0.02, rockRad: 0.05, breathe: 0.015, breatheHz: 0.3 }, // stiff with frost
        xp: 640, hp: 3200, radius: 52, speed: 95, contactDamage: 35,
        preferredRange: 180, attackEverySeconds: 1.8, attacks: ['charge', 'lines', 'zones', 'volley', 'nova'],
        charge: { speed: 800, durationSeconds: 0.5 },
        summonAtHpFractions: [0.66, 0.33], summonType: 'shardling', summonCount: 4,
        overrides: {
          windupSeconds: 0.65, volley: { count: 7, spreadRadians: 1.1 }, nova: { count: 18 }, projectileSpeed: 320,
          lines: { ...LINES, count: 9 },
          zones: { count: 6, radiusPx: 80, growSeconds: 1.0, damage: 60, spreadPx: 300, aheadPx: 230, behindPx: 160 },
        },
        enrage: { belowHpFraction: 0.5, attackEverySeconds: 1.1 },
      },
    ],
  },
  {
    name: 'Rift Sanctum',
    ground: { base: 0x14211f, alt: 0x1a2b29, speck: 0x0c1615 },
    monsterHp: 2.6,
    // Only a little above map 4, whose crowd already gets close to the 300-monster cap.
    spawnRate: 1.9,
    bossHp: 3,
    xp: 3,
    // Imp weights halved (user, 2026-12-26).
    // Bombling weights give a pack about every 5 s on Normal (user, 2026-12-23; tuning.test.ts checks it).
    mix: [
      { fromSeconds: 0, weights: { ghoul: 3, imp: 1, bombling: 0.5, spitter: 1 } },
      { fromSeconds: 30, weights: { ghoul: 5, imp: 2, bombling: 1.2, shardling: 2, spitter: 2, bloater: 1 } },
      { fromSeconds: 90, weights: { ghoul: 6, imp: 2.5, bombling: 2.05, brute: 4, shardling: 3, spitter: 3, bloater: 3 } },
      { fromSeconds: 240, weights: { ghoul: 5, imp: 3, bombling: 2.15, brute: 5, shardling: 4, spitter: 4, bloater: 4 } },
    ],
    bosses: [
      {
        name: 'The Rift Stalker', look: { model: 'beast', main: 0x3e3158, accent: 0x9a5ae0, glow: 0xd08aff },
        gait: { ...GAIT.prowl, stridesPerSecond: 3.6, rockRad: 0.1 }, // skulks
        xp: 200, hp: 1600, radius: 42, speed: 100, contactDamage: 30,
        preferredRange: 0, attackEverySeconds: 1.6, attacks: ['charge', 'orb', 'charge'],
        charge: { speed: 950, durationSeconds: 0.45 },
        summonAtHpFractions: [], summonType: 'ghoul', summonCount: 0,
        overrides: { windupSeconds: 0.65 },
      },
      {
        name: 'The Pylon Keeper', look: { model: 'caster', main: 0x2a8a88, accent: 0xb060ff, glow: 0xd08aff },
        gait: { ...GAIT.float, hopPx: 4, breatheHz: 1, rockRad: 0.02 }, // humming
        xp: 400, hp: 2500, radius: 36, speed: 85, contactDamage: 30,
        preferredRange: 380, attackEverySeconds: 1.9, attacks: ['pylons', 'orb', 'volley', 'orb', 'nova'],
        charge: null, summonAtHpFractions: [], summonType: 'ghoul', summonCount: 0,
        overrides: { volley: { count: 7, spreadRadians: 1.1 }, nova: { count: 20 }, projectileSpeed: 320 },
      },
      {
        name: 'The Void King', look: { model: 'king', main: 0x2a1a40, accent: 0xb060ff, glow: 0xe0a0ff, extras: ['voidCrown'] },
        gait: { ...GAIT.float, hopPx: 3, breatheHz: 0.25, rockRad: 0.04, breathe: 0.02 }, // a king that floats
        xp: 800, hp: 3400, radius: 52, speed: 95, contactDamage: 35,
        preferredRange: 220, attackEverySeconds: 1.8, attacks: ['pylons', 'orb', 'charge', 'zones', 'orb'],
        charge: { speed: 800, durationSeconds: 0.5 },
        summonAtHpFractions: [0.66, 0.33], summonType: 'bombling', summonCount: 6,
        overrides: {
          windupSeconds: 0.65,
          zones: { count: 6, radiusPx: 80, growSeconds: 1.0, damage: 60, spreadPx: 300, aheadPx: 230, behindPx: 160 },
        },
        enrage: { belowHpFraction: 0.5, attackEverySeconds: 1.1 },
      },
    ],
  },
];
