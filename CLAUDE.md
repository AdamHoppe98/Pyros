# Pyros

A 2D top-down survival action game in the browser. You play a fire mage. Fireballs
fire automatically, abilities go on hotkeys, and a countdown only grows when you
kill bosses. Three bosses make a run, back to back (boss rush). Progress between runs comes from a persistent
talent tree.

**`SPEC.md` is the source of truth** for game design and scope. Read it before you
work on a feature. If a decision changes, update `SPEC.md` in the same change. The
code and the spec must never disagree silently. `ideas.md` and `talentTree.md`
hold the user's original notes; the spec replaces them. `TASKS.md` lists what to build next.

## Stack

Phaser 4 + TypeScript (strict) + Vite. Vitest for tests. Save data goes in `localStorage`.
Phaser 4 is fairly new, so check the API against the installed version instead of
assuming Phaser 3 examples still work. Phaser ships its own guides in
`node_modules/phaser/skills/` (start with `v3-to-v4-migration/` and `physics-arcade/`),
and the types are in `node_modules/phaser/types/phaser.d.ts`. Known v4 differences:
`setTintFill` is gone (use `setTint(c).setTintMode(Phaser.TintModes.FILL)`), and
`group.children` is a native `Set`. Arcade **overlaps between two circle bodies can still
change velocities** (bug in `World.separateCircle` in 4.3), so bodies that only overlap and
must keep their speed (projectiles) set `body.customSeparateX/Y = true`.

## Commands

- `npm run dev`: start the dev server (http://localhost:5173)
  - Add `?art` to see every sprite and animation in a gallery (dev only).
  - Add `?test` to the URL for test mode: every map is open (dev only, `src/config/testMode.ts`). Bosses come at once in every run anyway (boss rush). Test mode plays a separate talent build with enough points for the whole tree (edit it on the talent screen, "Max all" fills it), stored under `pyros.testTalents` so the real save is never touched. A fresh test build starts maxed, so new abilities are available in test mode by default; abilities always follow the build.
- `npm test`: run the logic tests once (`npm run test:watch` to watch)
- `npm run typecheck`: type-check without building
- `npm run build`: type-check, then build into `dist/`

## Layout

- `src/main.ts`: Phaser game config and the scene list
- `src/scenes/`: Phaser scenes (Boot → Menu ⇄ How to Play / Talents / Character / Difficulty / Controls, Menu → Game ⇄ Pause → Results), pooled game objects (`Monster`, `Boss`, `Projectile`), HUD and placeholder textures
- `src/scenes/ui/`: the shared screen kit: `theme.ts` (font Nunito bold, colours, `textStyle`; sizes go through `textStyle`/`fontPx`), `Panel.ts` (framed panels and bars), `Backdrop.ts` (the living background), `MenuList.ts` (keyboard-and-mouse menu with a highlight bar). New screens use these instead of their own styles.
- `src/scenes/storage.ts`: safe access to `localStorage` (save logic itself is in `src/logic/save.ts`)
- `src/events.ts`: named gameplay events
- `src/logic/`: pure game rules, no Phaser imports, with `*.test.ts` next to each module
- `src/config/maps.ts`: the maps (scaling, monster mix, each map's 3 bosses: look, attacks and overrides). To make or change a boss or map, use the `pyros-content` skill (`.claude/skills/pyros-content/`)
- `src/config/talentTree.ts`: talent layout and texts
- `src/config/character.ts`: texts for the Character screen (auto-attack, Great Fireball, Cauterize); update them when those rules change
- `src/config/howToPlay.ts`: texts for How to Play (no boss mechanics); `src/config/milestones.ts`: the perks at levels 10 and 20
- `src/config/tuning.ts`: every other balance number.
- `src/config/art.ts`: the art list. Every sprite's interim pixel art and its animations
- `assets/sprites/`: real art. A PNG named after an art key (e.g. `player.png`) replaces that sprite automatically (`src/art/assetFiles.ts`, `files.ts`, `bake.ts`). `docs/ART_PROMPTS.md` lists every name, frame count and size; keep it in sync when sprites change
- `src/art/`: interim pixel art written as text (`sprites.ts`), helpers (`pixel.ts`) and baking into textures (`bake.ts`) `tuning.test.ts` guards design rules the numbers must keep (e.g. Great Fireball one-shots a ghoul)
- `public/`: static files served as-is (the favicon; audio goes here later)
- `docs/`: `ART_PROMPTS.md` (AI art prompts, style guide, how to add images)
- `assets/source/`: the user's original art files (not loaded by the game)
- `tools/prepare-sprite.mjs` (`npm run sprite`): cleans AI sprite sheets (crop, snap to a pixel grid, hard alpha) and joins several into `assets/sprites/<name>.png`. Characters are lined up by their feet; `--center` is for effects. Options per sheet: `:use=`, `:at=`, `:rows=`, `:black`, `:fit`, `:flip`. The exact command for each finished sprite is in `docs/ART_PROMPTS.md`

## Architecture rules

- **Keep game logic out of Phaser.** Put rules (run clock, XP curve, talent tree rules, damage math, save format) in plain TypeScript modules with unit tests. Phaser scenes handle input, rendering and calling into that logic.
- **One tuning file.** Every balance number (HP, speeds, spawn rates, the XP curve, timer values) lives in one config module. No magic numbers in scene code.
- **Pool objects.** Enemies, projectiles and pickups are reused, not created and destroyed each frame. Expect hundreds on screen.
- **Version the save data.** Any change to the save format bumps the version and adds a migration.
- **Art goes through the art list.** Scenes use texture keys from `src/config/art.ts` and play animations as `<key>-<name>` (`playArt`). Physics bodies are centred on the art with `centerCircle`, so art size and hitbox size are independent. Art is shown at 2× (16×16 art = 32 px on screen).
- **Use audio events.** Gameplay emits named events (`fireball_cast`, `boss_spawned`, …). Audio is added later by listening to them.

## How we work

- Build milestone by milestone (`SPEC.md` §13). Each milestone has to end playable.
- **Commit when a piece of work is done and verified** (tests, typecheck, build and a browser check pass). Don't ask first. Then ask the user whether everything looks good and lay out the plan for what's next.
- Use **placeholder shapes** until milestone M6. Don't block on art.
- Test-first for game logic. Check gameplay changes by running the game, not only the tests.
- Scene event listeners (`this.events.on`) survive `scene.restart()`/`start()`; remove them on `shutdown`. Keyboard listeners are cleaned up by Phaser.
- In dev builds the running game is on `window.__pyros` (a `Phaser.Game`). Browser scripts use it to reach scene state, e.g. `__pyros.scene.getScene('Game').run`, to fast-forward the clock or give the player extra HP while testing bosses.
- Keyboard actions that must never be missed (dash, abilities) listen to key `down` events. `JustDown` polling drops taps shorter than one frame.
- Ask before changing anything the spec marks as decided. Items marked [PROPOSAL] are defaults that the user can override.
