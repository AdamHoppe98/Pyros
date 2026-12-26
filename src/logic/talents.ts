import { TALENTS, type TalentDef, type TalentId } from '../config/talentTree';
import { TUNING } from '../config/tuning';

// Talent tree rules (SPEC.md §6.2): a few points to start with, then one per level after 1. A row opens when the rows
// above it hold 3 points per row in total (3 for row 2, 6 for row 3, …), split any way.
// Some talents also need another talent first (Fire Ward needs Pyroblast).
// Refunds may never leave points in a locked row or in a talent whose requirement is gone.

export type TalentPoints = Partial<Record<TalentId, number>>;

const BY_ID = new Map<string, TalentDef>(TALENTS.map((t) => [t.id, t]));

/** Every point the whole tree can hold. */
export const TREE_POINTS = TALENTS.reduce((sum, t) => sum + t.maxPoints, 0);

export function pointsSpent(points: TalentPoints): number {
  return Object.values(points).reduce((sum, p) => sum + (p ?? 0), 0);
}

export function pointsAvailable(level: number, points: TalentPoints): number {
  return TUNING.talents.startingPoints + Math.max(0, level - 1) - pointsSpent(points);
}

/** Points spent in all rows above `row`. */
function pointsAbove(points: TalentPoints, row: number): number {
  return TALENTS.filter((t) => t.row < row).reduce((sum, t) => sum + (points[t.id] ?? 0), 0);
}

/** Points the rows above must hold in total before `row` opens. */
export function pointsToUnlockRow(row: number): number {
  return TUNING.talents.rowUnlockPoints * row;
}

export function isRowUnlocked(points: TalentPoints, row: number): boolean {
  if (row <= 0) return true;
  return isRowUnlocked(points, row - 1) && pointsAbove(points, row) >= pointsToUnlockRow(row);
}

/** A talent can take points: its row is open and the talent it needs (if any) has a point. */
export function isTalentOpen(points: TalentPoints, id: TalentId): boolean {
  const def = BY_ID.get(id);
  if (!def) return false;
  return isRowUnlocked(points, def.row) && (!def.requires || (points[def.requires] ?? 0) > 0);
}

/** Every talent with points is open. */
function isValid(points: TalentPoints): boolean {
  return TALENTS.every((t) => !(points[t.id] ?? 0) || isTalentOpen(points, t.id));
}

export function canSpend(level: number, points: TalentPoints, id: TalentId): boolean {
  const def = BY_ID.get(id);
  if (!def) return false;
  return pointsAvailable(level, points) > 0 && (points[id] ?? 0) < def.maxPoints && isTalentOpen(points, id);
}

export function spend(level: number, points: TalentPoints, id: TalentId): TalentPoints {
  return canSpend(level, points, id) ? { ...points, [id]: (points[id] ?? 0) + 1 } : points;
}

export function canRefund(points: TalentPoints, id: TalentId): boolean {
  if (!(points[id] ?? 0)) return false;
  return isValid(withOneLess(points, id));
}

export function refund(points: TalentPoints, id: TalentId): TalentPoints {
  return canRefund(points, id) ? withOneLess(points, id) : points;
}

function withOneLess(points: TalentPoints, id: TalentId): TalentPoints {
  const next = { ...points, [id]: (points[id] ?? 0) - 1 };
  if (next[id] === 0) delete next[id];
  return next;
}

/** Drops unknown talents and bad values, and lowers a talent to its max (a talent can get smaller). */
function knownTalents(raw: unknown): TalentPoints {
  if (typeof raw !== 'object' || raw === null) return {};
  const points: TalentPoints = {};
  for (const [id, value] of Object.entries(raw as Record<string, unknown>)) {
    const def = BY_ID.get(id);
    if (!def || !Number.isInteger(value) || (value as number) <= 0) continue;
    points[def.id] = Math.min(value as number, def.maxPoints);
  }
  return points;
}

/**
 * Cleans talents read from a save, and starts over if the result spends more than the level
 * allows or leaves points in a locked talent.
 */
export function sanitizeTalents(raw: unknown, level: number): TalentPoints {
  const points = knownTalents(raw);
  return pointsAvailable(level, points) < 0 || !isValid(points) ? {} : points;
}

