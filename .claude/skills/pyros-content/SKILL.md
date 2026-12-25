---
name: pyros-content
description: Make or change Pyros bosses and maps from the shared kit (models, palettes, extras, attacks, monster mixes). Use when the user wants a new boss, a remixed boss, a new map, or to change how an existing boss looks or fights.
---

# Making bosses and maps in Pyros

Bosses and maps are **data** in `src/config/maps.ts`. A new boss or map is mostly picking from the
kit below, so it should take one pass: design → spec → data → art prompt → checks → commit.
`SPEC.md` §4.3 and §4.6 are the source of truth; read them first.

## The kit

**A boss** (`BossDef` in `src/config/maps.ts`):
- `name`, stats: `hp` (before map and difficulty multipliers), `radius`, `speed`, `contactDamage`, `xp`.
- `look` (SPEC §4.6, "Bosses are built from parts"):
  - `model`: one of `BOSS_MODELS` (`beast`, `caster`, `king`). The cheapest new boss is an existing
    model in new colours.
  - `main` colour (shades are made from it), optional `accent` (trim, claws, crown, orbs; default
    gold) and `glow` (eyes, magic; default yellow).
  - `extras`: any of `BOSS_EXTRAS` (`flameCrown`, `eggSacs`, `iceCrown`, `voidCrown`), drawn over the model.
- `gait`: how it walks (SPEC §11). Pick a base from `TUNING.motion.bossGaits` (`stomp`, `march`,
  `prowl`, `waddle`, `float`) and tweak it so no two bosses move alike (`maps.test.ts` checks):
  `gait: { ...GAIT.float, hopPx: 8, breatheHz: 0.8 }`. Match the character: heavy bosses stomp,
  casters float, hunters prowl.
- Behaviour: `preferredRange` (0 = walks right up), `attackEverySeconds`, `attacks` (used in order,
  then repeated).
- Attacks (`AttackKind`): `charge` (needs `charge: { speed, durationSeconds }`; every charge
  kills, user's decision), `volley`, `nova`, `zones` (Eruption), `tide` (Orb Tide), `lines` (Shatter Lines), and, **only on map 5
  and later** (user's decision), `orb` (Void Orb) and `pylons` (Pylon Grid, lethal; at most once per cycle).
- `overrides` remix the shared values in `TUNING.bossAttacks`: `windupSeconds`, `recoverSeconds`,
  `volley`, `nova`, `projectileSpeed`, `zones`, `tide`, `lines`, `orb`, `pylons`. Spread a shared default and change one field:
  `tide: { ...TIDE, rows: 3 }`.
- Summons: `summonAtHpFractions` (e.g. `[0.66, 0.33]`), `summonType`, `summonCount`.

**A map** (`MapDef`): `name`, `ground` colours (`base`, `alt`, `speck`), multipliers `monsterHp`,
`spawnRate`, `bossHp`, `xp`, a monster `mix` (spawn weights from given run times; types are
`ghoul`, `imp`, `brute`, `spitter`, `bloater`, `shardling`, `bombling`), and exactly 3 `bosses` (the third ends the run).
Map decorations are in `MAP_DECORATIONS` in `src/art/sprites.ts`; a new map needs an entry there
(and a ground in the art list, which `src/config/art.ts` builds from `MAPS`).

## Design rules (don't break these)

- Every attack is **telegraphed and dodgeable**. The dash gives no immunity (it only moves you 135 px), so there must be a safe spot to reach. Charges always kill, so they need a readable lane.
- Orb Tide gaps stay at least three player widths (`tuning.test.ts` checks it), and so do Shatter Lines gaps and Pylon Grid squares.
- Bosses on later maps are tougher through the map multipliers first; keep base HP near the
  neighbours in the same slot (boss 1 / 2 / 3) on other maps.
- Mix attacks so each boss asks something different of the player (chase, keep distance, weave, read circles).
- A boss should read at a glance: distinct model or colour from the other two bosses on its map.

## The flow

1. **Design with the user.** Propose name, look (model + colours + extras), attacks and their
   order, overrides, summons, and stats next to the existing boss in the same slot. Mark guesses
   [P]. Ask only about what changes the design; take the defaults otherwise.
2. **Spec first.** Update the boss table and text in `SPEC.md` §4.6 (and §4.3 if a rule changes).
3. **Data.** Add or edit the `BossDef` / `MapDef` in `src/config/maps.ts`. Use `TUNING` values,
   no magic numbers in scenes.
4. **Art prompt.** Add or update the boss row in `docs/ART_PROMPTS.md` (file name
   `boss-<map>-<index>`, description, colours). A new map also needs its ground and decorations there.
5. **Needs new code?** Only when the kit can't do it:
   - A new **model** or **extra**: add the pixel art to `src/art/sprites.ts` (`BOSS_MODEL_ART` /
     `BOSS_EXTRA_ART`) and its name to `BOSS_MODELS` / `BOSS_EXTRAS`. `sprites.test.ts` then checks
     every extra on every model. Extras are 32 wide, drawn from the top-left, `.` is see-through.
   - A new **attack**: pure logic in `src/logic/` with tests first (see `tide.ts`, `zones.ts`), a new
     `AttackKind` in `bossBrain.ts`, its warning and effect in `GameScene.ts`, default values in
     `TUNING.bossAttacks`, an override field on `BossDef`. Write it into the spec as a new kit piece.
6. **Checks.** `npm test`, `npm run typecheck`, `npm run build`. Look at the art in `?art`.
7. **Fight it.** In the browser (dev server, `?test`), go straight to the boss:
   ```js
   localStorage.setItem('pyros.testMap', '<mapIndex>'); // then reload with ?test and start a run
   const g = __pyros.scene.getScene('Game');
   g.vitals.hp = g.vitals.maxHp = 99999;                 // survive while watching
   const b = g.activeBoss(); g.damageBoss(b, b.hp + 1);  // skip a boss (repeat to reach boss 2 or 3)
   g.activeBoss().brain = { ...g.activeBoss().brain, phase: 'move', phaseTime: 99, attackIndex: <i> }; // force attack i next
   ```
   Screenshot each attack's warning and effect. Check it's readable and dodgeable.
8. **Commit** when it's verified, then ask the user to play it and say what to tune.
