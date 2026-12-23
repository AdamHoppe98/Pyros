# Tasks

What's next for Pyros, in order. Decided game rules live in `SPEC.md`; a task moves there when it's built.
Items marked [P] are Claude's proposals, open to change.

## 1. How to Play screen (tutorial)

User, 2026-12-23: a menu page that explains how to play and how the game works. **It doesn't explain boss mechanics.**

- [ ] Texts in `src/config/howToPlay.ts`, numbers from `TUNING`, with a test (like `character.ts`)
- [ ] `HowToPlayScene`: 5 pages in the shared panel, ◀ ▶ or arrow keys, page dots, Esc goes back
- [ ] "How to Play" row on the start screen, placed first after the map row [P]
- [ ] First start on a new save: a small "New here? Read How to Play" hint [P]
- [ ] Spec §8, browser check of every page and of changed key bindings

Pages [P], each with a few short lines and the game's own sprites moving beside them:

1. **The goal:** kill 3 bosses before the clock runs out. Each boss kill adds 3:00. You lose at 0:00 or 0 HP.
2. **Moving:** move keys and Flame Dash. Nothing can hurt you during the dash.
3. **Fighting:** fireballs fire on their own; abilities go on keys; new ones come from talents. Shows your own keys.
4. **Staying alive:** HP and shield, chests and the gold arrows that point to them, healing from kills.
5. **Getting stronger:** XP and levels, talent points, half the XP kept after a loss, winning opens the next map.

The Character screen keeps the details (targeting, Cauterize); page 3 points to it.

## 2. Level perks

User, 2026-12-23: a perk at levels 10, 20 and 30. Name [P]: **Milestones**. They unlock by themselves and cost no talent points [P].

- [ ] Pick the name, the level 10 perk and the level 30 perk (user)
- [ ] Rules in `src/logic/` with tests: which perks a level has, potion cooldown, chest cut
- [ ] **Level 20, Shield Potion:** +50 shield, 2 min cooldown, each chest takes 30 s off
- [ ] Its key and HUD box, only shown once unlocked. New binding, so a save version bump and migration
- [ ] Show the perks and their levels on the Character screen, and "Milestone unlocked" on the results screen [P]
- [ ] Test mode has every perk [P]

## 3. Favicon

- [ ] A flame in the game's pixel style, as the browser tab icon (`index.html` has an empty one now)

## 4. More talents

- [ ] Pick from the ideas (user), then place them. Free slots: one each in rows 5, 7 and 8
