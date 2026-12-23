import { keyLabel, moveKeysLabel, type KeyBindings } from '../logic/keybinds';
import { MILESTONES } from './milestones';
import { TUNING } from './tuning';

// Texts for How to Play (SPEC.md §8). It explains the game, not how the bosses fight: that's for
// the player to find out. Numbers come from the tuning, keys from the player's bindings.

/** Which little scene plays next to the text. */
export type HowToDemo = 'goal' | 'move' | 'fight' | 'alive' | 'stronger';

export interface HowToPage {
  title: string;
  demo: HowToDemo;
  lines: string[];
}

const clock = (seconds: number) => `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, '0')}`;

export function howToPlayPages(keys: KeyBindings): HowToPage[] {
  const { run, player, chests, cauterize, progression } = TUNING;
  return [
    {
      title: 'The goal', demo: 'goal',
      lines: [
        `Kill ${run.bossCount} bosses to win the run. The first one is there from the start, and the next comes as soon as one dies.`,
        `You start with ${clock(run.startClockSeconds)} on the clock. Each boss you kill adds ${clock(run.bossKillBonusSeconds)}.`,
        'You lose if the clock or your HP hits zero.',
      ],
    },
    {
      title: 'Moving', demo: 'move',
      lines: [
        `Walk with ${moveKeysLabel(keys)} or the arrow keys. Keep moving: monsters come from every side.`,
        `${keyLabel(keys.dash)} is your Flame Dash, a quick burst the way you're moving.`,
        'Nothing can hurt you during the dash, so you can go straight through danger.',
      ],
    },
    {
      title: 'Fighting', demo: 'fight',
      lines: [
        'Your fireballs fire and aim by themselves.',
        `Press ${keyLabel(keys.greatFireball)} for the Great Fireball. It flies through everything in its way.`,
        'More abilities come from talents. Each has a box at the bottom of the screen that shows its key and when it\'s ready.',
        'The Character page explains how your attacks pick a target.',
      ],
    },
    {
      title: 'Staying alive', demo: 'alive',
      lines: [
        `Each kill heals you ${cauterize.healPerKill} HP, and a boss kill ${cauterize.bossHeal} HP.`,
        `Chests give ${chests.heal} HP and ${chests.shield} shield. Gold arrows point to them.`,
        `Shield takes damage before your HP does. It can hold up to ${Math.round(player.shieldCapFraction * 100)}% of your max HP.`,
      ],
    },
    {
      title: 'Getting stronger', demo: 'stronger',
      lines: [
        `Kills and chests give XP. You keep it when you win, and ${Math.round(progression.xpKeptOnLoss * 100)}% of it when you lose.`,
        'Each level gives a talent point to spend on the Talents page.',
        `Levels ${MILESTONES[0].level}, ${MILESTONES[1].level} and ${MILESTONES[2].level} also unlock a Milestone: a perk you keep for good.`,
        'Win a map to open the next one.',
      ],
    },
  ];
}
