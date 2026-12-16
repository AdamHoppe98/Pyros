import { describe, expect, it } from 'vitest';
import { isMapUnlocked, nextMapAfter, unlockAfterWin } from './maps';

describe('map unlocking', () => {
  it('map 1 is always open', () => {
    expect(isMapUnlocked(0, 0, false)).toBe(true);
    expect(isMapUnlocked(1, 0, false)).toBe(false);
  });

  it('a win unlocks the next map', () => {
    expect(unlockAfterWin(0, 0, 3)).toBe(1);
    expect(unlockAfterWin(1, 1, 3)).toBe(2);
  });

  it('winning an earlier map changes nothing', () => {
    expect(unlockAfterWin(2, 0, 3)).toBe(2);
  });

  it('stops at the last map', () => {
    expect(unlockAfterWin(2, 2, 3)).toBe(2);
  });

  it('test mode opens every map', () => {
    expect(isMapUnlocked(2, 0, true)).toBe(true);
  });
});

describe('next map after a run (SPEC.md §4.5)', () => {
  it('is the following map after a win', () => {
    expect(nextMapAfter('won', 0, 3)).toBe(1);
    expect(nextMapAfter('won', 1, 3)).toBe(2);
  });

  it("doesn't exist after the last map", () => {
    expect(nextMapAfter('won', 2, 3)).toBeNull();
  });

  it("doesn't exist after a loss", () => {
    expect(nextMapAfter('lost', 0, 3)).toBeNull();
  });
});
