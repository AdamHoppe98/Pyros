// Key bindings (SPEC.md §8, Controls screen). Keys are Phaser key names ('W', 'SPACE', 'ONE'…),
// kept as plain strings so these rules stay free of Phaser. Every action has exactly one key and
// no key does two things. Esc (pause, back) and the arrow keys (always move) can't be bound.

export const ACTIONS = ['up', 'down', 'left', 'right', 'dash', 'greatFireball', 'pyroblast', 'blastWave', 'meteor', 'fireTotem', 'shieldPotion'] as const;
export type Action = (typeof ACTIONS)[number];
export type KeyBindings = Record<Action, string>;

export const DEFAULT_BINDINGS: KeyBindings = {
  up: 'W', down: 'S', left: 'A', right: 'D', dash: 'SPACE', greatFireball: 'Q', pyroblast: 'E', blastWave: 'F', meteor: 'R', fireTotem: 'V', shieldPotion: 'C',
};

const DIGITS = ['ZERO', 'ONE', 'TWO', 'THREE', 'FOUR', 'FIVE', 'SIX', 'SEVEN', 'EIGHT', 'NINE'];
const BINDABLE = new Set([
  ...'ABCDEFGHIJKLMNOPQRSTUVWXYZ'.split(''),
  ...DIGITS,
  'SPACE', 'SHIFT', 'CTRL', 'ALT', 'TAB', 'ENTER', 'BACKSPACE',
]);

export function isBindableKey(key: string): boolean {
  return BINDABLE.has(key);
}

/** Bind `key` to `action`. If another action had that key, the two swap keys. */
export function rebind(bindings: KeyBindings, action: Action, key: string): KeyBindings {
  if (!isBindableKey(key)) return bindings;
  const next = { ...bindings, [action]: key };
  const other = ACTIONS.find((a) => a !== action && bindings[a] === key);
  if (other) next[other] = bindings[action];
  return next;
}

/** Bindings read from a save: anything unknown, missing, unbindable or doubled resets to the defaults. */
export function sanitizeBindings(raw: unknown): KeyBindings {
  if (typeof raw !== 'object' || raw === null) return { ...DEFAULT_BINDINGS };
  const entries = Object.entries(raw as Record<string, unknown>);
  const known = new Set<string>(ACTIONS);
  const valid =
    entries.length === ACTIONS.length &&
    entries.every(([action, key]) => known.has(action) && typeof key === 'string' && isBindableKey(key)) &&
    new Set(entries.map(([, key]) => key)).size === ACTIONS.length;
  return valid ? (Object.fromEntries(entries) as KeyBindings) : { ...DEFAULT_BINDINGS };
}

/**
 * Bindings from before `action` existed: give it `preferred`, or the first free letter if that's
 * taken. Anything else wrong is left for sanitizeBindings to catch.
 */
export function addAction(raw: unknown, action: Action, preferred: string): unknown {
  if (typeof raw !== 'object' || raw === null || action in raw) return raw;
  const used = new Set(Object.values(raw as Record<string, unknown>));
  const key = used.has(preferred) ? 'ABCDEFGHIJKLMNOPQRSTUVWXYZ'.split('').find((k) => !used.has(k)) : preferred;
  return { ...(raw as Record<string, unknown>), [action]: key };
}

/** The four move keys in one word: "WASD", or "I/J/SHIFT/L" when one has a longer name. */
export function moveKeysLabel(k: KeyBindings): string {
  const move = [k.up, k.left, k.down, k.right].map(keyLabel);
  return move.join(move.every((m) => m.length === 1) ? '' : '/');
}

/** How a key is shown: digits as numbers, everything else by its name. */
export function keyLabel(key: string): string {
  const digit = DIGITS.indexOf(key);
  return digit >= 0 ? String(digit) : key;
}
