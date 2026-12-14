# Pyros — Game Spec

Status: **v0.4, approved.** M0 to M4 are done.
Items marked **[PROPOSAL]** are my defaults. Change them if they're wrong.
Section 14 lists the open questions.

## 1. The game in one paragraph

Pyros is a 2D top-down survival action game in the browser. You play a hunched,
half-burnt fire mage with flaming hands. Monsters flood a large arena and your
fireballs fire on their own while you move and trigger fire abilities. A countdown
clock is your lifeline: it starts at 3:00, and the only way to get more time is to
kill bosses. Kill the third boss and you win the run. Let the clock or your HP hit
zero and you lose. XP from each run carries over. It raises your permanent level,
and each level gives a talent point for the talent tree. That tree is the only way
your mage gets stronger.

## 2. Design pillars

1. **Pressure from the clock.** You can't play it safe, because the timer forces you to hunt bosses.
2. **Dodge and fight at the same time.** Basic attacks are automatic, so your attention goes to positioning, dodging boss attacks and timing abilities.
3. **Every run counts.** You always walk away with XP, even from a loss.
4. **The talent tree is the build.** Choices in the tree change how the mage plays, not just how big the numbers are.

## 3. Tech

| Area | Choice |
|---|---|
| Engine | Phaser 4 (4.3 at setup) |
| Language | TypeScript (strict) |
| Build / dev server | Vite |
| Tests | Vitest for game logic (no browser needed) |
| Save data | `localStorage`, versioned JSON |
| Platform | Desktop browser, keyboard + mouse. Mobile and controller are out of scope for now. |
| Art | Pixel art, nearest-neighbour scaling |

Architecture rule: **game rules live in plain TypeScript, separate from Phaser.**
The XP curve, talent rules, run clock, damage math and save format can then be
unit-tested without rendering anything. Phaser scenes read and call into that logic.

## 4. The run

### 4.1 Clock and bosses

- The countdown starts at **3:00**.
- **Boss 1** spawns **2:00** into the run, when 1:00 is left on the clock.
- Killing a boss **adds 3:00** to the countdown.
- The next boss spawns **2:00 after the previous boss dies**. There is never more than one boss alive.
- **Killing Boss 3 wins the run.**
- The clock keeps ticking during boss fights. **[PROPOSAL]**
- **Clock reaches 0:00 → run lost.** Player HP reaches 0 → run lost.

Example: you kill Boss 1 at 2:40. The clock had 0:20 left and goes up to 3:20.
Boss 2 spawns at 4:40, when 1:20 is left. A fast player builds up a time buffer.
A slow player runs out of time.

### 4.2 Regular monsters

- Spawn continuously just outside the camera view, always inside the map bounds.
- Spawn rate and monster toughness go up over the run.
- The difficulty settings scale the rate, the amount and the HP (section 9).
- First version has **3 monster types [PROPOSAL]**:
  - **Ghoul:** basic chaser, average speed and HP.
  - **Imp:** fast, low HP, comes in packs.
  - **Brute:** slow, tanky, hits hard.
  - Later: a ranged type that shoots projectiles.
- Monsters damage the player on contact.

### 4.3 Bosses

- Lots of HP. A boss HP bar is shown at the top of the screen while a boss is alive.
- Every boss attack is **telegraphed** (a red ground marker or a wind-up) so you can always dodge it.
- **[PROPOSAL]** for the first three:
  - **Boss 1, the Charger:** big brute that winds up and charges in a straight line. The charge is fast, and **getting hit by it kills you outright**, whatever your HP or shield. Dash through it or get out of the lane.
  - **Boss 2, the Caster:** keeps its distance and throws volleys and spreads of projectiles.
  - **Boss 3, the Warlord:** combines charges and projectiles, and summons adds when its HP drops low.

### 4.4 Chests

- Give **HP + shield + XP** when you walk into them.
- **[PROPOSAL]** One chest spawns somewhere on the map about every 60 s, marked with an arrow on the edge of the screen. Each boss always drops a chest.
- **Shield** absorbs damage before HP and shows as an overlay on the HP bar. **[PROPOSAL]** Shield doesn't decay and is capped at max HP.

