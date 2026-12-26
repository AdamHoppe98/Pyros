import { describe, expect, it } from 'vitest';
import { ACTIONS, addAction, DEFAULT_BINDINGS, isBindableKey, keyLabel, rebind, sanitizeBindings } from './keybinds';

describe('key bindings (SPEC.md §8, Controls)', () => {
  it('default to WASD, Space, Q, E, F, R, V, C', () => {
    expect(DEFAULT_BINDINGS).toEqual({
      up: 'W', down: 'S', left: 'A', right: 'D', dash: 'SPACE', greatFireball: 'Q', pyroblast: 'E', blastWave: 'F', meteor: 'R', fireTotem: 'V', shieldPotion: 'C',
    });
  });

  it('bind a free key to an action', () => {
    const next = rebind(DEFAULT_BINDINGS, 'greatFireball', 'R');
    expect(next.greatFireball).toBe('R');
    expect(next.pyroblast).toBe('E');
  });

  it('swap when the key is already used, so no key does two things and nothing is unbound', () => {
    const next = rebind(DEFAULT_BINDINGS, 'dash', 'Q');
    expect(next.dash).toBe('Q');
    expect(next.greatFireball).toBe('SPACE');
    expect(new Set(Object.values(next)).size).toBe(ACTIONS.length);
  });

  it("won't bind Esc or the arrow keys: Esc pauses and the arrows always move", () => {
    for (const key of ['ESC', 'UP', 'DOWN', 'LEFT', 'RIGHT']) {
      expect(isBindableKey(key)).toBe(false);
      expect(rebind(DEFAULT_BINDINGS, 'dash', key)).toEqual(DEFAULT_BINDINGS);
    }
  });

  it('accepts letters, digits and the usual modifier keys', () => {
    for (const key of ['R', 'Z', 'ONE', 'ZERO', 'SHIFT', 'CTRL', 'ALT', 'TAB', 'SPACE']) expect(isBindableKey(key)).toBe(true);
    expect(isBindableKey('NOPE')).toBe(false);
  });

  it('reads saved bindings back, and falls back to the defaults when they are broken', () => {
    const custom = rebind(DEFAULT_BINDINGS, 'dash', 'SHIFT');
    expect(sanitizeBindings(custom)).toEqual(custom);
    expect(sanitizeBindings(undefined)).toEqual(DEFAULT_BINDINGS);
    expect(sanitizeBindings({ ...custom, dash: 'ESC' })).toEqual(DEFAULT_BINDINGS);
    expect(sanitizeBindings({ ...custom, dash: 'Q' })).toEqual(DEFAULT_BINDINGS); // duplicate
    const { blastWave: _, ...missing } = custom;
    expect(sanitizeBindings(missing)).toEqual(DEFAULT_BINDINGS);
    expect(sanitizeBindings({ ...custom, jump: 'J' })).toEqual(DEFAULT_BINDINGS); // unknown action
  });

  it('shows keys the way players know them', () => {
    expect(keyLabel('SPACE')).toBe('SPACE');
    expect(keyLabel('ONE')).toBe('1');
    expect(keyLabel('Q')).toBe('Q');
  });
});

describe('addAction (a new action in an old save)', () => {
  const { meteor: _, ...old } = DEFAULT_BINDINGS;

  it('takes its preferred key when free', () => {
    expect(addAction(old, 'meteor', 'R')).toEqual(DEFAULT_BINDINGS);
  });

  it('takes the first free letter when the preferred key is bound', () => {
    expect(addAction({ ...old, dash: 'R' }, 'meteor', 'R')).toEqual({ ...old, dash: 'R', meteor: 'B' });
  });
});
