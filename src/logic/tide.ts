import type { Rect } from './geometry';

// Orb Tide (SPEC.md §4.6): rows of slow orbs sweep across the whole map from one side.
// The wall spans the map edge to edge, so the player has to squeeze through a gap or dash.

export type Side = 'north' | 'east' | 'south' | 'west';

export interface TideRules {
  rows: number;
  /** Distance between rows, along the direction of travel. */
  rowGapPx: number;
  /** Distance between orbs in a row. */
  spacingPx: number;
  speed: number;
  damage: number;
  /** How long the screen edge warns before the orbs appear. */
  warningSeconds: number;
  orbRadius: number;
}

export interface TideOrb {
  x: number;
  y: number;
  /** Direction of travel, radians. */
  angle: number;
  row: number;
  /** Long enough to fly past the far edge of the map. */
  lifetimeSeconds: number;
}

const SIDES: readonly Side[] = ['north', 'east', 'south', 'west'];

export function pickSide(rng: () => number): Side {
  return SIDES[Math.min(SIDES.length - 1, Math.floor(rng() * SIDES.length))]!;
}

/**
 * Orbs for a tide from `side`: the first row just outside the view on that side, later rows
 * further out, each later row shifted by half a step so the player has to weave.
 * `rng` shifts the whole pattern a little, so the gaps aren't always in the same place.
 */
export function tideOrbs(side: Side, world: Rect, view: Rect, rules: TideRules, rng: () => number): TideOrb[] {
  const horizontal = side === 'west' || side === 'east'; // travels along x, so the wall runs along y
  const dir = side === 'west' || side === 'north' ? 1 : -1;
  const angle = horizontal ? (dir > 0 ? 0 : Math.PI) : dir > 0 ? Math.PI / 2 : -Math.PI / 2;

  // Along the wall: the whole map edge. Across: where the first row starts and the map end it flies to.
  const wallStart = horizontal ? world.y : world.x;
  const wallLength = horizontal ? world.height : world.width;
  const margin = rules.orbRadius * 2;
  const firstRow = horizontal
    ? (dir > 0 ? view.x - margin : view.x + view.width + margin)
    : (dir > 0 ? view.y - margin : view.y + view.height + margin);
  const farEdge = horizontal
    ? (dir > 0 ? world.x + world.width : world.x)
    : (dir > 0 ? world.y + world.height : world.y);

  const phase = rng() * rules.spacingPx;
  const orbs: TideOrb[] = [];
  for (let row = 0; row < rules.rows; row++) {
    const across = firstRow - dir * row * rules.rowGapPx;
    const lifetimeSeconds = (Math.abs(farEdge - across) + margin) / rules.speed;
    const shift = (phase + (row % 2) * (rules.spacingPx / 2)) % rules.spacingPx;
    for (let along = wallStart + shift; along <= wallStart + wallLength; along += rules.spacingPx) {
      orbs.push(horizontal ? { x: across, y: along, angle, row, lifetimeSeconds } : { x: along, y: across, angle, row, lifetimeSeconds });
    }
  }
  return orbs;
}
