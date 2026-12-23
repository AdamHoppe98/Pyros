import { describe, expect, it } from 'vitest';
import { dashProgress, fullDash, hurryDash, rechargeDash, spendDash } from './dash';

const CD = 2.5;

describe('dash with one charge', () => {
  it('is a plain cooldown', () => {
    const used = spendDash(fullDash(1), 10, 1)!;
    expect(spendDash(used, 11, 1)).toBeNull();
    expect(rechargeDash(used, 12.4, 1, CD).charges).toBe(0);
    expect(rechargeDash(used, 12.5, 1, CD).charges).toBe(1);
    expect(dashProgress(used, 11.25, 1, CD)).toBeCloseTo(0.5);
  });
});

describe('Double Dash', () => {
  it('stores two dashes that come back one at a time', () => {
    const one = spendDash(fullDash(2), 10, 2)!;
    const none = spendDash(one, 10.2, 2)!;
    expect(none.charges).toBe(0);
    expect(spendDash(none, 10.4, 2)).toBeNull();
    expect(rechargeDash(none, 12.5, 2, CD).charges).toBe(1);
    expect(rechargeDash(none, 14.9, 2, CD).charges).toBe(1);
    expect(rechargeDash(none, 15, 2, CD).charges).toBe(2);
  });

  it('keeps the progress of the charge coming back when the second one is used', () => {
    const one = spendDash(fullDash(2), 10, 2)!;
    const none = spendDash(one, 12, 2)!;
    expect(rechargeDash(none, 12.5, 2, CD).charges).toBe(1);
  });

  it('never holds more than two, and starts a fresh cooldown after a long wait', () => {
    const full = rechargeDash(spendDash(fullDash(2), 10, 2)!, 100, 2, CD);
    expect(full.charges).toBe(2);
    const used = spendDash(full, 100, 2)!;
    expect(rechargeDash(used, 101, 2, CD).charges).toBe(1);
  });
});

describe('Hot Feet', () => {
  it('brings the next charge back sooner, and does not pre-charge a full dash', () => {
    const used = hurryDash(spendDash(fullDash(1), 10, 1)!, 0.5);
    expect(rechargeDash(used, 12, 1, CD).charges).toBe(1);
    const after = spendDash(hurryDash(fullDash(1), 0.5), 10, 1)!;
    expect(rechargeDash(after, 12, 1, CD).charges).toBe(0);
  });
});
