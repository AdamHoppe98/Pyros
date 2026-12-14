import type { KeyValueStore } from '../logic/save';

/** The browser's localStorage, or a do-nothing store where it's blocked (reading it can throw). */
export function browserStore(): KeyValueStore {
  try {
    return window.localStorage;
  } catch {
    return { getItem: () => null, setItem: () => {} };
  }
}
