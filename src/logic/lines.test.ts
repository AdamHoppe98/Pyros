import { describe, expect, it } from 'vitest';
import { isOnLine, lineProgress, placeLines, type IceLine } from './lines';

const opts = { count: 4, gapPx: 150, lengthPx: 1800 };
const player = { x: 1000, y: 1000 };

describe('Shatter Lines (SPEC.md §4.6)', () => {
  it('places parallel lines, gapPx apart, one right through the player', () => {
    const lines = placeLines(player, 0, opts, () => 0.5);
    expect(lines).toHaveLength(4);
    // Angle 0: horizontal lines, so they differ only in y.
    const ys = lines.map((l) => l.y1).sort((a, b) => a - b);
    for (let i = 1; i < ys.length; i++) expect(ys[i]! - ys[i - 1]!).toBeCloseTo(150);
    expect(ys).toContain(1000);
    for (const l of lines) expect(l.x2 - l.x1).toBeCloseTo(1800);
  });

  it('puts the player on a random one of the lines, not always the middle', () => {
    const firstLine = placeLines(player, 0, opts, () => 0);
    const lastLine = placeLines(player, 0, opts, () => 0.99);
    expect(Math.min(...firstLine.map((l) => l.y1))).toBe(1000);
    expect(Math.max(...lastLine.map((l) => l.y1))).toBe(1000);
  });

  const line: IceLine = { x1: 0, y1: 0, x2: 1000, y2: 0, halfWidth: 22, startAt: 0, detonateAt: 1200, damage: 25 };

  it('hits a body that touches the line, not one in the gap', () => {
    expect(isOnLine(line, { x: 500, y: 30 }, 16)).toBe(true); // 30 - 16 = 14 < 22
    expect(isOnLine(line, { x: 500, y: 40 }, 16)).toBe(false);
    expect(isOnLine(line, { x: 1030, y: 0 }, 16)).toBe(false); // past the end
  });

  it('fills from 0 to 1 until it bursts', () => {
    expect(lineProgress(line, 0)).toBe(0);
    expect(lineProgress(line, 600)).toBeCloseTo(0.5);
    expect(lineProgress(line, 2000)).toBe(1);
  });
});
