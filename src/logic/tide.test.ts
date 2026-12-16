import { describe, expect, it } from 'vitest';
import { pickSide, tideOrbs, type TideRules } from './tide';

const world = { x: 0, y: 0, width: 4000, height: 4000 };
const view = { x: 1000, y: 1500, width: 1280, height: 720 };
const rules: TideRules = { rows: 2, rowGapPx: 140, spacingPx: 80, speed: 150, damage: 15, warningSeconds: 1.2, orbRadius: 12 };
const noOffset = () => 0;

describe('Orb Tide layout (SPEC.md §4.6)', () => {
  it('from the west: rows start left of the view and fly east across the whole map', () => {
    const orbs = tideOrbs('west', world, view, rules, noOffset);
    for (const o of orbs) {
      expect(o.x).toBeLessThan(view.x);
      expect(o.angle).toBe(0);
      // Lives long enough to leave the map on the far side.
      expect(o.x + rules.speed * o.lifetimeSeconds).toBeGreaterThan(world.x + world.width);
    }
  });

  it('spans the whole map edge to edge, so you cannot run around it', () => {
    const row0 = tideOrbs('west', world, view, rules, noOffset).filter((o) => o.row === 0);
    const ys = row0.map((o) => o.y).sort((a, b) => a - b);
    expect(ys[0]!).toBeLessThanOrEqual(world.y + rules.spacingPx);
    expect(ys.at(-1)!).toBeGreaterThanOrEqual(world.y + world.height - rules.spacingPx);
    // Evenly spaced: every gap is the spacing.
    for (let i = 1; i < ys.length; i++) expect(ys[i]! - ys[i - 1]!).toBeCloseTo(rules.spacingPx);
  });

  it('leaves gaps wide enough for the player (32 px) to squeeze through', () => {
    const gap = rules.spacingPx - 2 * rules.orbRadius;
    expect(gap).toBeGreaterThan(32);
  });

  it('shifts the second row by half a step and puts it further out', () => {
    const orbs = tideOrbs('west', world, view, rules, noOffset);
    const row0 = orbs.filter((o) => o.row === 0);
    const row1 = orbs.filter((o) => o.row === 1);
    expect(row1[0]!.y - row0[0]!.y).toBeCloseTo(rules.spacingPx / 2);
    expect(row0[0]!.x - row1[0]!.x).toBeCloseTo(rules.rowGapPx);
  });

  it('comes from each side and moves the opposite way', () => {
    const cases = [
      ['east', Math.PI, (o: { x: number }) => o.x > view.x + view.width],
      ['north', Math.PI / 2, (o: { y: number }) => o.y < view.y],
      ['south', -Math.PI / 2, (o: { y: number }) => o.y > view.y + view.height],
    ] as const;
    for (const [side, angle, outside] of cases) {
      const orbs = tideOrbs(side, world, view, rules, noOffset);
      expect(orbs.length).toBeGreaterThan(0);
      for (const o of orbs) {
        expect(o.angle).toBeCloseTo(angle);
        expect(outside(o)).toBe(true);
      }
    }
  });

  it('has as many rows as the rules say', () => {
    const three = tideOrbs('west', world, view, { ...rules, rows: 3 }, noOffset);
    expect(new Set(three.map((o) => o.row)).size).toBe(3);
  });

  it('picks every side', () => {
    const sides = new Set([0, 0.3, 0.6, 0.9].map((r) => pickSide(() => r)));
    expect(sides).toEqual(new Set(['north', 'east', 'south', 'west']));
  });
});