### 4.5 End of run

A results screen shows win or loss, time survived, kills, bosses killed, XP earned,
and any levels gained. Then you go back to the start screen.

## 5. The player

- **Look:** semi-burnt clothes, hunched walk, flaming hands. HP bar (with the shield overlay) right under the sprite.
- **Movement:** WASD / arrow keys.
- **Auto-attack:** fireball on a fixed interval, aimed at the boss while it's in range, otherwise at the nearest monster. Fireballs aimed at the boss fly through monsters, so they always reach it.
- **Abilities:** fire on hotkeys and have cooldowns. They're unlocked through the talent tree's 1-cost nodes.
  - You start with two abilities:
    - **Flame Dash (Space):** a short dash in the direction you're moving. You can't be hit while dashing. Boss dodging is a core mechanic from the first run.
    - **Great Fireball (Q):** a big fireball on a 10 s cooldown. It one-shots a ghoul, flies through everything and hits each enemy once, the boss included. It's aimed like the normal fireball, or straight ahead when nothing is in range. It exists so a level-1 player can clear a path and win a run.
  - Talent abilities go on **E / R / F** **[PROPOSAL]**.
  - Cooldowns are shown in a HUD bar.
- **Healing:** no built-in regen. HP only comes back from **chests** and from **talents** (lifesteal, heal-on-burn, a self-heal ability and so on).
- **Pause:** Esc.

## 6. Progression (persistent, across runs)

### 6.1 XP and levels

- You earn XP from monster kills, bosses and chests during a run. Starting values: 2 per ghoul; 50 / 100 / 200 for bosses 1 / 2 / 3; chests come with M5.
- XP is banked when the run ends: **100% on a win, 50% on a loss [PROPOSAL for the exact %]**.
- The save stores only lifetime XP. Level and progress are calculated from it.
- Max level is **30**. **1 talent point per level gained** (29 points at max level).
- Leveling is fast early and slower later. **[PROPOSAL]** XP needed for the next level = `round(50 × L^1.6)`:

  | Level | XP for next level |
  |---|---|
  | 1 → 2 | 50 |
  | 5 → 6 | ~660 |
  | 10 → 11 | ~1,990 |
  | 20 → 21 | ~6,030 |
  | 29 → 30 | ~10,950 |

  All numbers go in one tuning file and get adjusted by playtesting.

### 6.2 Talent tree

- Organized in **rows**. Each row has **3 nodes**, and each node takes **up to 3 points**.
- Spending **3 points in a row** (split any way) unlocks the next row.
- Some rows also have a **1-cost node**: an ability or a strong passive.
- Points are spent **only on the start screen**, between runs.
- **What the tree contains is deferred.** The first version ships with placeholder talents so the system can be tested.
- **[PROPOSAL]** Free respec on the start screen.

## 7. Battlefield

- **Large bounded map**, about **4000 × 4000 px [PROPOSAL]** (several screens in each direction). The camera follows the player.
- Map edges are solid. The background is a tiled pixel-art ground.
- Obstacles (rocks, ruins) come later. The first version is open ground with edges.

## 8. Screens

1. **Start screen:** level and XP bar, Start Run, Difficulty, Reset Progress (with a confirm step). Talent Tree comes with M5, Settings (volume) with M7. Keyboard (↑/↓, Enter) and mouse both work.
2. **Talent tree screen:** spend and refund points, see level and XP progress.
3. **Game:** world plus HUD (countdown clock, boss HP bar, ability cooldowns, player HP/shield).
4. **Pause** overlay (Esc): Resume, or Quit run. **Quitting counts as a loss** (50% XP kept).
5. **Results** screen.

## 9. Difficulty settings (start screen)

Five steps each (Very low, Low, Normal, High, Very high), Normal by default:
- Monster **amount**: monsters per spawn, ×0.5 to ×2 (above 1 they come in packs)
- **Spawn frequency**: how often spawns happen, ×0.6 to ×1.6
- Monster **HP**: ×0.5 to ×2. This also scales the **bosses**.

