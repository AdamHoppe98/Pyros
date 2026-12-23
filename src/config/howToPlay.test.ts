import { describe, expect, it } from 'vitest';
import { DEFAULT_BINDINGS, rebind } from '../logic/keybinds';
import { howToPlayPages } from './howToPlay';
import { MAPS } from './maps';

const allText = (keys = DEFAULT_BINDINGS) => howToPlayPages(keys).flatMap((p) => [p.title, ...p.lines]).join('\n');

describe('How to Play texts', () => {
  it('has the five approved pages (user, 2026-12-23)', () => {
    expect(howToPlayPages(DEFAULT_BINDINGS).map((p) => p.title)).toEqual(['The goal', 'Moving', 'Fighting', 'Staying alive', 'Getting stronger']);
  });

  it('shows the real numbers', () => {
    expect(allText()).toContain('start with 3:00');
    expect(allText()).toContain('adds 3:00');
    expect(allText()).toContain('25 HP and 25 shield');
    expect(allText()).toContain('50% of it when you lose');
  });

  it('follows the key bindings', () => {
    expect(allText()).toContain('WASD');
    const changed = allText(rebind(rebind(DEFAULT_BINDINGS, 'dash', 'SHIFT'), 'greatFireball', 'ONE'));
    expect(changed).toContain('SHIFT is your Flame Dash');
    expect(changed).toContain('Press 1 for');
  });

  it('leaves the boss mechanics for the player to find out (user)', () => {
    const text = allText().toLowerCase();
    for (const word of ['charge', 'pylon', 'eruption', 'tide', 'enrage', 'orb', 'volley']) expect(text).not.toContain(word);
    for (const map of MAPS) for (const boss of map.bosses) expect(text).not.toContain(boss.name.toLowerCase());
  });
});
