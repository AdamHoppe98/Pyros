import { describe, expect, it } from 'vitest';
import { advanceStride, chargePose, feetOffset, movePose, REST_POSE, windupPose, withHit, withSwell, withTremble, type MotionStyle } from './motion';

const style: MotionStyle = { stridesPerSecond: 4, hopPx: 3, squash: 0.2, rockRad: 0.1, breathe: 0.05, breatheHz: 1 };

describe('advanceStride', () => {
  it('takes steps in proportion to speed', () => {
    expect(advanceStride(0, 1, 1, style)).toBe(4);
    expect(advanceStride(0, 1, 0.5, style)).toBe(2);
  });

  it('stands still at zero speed and never steps faster than full speed', () => {
    expect(advanceStride(1, 1, 0, style)).toBe(1);
    expect(advanceStride(0, 1, 3, style)).toBe(4);
  });
});

describe('movePose', () => {
  it('is on the ground and squashed as a foot lands', () => {
    const p = movePose(0, 0, 1, style);
    expect(p.dy).toBeCloseTo(0);
    expect(p.scaleY).toBeCloseTo(0.8);
    expect(p.scaleX).toBeGreaterThan(1);
  });

  it('is highest and stretched halfway through a step', () => {
    const p = movePose(0.5, 0, 1, style);
    expect(p.dy).toBeCloseTo(-3);
    expect(p.scaleY).toBeGreaterThan(1);
  });

  it('keeps its volume (wider when shorter)', () => {
    for (const s of [0, 0.2, 0.5, 0.9]) {
      const p = movePose(s, 0.3, 0.7, style);
      expect(p.scaleX * p.scaleY).toBeCloseTo(1);
    }
  });

  it('rocks to opposite sides on alternate steps', () => {
    expect(movePose(0.5, 0, 1, style).angle).toBeCloseTo(0.1);
    expect(movePose(1.5, 0, 1, style).angle).toBeCloseTo(-0.1);
  });

  it('only breathes when standing still', () => {
    const p = movePose(0, 0.25, 0, style); // top of the breath
    expect(p.dy).toBeCloseTo(0);
    expect(p.angle).toBeCloseTo(0);
    expect(p.scaleY).toBeCloseTo(1.05);
  });

  it('spins while moving if the style says so', () => {
    const spinner = { ...style, rockRad: 0, spinRadPerSecond: 2 };
    expect(movePose(0, 0.5, 1, spinner).angle).toBeCloseTo(1);
    expect(movePose(0, 0.5, 0, spinner).angle).toBe(0);
  });
});

describe('movePose for floaters', () => {
  const floater: MotionStyle = { stridesPerSecond: 2, hopPx: 6, squash: 0.3, rockRad: 0.1, breathe: 0.05, breatheHz: 1 };
  const f = { ...floater, float: true };

  it('bobs between the ground and hopPx, also while standing still', () => {
    expect(movePose(0, 0.25, 0, f).dy).toBeCloseTo(-6);
    expect(movePose(0, 0.75, 0, f).dy).toBeCloseTo(0);
    expect(movePose(0, 0.75, 1, f).dy).toBeCloseTo(0);
  });

  it('never squashes on landing, whatever its squash', () => {
    expect(movePose(0, 0, 1, f).scaleY).toBeCloseTo(1);
    expect(movePose(0, 0, 1, floater).scaleY).toBeLessThan(1);
  });

  it('sways only while moving', () => {
    expect(movePose(0.5, 0, 1, f).angle).toBeCloseTo(0.1);
    expect(movePose(0.5, 0, 0, f).angle).toBeCloseTo(0);
  });
});

describe('withHit', () => {
  const hit = { squash: 0.2, seconds: 0.1 };

  it('squashes wide right after the hit and fades back', () => {
    expect(withHit(REST_POSE, 0, hit).scaleX).toBeCloseTo(1.2);
    expect(withHit(REST_POSE, 0, hit).scaleY).toBeCloseTo(0.8);
    expect(withHit(REST_POSE, 0.05, hit).scaleX).toBeCloseTo(1.1);
    expect(withHit(REST_POSE, 0.2, hit)).toBe(REST_POSE);
  });
});

describe('withTremble and withSwell', () => {
  it('trembles only with some amount', () => {
    expect(withTremble(REST_POSE, 0, 0.123, { px: 2, hz: 20 }).dx).toBe(0);
    const p = withTremble(REST_POSE, 1, 1 / 80, { px: 2, hz: 20 }); // quarter cycle
    expect(p.dx).toBeCloseTo(2);
  });

  it('swells evenly', () => {
    const p = withSwell(REST_POSE, 0.1);
    expect(p.scaleX).toBeCloseTo(1.1);
    expect(p.scaleY).toBeCloseTo(1.1);
  });
});

describe('boss poses', () => {
  it('crouches lower as the windup goes on', () => {
    expect(windupPose(0, 0.15).scaleY).toBe(1);
    expect(windupPose(1, 0.15).scaleY).toBeCloseTo(0.85);
    expect(windupPose(2, 0.15).scaleY).toBeCloseTo(0.85);
  });

  it('stretches along a charge and leans into it', () => {
    const right = chargePose(0, 0.2, 0.2);
    expect(right.scaleX).toBeCloseTo(1.2);
    expect(right.angle).toBeCloseTo(0.2);
    expect(chargePose(Math.PI, 0.2, 0.2).angle).toBeCloseTo(-0.2);
    const down = chargePose(Math.PI / 2, 0.2, 0.2);
    expect(down.scaleY).toBeGreaterThan(1);
    expect(down.angle).toBeCloseTo(0);
  });
});

describe('feetOffset', () => {
  it('moves a squashed sprite down by half of what it lost', () => {
    expect(feetOffset(0.8, 32)).toBeCloseTo(3.2);
    expect(feetOffset(1, 32)).toBe(0);
  });
});