The values live in `TUNING.difficulty`. The save stores the step, not the value, so retuning doesn't break saves.

Harder settings increase the XP you earn and easier settings reduce it, so
players can't farm XP on easy mode. XP multiplier = (amount × frequency × HP) ^ 0.5,
kept between ×0.25 and ×3: all Very high gives ×2.53, all Very low gives ×0.39. The
multiplier is shown on the start and difficulty screens and on the results screen.
It applies to the run's XP before the loss penalty.

## 10. Save data

- Stored in `localStorage`: lifetime XP and difficulty settings (save version 2). Spent talent points and best results come later.
- Versioned format, so later changes can migrate old saves instead of wiping them.
- A "Reset Progress" button with a confirm step. It clears level and XP and keeps the difficulty settings.

## 11. Art and assets

Pixel art. Development uses **placeholder shapes** (colored circles and squares)
until the game plays well. Real art gets swapped in at milestone 6.

How to get *good* assets (no quick fixes):

1. **Pick one main source for the world.** Mixing packs from different artists is the most common reason indie games look cheap. Choose one artist's or studio's pack (itch.io has a lot; search for "top-down pixel art fantasy" or "survivor-like asset pack") that covers ground tiles, monsters and props. Check the license allows use in your game.
2. **Commission the hero.** He's the one character on screen the whole time, and nobody sells a "hunched burnt fire mage." A pixel artist (r/gameDevClassifieds, the itch.io community, Fiverr, or ArtStation filtered for pixel art) draws him *in the style of your chosen pack*, with idle, walk, cast, hurt and death animations. Get quotes first. Prices vary a lot with frame count and how experienced the artist is.
3. **Buy fire VFX separately.** Fireballs, explosions and burn effects matter more than anything else for how the game *feels*. There are good pixel VFX packs on itch.io.
4. **AI image tools (another chat):** good for **concept art and mood boards** to show a commissioned artist what you want. They're bad at consistent sprite sheets and animation frames. Use them for direction, not as final assets.
5. **Draw it yourself:** Aseprite is the standard pixel tool. Realistic if you want to learn, but it's slow.

Technical constraints: characters at **32×32 [PROPOSAL]** (bosses 64×64 or larger),
sprite sheets as PNG + JSON (Aseprite export works with Phaser directly).

## 12. Music and sound

Comes last (milestone 7). The code gets audio hooks (events such as `fireball_cast`
and `boss_spawned`) from the start so adding sound later doesn't mean rewriting things.

## 13. Milestones

Each one ends with something you can play.

| # | Milestone | What you can do at the end |
|---|---|---|
| M0 | Project setup | `npm run dev` opens a blank Phaser game, tests run, git is set up |
| M1 | Core loop | Move around the map, auto-fireball, one monster type spawns, HP bar, you can die |
| M2 | Run structure | Countdown, Flame Dash, 3 placeholder bosses with telegraphed attacks, +3:00 on kill, win/lose, results screen |
| M3 | Progression | XP, levels, save/load, results screen with level-ups, Great Fireball on Q. (Talent tree moved to M5: we design its contents first.) |
| M4 | Start screen and difficulty | Full menu flow, difficulty settings affect the run |
| M5 | Content | 3 monster types, real boss abilities, chests and shield, the talent tree (screen, spending points, first real talents). Test mode (`?test`) unlocks every talent ability without spending points. |
| M6 | Art | Swap shapes for pixel art and VFX |
| M7 | Audio and polish | Music, SFX, screen shake, hit effects |

## 14. Open questions

1. **Runs may feel repetitive.** You chose no power-ups during a run, so every run plays much the same until your talents change. Chest and boss variety helps. If runs feel stale after M3 playtesting, should we revisit this?
2. **XP on loss:** is 50% right?
3. **Chest spawning:** a timed spawn plus a boss drop. Is that OK?

## 15. Out of scope (for now)

Multiplayer, mobile/touch, controller, multiple playable characters, power-ups
during a run, online leaderboards, a Steam build.