/**
 * For builds from an older tree: refunds only the talents that are no longer open (a removed
 * talent's points may have held their row open) and keeps the rest.
 */
export function keepOpenTalents(raw: unknown, level: number): TalentPoints {
  const points = knownTalents(raw);
  const kept: TalentPoints = {};
  // From the top row down, so each talent is checked against what stays above it.
  for (const t of [...TALENTS].sort((a, b) => a.row - b.row)) {
    if (points[t.id] && isTalentOpen(kept, t.id)) kept[t.id] = points[t.id];
  }
  return sanitizeTalents(kept, level);
}

/** Quick Wave: seconds off Blast Wave's cooldown once its ring has hit `hits` enemies. */
export function quickWaveCutSeconds(hits: number): number {
  const { quickWaveSecondsPerHit, quickWaveMaxSeconds } = TUNING.talents;
  return Math.min(quickWaveMaxSeconds, quickWaveSecondsPerHit * hits);
}

export interface TalentEffects {
  maxHp: number;
  greatFireballCooldownSeconds: number;
  greatFireballDamageMult: number;
  overcharge: boolean;
  dashShield: number;
  /** Hot Feet: seconds off the dash cooldown per touch attack that hits you. */
  dashCutPerTouchSeconds: number;
  autoAttackDamageMult: number;
  twinFlame: boolean;
  blastWave: boolean;
  quickWave: boolean;
  pyroblast: boolean;
  autoAttackIntervalSeconds: number;
  blastWaveRadiusPx: number;
  /** Scorched Earth: the dash, Blast Wave and Pyroblast leave burning ground. */
  scorchedEarth: boolean;
  ricochetBounces: number;
  twinOrbs: boolean;
  meteor: boolean;
  /** Combustion: the chance (0–1) that a dying monster explodes. */
  combustionChance: number;
  meteorShower: boolean;
  fireTotem: boolean;
  /** Great Fireball and Pyroblast hits burn on. */
  ignite: boolean;
  /** Blast Wave sucks enemies to where it was cast. */
  backdraft: boolean;
  /** Thick Skin: every hit on you is multiplied by this. */
  damageTakenMult: number;
  /** Immune to all damage while casting Pyroblast. */
  fireWard: boolean;
}

/** What the spent points do in a run. */
export function talentEffects(points: TalentPoints): TalentEffects {
  const p = (id: TalentId) => points[id] ?? 0;
  const t = TUNING.talents;
  return {
    maxHp: TUNING.player.maxHp + t.toughenedHpPerPoint * p('toughened'),
    greatFireballCooldownSeconds: TUNING.greatFireball.cooldownSeconds - t.quickFuseSecondsPerPoint * p('quickFuse'),
    greatFireballDamageMult: 1 + t.biggerBangDamagePerPoint * p('biggerBang'),
    overcharge: p('overcharge') > 0,
    dashShield: t.flameGuardShieldPerPoint * p('flameGuard'),
    dashCutPerTouchSeconds: t.hotFeetSecondsPerHit * p('hotFeet'),
    autoAttackDamageMult: 1 + t.hotterFlamesDamagePerPoint * p('hotterFlames'),
    twinFlame: p('twinFlame') > 0,
    blastWave: p('blastWave') > 0,
    quickWave: p('quickWave') > 0,
    pyroblast: p('pyroblast') > 0,
    autoAttackIntervalSeconds: TUNING.fireball.intervalSeconds * (1 - t.rapidFireIntervalPerPoint * p('rapidFire')),
    blastWaveRadiusPx: TUNING.blastWave.radiusPx + t.wideWaveRadiusPerPoint * p('wideWave'),
    scorchedEarth: p('scorchedEarth') > 0,
    ricochetBounces: p('ricochet'),
    twinOrbs: p('twinOrbs') > 0,
    meteor: p('meteor') > 0,
    combustionChance: TUNING.combustion.chancePerPoint * p('combustion'),
    meteorShower: p('meteorShower') > 0,
    fireTotem: p('fireTotem') > 0,
    ignite: p('ignite') > 0,
    backdraft: p('backdraft') > 0,
    damageTakenMult: 1 - t.thickSkinReductionPerPoint * p('thickSkin'),
    fireWard: p('fireWard') > 0,
  };
}

