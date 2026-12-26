# Pyros — Game Spec

Status: **v1.1.** M0 to M6a (interim art) and M6c (screens) are done. v1.1 (2026-12-16)
adds the user's playtest notes: boss-rush runs, talent changes, icons, key binds, a font
review (milestone M6d).
Items marked **[PROPOSAL]** are my defaults. Change them if they're wrong.
Section 14 lists the open questions.

## 1. The game in one paragraph

Pyros is a 2D top-down survival action game in the browser. You play a hunched,
half-burnt fire mage with flaming hands. Monsters flood a large arena and your
fireballs fire on their own while you move and trigger fire abilities. Every map is a
boss fight: the first boss is there from the start, and the next one comes as soon as
the last one dies. A countdown clock is your lifeline: it starts at 3:00, and the only
way to get more time is to kill bosses. Kill the third boss and you win the run. Let the clock or your HP hit
zero and you lose. XP from each run carries over. It raises your permanent level,
and each level gives a talent point for the talent tree (you start with 10). That tree is the only way
your mage gets stronger.

## 2. Design pillars

1. **Pressure from the clock, fun boss fights.** There's no waiting for bosses: a run is three boss fights back to back, with monsters flooding in the whole time, and the timer means you can't play it safe.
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

**Boss rush (changed 2026-12-16, user's request).** What used to be test mode's timing is now
how every run works. Waiting two minutes for a boss felt long and pointless, and this lets
us focus on making the boss fights fun.

- The countdown starts at **3:00**.
- **Boss 1 spawns at once**, when the run starts.
- Killing a boss **adds 3:00** to the countdown.
- The next boss spawns **right after the previous boss dies** (delay **0 s [PROPOSAL]**, in
  tuning; a few seconds of breather can be added if back-to-back feels too abrupt).
  There is never more than one boss alive.
- Regular monsters spawn from the start and keep coming during every boss fight (§4.2).
- **Killing Boss 3 wins the run.**
- The clock keeps ticking during boss fights.
- **Clock reaches 0:00 → run lost.** Player HP reaches 0 → run lost.

Example: you kill Boss 1 at 2:10. The clock had 0:50 left and goes up to 3:50, and
Boss 2 spawns right away. A fast player builds up a time buffer. A slow player runs out of time.

Before 2026-12-16 boss 1 came at 2:00 and each next boss 2:00 after the last kill. The monster
schedule (imps from 0:45, brutes from 1:30, HP +6% a minute) still runs on run time.
Boss HP, the 3:00 per kill and run XP are retuned from playtests of the new rhythm (§14).

### 4.2 Regular monsters

- Spawn continuously just outside the camera view, always inside the map bounds.
- Spawn rate and monster toughness go up over the run: the mix shifts toward
  tougher types, and monster HP grows 6% per minute (bosses excluded).
- The difficulty settings scale the rate, the amount and the HP (section 9).
- **3 monster types** (stats in `TUNING.monsters`):
  - **Ghoul:** basic chaser. 40 HP, average speed. From the start.
  - **Imp:** **slightly faster than you** (230 vs 220), 16 HP (one fireball), hits for 3, comes in packs of 6. From 0:45. You can't outrun imps forever; kill them or dash away (the dash is faster).
  - **Brute:** slow, 200 HP, hits for 25. From 1:30.
  - Later: a ranged type that shoots projectiles.
- Monsters damage the player on contact. You outrun ghouls and brutes, but not imps.
- **Touch attacks have a cooldown per enemy (user, 2026-12-20):** each monster and boss can
  attack you by touch at most once every **0.5 s**. The cooldown belongs to that enemy alone:
  two monsters touching you both hit, and a projectile, Eruption circle or Shatter Line hits
  even right after a touch. There is **no shared invulnerability** after taking a hit. **The dash
  doesn't protect you** (user, 2026-12-25; until then nothing could hurt you while dashing): it only moves you,
  and everything on the way can hit you. Only Fire Ward makes you untouchable. A boss's charge ignores the touch cooldown,
  but **each charge hits only once** (user, 2026-12-23; before, it hit again on every frame it touched you).
- While you move, 30% of spawns land just off-screen **ahead of you** (within ±40° of your
  direction), so running away leads into new monsters. The rest spawn anywhere off-screen.
- Why: in playtests with a bot, monsters that were all slower than the player plus
  spawning only behind made circling 100% safe. The bot never took damage in 9 minutes.
- **Bot playtests at level 1 on Normal (2026-12-14),** with a simple bot that only kites
  and never dashes on purpose:
  - Without fast imps or ahead spawns, it never got hit and lost on time with boss 3
    at 10–200 HP left.
  - With imps at 245 speed and 5 damage plus 40% ahead spawns, it died at about 2:00,
    because imps swarm during boss fights while every fireball goes to the boss.
  - With the current values, it kills boss 1 and dies between 3:30 and 5:00, and
    imps do most of the damage.
  - A human who dashes out of swarms should get further. Next step: tune from the
    user's own playtests.
- **Balance target: a level-1 player can barely win on Normal.** (Tuned before the rebase of
  2026-12-17, §9: HP and packs are now ×2 and spawns come ×1.6 as often, against ×2 player
  damage and 10 starting talent points. Monster HP and pack sizes in this section are the
  rebased ones. Retune from playtests.)
- **Rebase probe (2026-12-17):** a level-1 bot with no talents that stands still and casts the
  Great Fireball on cooldown (unkillable, to measure). Before → after the rebase: monsters alive
  at 0:30 / 1:00 / 1:30: 13 / 23 / 23 → 54 / 99 / 132; kills by 1:30: 49 → 132; boss 1 died at
  about the same time (~1:10) in both. So the boss pace holds and the crowd is ~5× bigger.

### 4.3 Bosses

- Lots of HP. A boss HP bar is shown at the top of the screen while a boss is alive.
- Boss attacks that hit hard are **telegraphed** so you can dodge them:
  - Charge: a red lane on the ground in the charge direction that **fills like a bar** in orange,
    from the boss to the end, over the windup. When it's full, the boss charges (2026-12-15).
  - Eruption: only the circles themselves, each with a growing middle. No charge-up on the boss
    (removed at the user's request on 2026-12-15).
  - **Volley and nova have no tell** (user's choice on 2026-12-15, "let's try without"). The boss
    still stands still for its windup, and the projectiles are slow enough to dodge on sight.
- **[PROPOSAL]** for the first three:
  - **Every boss charge kills (user, 2026-12-23):** **999 damage**, more than any HP and shield you can have,
    whichever boss it is. Get out of the lane, on foot or with a dash; dashing through the boss kills you. Fire Ward works too. (Until then only the
    Charger's and the Juggernaut's were lethal, the rest dealt 30–50.)
  - **Boss 1, the Charger:** big brute that winds up and charges in a straight line, fast.
  - **Boss 2, the Caster:** keeps its distance and throws volleys and spreads of projectiles.
  - **Boss 3, the Warlord:** combines charges and projectiles, and summons adds when its HP drops low.

### 4.4 Chests

- Give **HP + shield + XP** when you walk into them.
- Easy to spot (2026-12-16): drawn at 48 px with a pulsing gold glow and a gold ring that keeps
  pinging outward.
- A chest gives **+25 HP** (up to max), **+25 shield** and **+15 XP** (was +30 / +30; nerfed by the
  user on 2026-12-18, chests felt too strong).
- The first chest appears at **0:15**, then **one every 30 s**, 500–1100 px away from you so you
  have to go and get it, **at most 4** on the map (doubled on 2026-12-16 at the user's request,
  since Cauterize was nerfed; was 0:30, every 60 s, at most 3). A gold arrow points to each one that's off-screen. It sits
  halfway between you and the screen edge, in the chest's direction (moved in from the edge on
  2026-12-16: at the edge it was easy to miss). Each boss drops a chest where it dies.
- **Shield** absorbs damage before HP and shows as a blue bar just above the HP bar.
  The bar is **full at 50 shield**, whatever your max HP (user, 2026-12-23).
  It doesn't decay and is capped at **50% of max HP** (changed 2026-12-15, so chests plus
  Flame Guard can't make you near-immortal).

### 4.5 End of run

A results screen shows win or loss, time survived, kills, bosses killed, XP earned,
and any levels gained. Then you go back to the start screen, play the same map again, or,
**after a win, go on to the next map** (added 2026-12-16, user's request): a **Next map** button
starts a run on the next map right away and makes it the chosen map on the start screen. It's
there only after a win and only when a next map exists (not after map 3). In test mode every
map is open, so it's there after any win but the last map's.
**After a win the next map is already the chosen one on the start screen**, however you get there
(user, 2026-12-23). "Play again" replays the map you just played and makes it the chosen map again.

### 4.6 Maps

Requested by the user on 2026-12-15. Values marked [P] are proposals.

**Progression**
- There are **5 maps** (map 4 added 2026-12-17, map 5 on 2026-12-23), played in order. **Winning a run on a map unlocks the next one**, at any
  level. Map 1 is open from the start.
- On the start screen a **Map** row (◀ ▶, like difficulty) picks any unlocked map. **The row
  shows the map's number as "Map 1", "Map 2", "Map 3" to the right of its name**, so you can
  tell which map comes first (user, 2026-12-17). A line under the menu says which win opens the next map. The choice is saved. The map name shows in the
  HUD and on the results screen, which also announces a newly unlocked map.
- Test mode (`?test`) has every map unlocked. Its map choice is stored apart from the real save,
  and winning in test mode doesn't unlock real maps (its maxed talent build would make it free).
- The run works the same on every map: clock, 3 bosses, the third one wins. Chests too.

**What changes per map**

| | Map 1: **Ashen Fields** [P] | Map 2: **Cinder Marsh** [P] | Map 3: **Obsidian Keep** [P] | Map 4: **Shattered Glacier** [P] | Map 5: **Rift Sanctum** [P] |
|---|---|---|---|---|---|
| Ground | brown (today's) | dark green-brown [P] | dark grey-purple [P] | pale ice blue, cracked, with ice shards [P] | near-black blue-green temple stone with glowing rune cracks and small void pools [P] |
| Monster HP | ×1 | ×1.3 [P] | ×1.7 [P] | ×2.2 [P] | ×2.6 [P] |
| Spawn rate | ×1 | ×1.25 [P] | ×1.5 [P] | ×1.75 [P] | ×1.9 [P] |
| Boss HP | ×1 | ×1.4 [P] | ×1.9 [P] | ×2.5 [P] | ×3 [P] |
| XP | ×1 | ×1.5 | ×2 | ×2.5 [P] | ×3 [P] |
| New monster | (none) | **Spitter** | **Bloater** | **Shardling** | **Bombling** |
| Aimed at | barely winnable at level 1 | about level 10 [P] | about level 20 [P] | about level 28 [P] | the maximum level (30) [P] |

**Map 4, the Shattered Glacier** (user, 2026-12-17: "harder than map 3", ice theme chosen from
Claude's proposal). A fire mage deep in the ice: after three ever darker and hotter maps it turns
pale blue and white, and the fire stands out on it. It's harder through bigger multipliers, the
Shardling, the **Shatter Lines** attack and a boss that **enrages** (all below). Winning map 3
unlocks it.
- **Probe (2026-12-17):** the same unkillable idle bot (auto-attack and Great Fireball, no
  talents) for 60 s on map 3 and map 4: monsters alive 220 → 258, boss 1 at 30% → 51% HP left.
  Map 4 is clearly harder, and its crowd gets close to the 300-monster cap.

**Map 5, the Rift Sanctum** (user, 2026-12-23: their ideas for a pylon grid, big purple balls and
walking bombs; theme and numbers from Claude's plan). A ruined temple floating in the void. It's
harder through the **Bombling**, the **Void Orb** and the lethal **Pylon Grid** (all below); the spawn
rate rises only a little because map 4's crowd is already near the 300-monster cap. Its **imp weight is
half** of what it was (user, 2026-12-26), with Bomblings kept at about one pack every 5 s. Winning map 4
unlocks it. A map 4 win from before map 5 existed isn't recorded in the save, so it has to be won again.

- The map's XP multiplier stacks with the difficulty multiplier (§9): both multiply the run's XP
  before the loss penalty. **The player isn't told about the map bonus** (user's choice, 2026-12-15):
  the menu shows only the map name and the results show only the XP gained.
- Difficulty settings stack on top of the map (multiplied).

**New monsters** (each one also appears on the maps after it)
- **Spitter** (map 2+) [P]: keeps about 300 px away and spits a slow, dodgeable projectile
  (8 damage) every 2.5 s. 25 HP, normal speed. It's the ranged monster the spec planned "for later":
  it punishes standing still.
- **Bloater** (map 3+) [P]: slow, 80 HP. When it dies it **bursts** after a short red warning
  ring (0.5 s), dealing **40** damage within 90 px, to you only (doubled from 20 on 2026-12-18). Kill it from range, or step away.
- **Shardling** (map 4+) [P]: a slow ice golem, 90 HP, hits for 15, comes in pairs. When it dies it
  **shatters into 3 Shards**: small, quick ice splinters (10 HP, one fireball before map scaling; speed 200, a bit
  slower than you; hit for 4). Shards never spawn on their own. Killing a crowd of Shardlings
  slowly fills the screen with Shards, so area damage (Blast Wave, Scorched Earth, Meteor) pays off.
  Joins the mix at 0:30.
- **Bombling** (map 5+, user 2026-12-23) [P]: a small walking bomb, 12 HP, speed 240 (a bit faster than
  you), in packs of 3. Touching it does nothing. Within **60 px** of you it lights its fuse for
  **0.6 s**, shown as the usual danger circle while it flashes; then it explodes for **25** (35, then 50 at
  first; user, 2026-12-23) within **90 px**.
  - **Once the circle shows, nothing can kill it** but its own explosion (user, 2026-12-23: killing it
    then made the blast harmless). It keeps chasing you, **20% slower** (192, you run 220). Your spells
    don't aim at it, and shots fly past it to other enemies [P].
  - So **kill it before it reaches you, or dash away and keep running**. Walking alone doesn't get you out of the circle
    in time. Fire Ward works too.
  - Killed before it's lit, it doesn't explode and counts as a normal kill.
  - **The blast also hurts other monsters** (120 damage, not bosses or lit Bomblings), so you can lure
    bombs into a crowd. Those kills count as yours (XP, Cauterize). The bomb that blows itself up doesn't.
  - On the map from the start of the run; on Normal a pack comes every **4.5 to 5.5 s** on average (about
    every 3 s at first; user, 2026-12-23).

**Bosses** (remixed from the existing attacks: charge, volley, nova, summons. Each map has its own 3)

| | Map 1 (today) | Map 2 [P] | Map 3 [P] | Map 4 [P] | Map 5 [P] |
|---|---|---|---|---|---|
| Boss 1 | **The Charger**: lethal charge | **The Brood Mother**: slow, novas, summons imp packs at 66% and 33% HP | **The Juggernaut**: lethal charge, faster windup, summons brutes at 50% | **The Rime Hound**: fast; two charges in a row, then **Shatter Lines** | **The Rift Stalker**: fast; charge, **Void Orb**, charge |
| Boss 2 | **The Caster**: volleys and novas from range | **The Hunter**: two charges in a row, quick windup, then an **Eruption** | **The Sorcerer**: wide 7-shot volleys, 20-shot novas, faster projectiles, and a bigger **Eruption** (7 circles, 50 damage) | **The Frost Witch**: keeps away; volleys, **Shatter Lines**, a 3-row Orb Tide, novas; summons Shardlings at 50% | **The Pylon Keeper**: keeps away; **Pylon Grid**, Void Orb, 7-shot volley, Void Orb, 20-shot nova |
| Boss 3 | **The Warlord**: charge, volley, nova, summons ghouls | **The Storm Caller**: wide volleys, **Eruption** and big novas, summons spitters at 50% | **The Pyre King**: charge, **Eruption** (6 larger circles, 60 damage), volley, nova; fast; summons at 66% and 33% | **The Frozen King**: charge, **Shatter Lines**, Eruption, volley, nova; **enrages below 50% HP**; summons Shardlings at 66% and 33% | **The Void King**: **Pylon Grid**, Void Orb, charge, Eruption, Void Orb; **enrages below 50% HP** (every 1.1 s instead of 1.8 s); summons 6 Bomblings at 66% and 33% |

Map 4's bosses [P]: the Rime Hound is the `beast` in ice blue with white claws and pale blue
eyes; the Frost Witch the `caster` in white with a pale blue glow; the Frozen King the `king` in
blue-black with pale blue trim and a new **`iceCrown`** extra (jagged ice spikes). Base HP 1500 /
2400 / 3200 and XP 160 / 320 / 640, a step above the same slot on map 3.

Map 5's bosses [P]: the Rift Stalker is the `beast` in dark violet, the Pylon Keeper the `caster` in
teal with a purple glow, the Void King the `king` in black-purple with a new **`voidCrown`** extra
(floating shards with glowing tips). Base HP 1600 / 2500 / 3400 and XP 200 / 400 / 800. Boss 1 teaches
the Void Orb, boss 2 adds the Pylon Grid, boss 3 puts it all together.

- **Void Orb** (new attack, user 2026-12-23; **only on map 5 and later maps**): the boss stands still
  and charges a growing purple ball for **1 s**. It follows you, then locks its aim for the last
  **0.25 s** [P] (a white ring shows it), so you sidestep late. The ball is 3× a boss shot (22 px
  radius), flies at **600 px/s** [P] (boss shots: 260) and hits for **50**.
- **Pylon Grid** (new attack, user 2026-12-23; **only on map 5 and later maps**): pylons rise in a square
  grid over the **whole map**, about 260 px apart [P]. The outer pylons stand on the map edges, so you
  can't hide there (user, 2026-12-23). For **5 s** they pulse
  short sparks (60 px [P]) north, south, east and west, faster in the last 2 s [P]. Then beams join every
  pylon to its neighbours for one flash: **standing between two pylons kills you**, whatever your HP
  or shield. The squares between the beams (about 225 px of open ground) are safe.
  - Only being in a square or Fire Ward saves you; a dash helps only if it ends off the beams. Beams don't hurt monsters or the boss [P]. Pylons
    aren't solid and can't be shot [P].
  - **The boss rushes during the 5 s** (user, 2026-12-23): it goes on with its attack cycle but pauses only
    0.4 s between attacks and recovers in 0.3 s [P], which gives 3 attacks before the beams fire. After
    that it's back to its normal pace. There's only ever one grid at a time. **Killing the boss removes the pylons** [P].

- **Shatter Lines** (new attack, map 4, 2026-12-17) [P]: after the boss's windup, **8 long
  parallel lines** (4 until 2026-12-18; the Frozen King has 9) cross the ground around you at a random angle, one of them right through you.
  Each is 44 px wide and 1800 px long, **150 px apart** centre to centre, so the safe gaps
  between them are about 106 px (more than three times your width, like the Orb Tide's gaps).
  They're drawn like Eruption circles: a faint red band with a red edge, and an orange core that
  widens from the middle line to the edges over **1.2 s**. Then they burst into ice spikes and hit
  you for **50** (25 until 2026-12-18) if any part of you is on a line. Step or dash into a gap. Bosses can change the
  count, gap, width, length, timing and damage.
- **Enrage** (new kit piece, 2026-12-17) [P]: a boss can have `enrage: { belowHpFraction,
  attackEverySeconds }`. Once its HP drops below that share it attacks more often for the rest of
  the fight. A banner says "<NAME> is enraged!" and the boss gets a pale glow. The Frozen King
  enrages below 50%, attacking every 1.1 s instead of 1.8 s.

- **Eruption** (new attack, requested 2026-12-15): after the boss's windup (no visible charge-up),
  red circles appear around you: one right on top of you, **one about 220 px ahead**
  along the way you're moving (where running straight on takes you), **one about 150 px behind**
  (where a straight dash back lands you), and the rest scattered within about 260 px. Standing
  still, "ahead" is the way you last faced. Safe ground is to the side, so you have to think
  about movement and the dash (requested 2026-12-15). Each circle has a small orange circle in the middle that grows to the edge (1.2 s); then
  it detonates and hits you for **40** (20 until 2026-12-18) if you're in it. Default 5 circles of
  70 px; bosses can change count, size, timing and damage. Map 2's second and last boss have it,
  and on map 3 the Sorcerer and the Pyre King (the Juggernaut stays charge-only).
- **Boss hits punish (user, 2026-12-18):** "these should all feel punishing to be hit by." Volley and
  nova projectiles, Orb Tide orbs, Shatter Lines, Eruption and the Bloater burst all deal **double**
  what they used to: projectiles and orbs 30 (was 15), Eruption 40 by default (Sorcerer 50, Pyre
  King and Frozen King 60), Shatter Lines 50, Bloater burst 40. Contact damage is
  unchanged (charges are lethal since 2026-12-23, §4.3).
- The **Bloater burst** uses the same danger circle (growing middle, then boom), so "a circle
  with a growing middle" always means "get out".
- Every boss keeps the rule that each attack is telegraphed and dodgeable. To remix them,
  bosses can override the shared attack values (windup time, volley size and spread, nova
  size, projectile speed) and choose which monster they summon.
- **Orb Tide** (new attack, requested 2026-12-16): a wall of slow fire orbs sweeps across the
  map from one side, picked at random (north, south, east or west). The wall spans the **whole
  map**, so you can't run around it; you have to **squeeze through a gap** between orbs
  (dashing into an orb hurts). Values [P], all overridable per boss:
  - **Warning:** for **1.2 s** before the orbs appear, the screen edge on that side glows red with
    arrows pointing the way the tide will move. The boss stands still for its windup as usual.
  - The orbs enter just off-screen on that side and travel straight across at **150 px/s** until
    they leave the map. They pass through monsters and the boss.
  - **2 rows**, 140 px apart. In each row an orb every **120 px** (orb about 24 px across, so the gaps
    are about 96 px, three times your width; widened from 56 px by the user on 2026-12-16). The second row is shifted by half
    a step, so you can't just walk straight through both: you weave.
  - Each orb hits for **30** (15 until 2026-12-18) and then is gone (it doesn't hit twice).
  - **[P] Who uses it:** The Caster (map 1, 1 row), The Storm Caller (map 2, 2 rows), The Sorcerer
    and The Pyre King (map 3, 3 rows), once in each of their attack cycles.
  - If the boss dies during the warning, the tide still comes. The orbs are pooled like every projectile (a 2-row tide across
    the 4000 px map is about 100 orbs).

**Bosses are built from a kit (decided 2026-12-16, user's request).** Attacks are already a kit
that each boss mixes and remixes. Boss **looks** work the same way, so a new boss, or a new map
with its three bosses, is mostly a matter of picking from the kit in `src/config/maps.ts`:
- **A boss is data:** name, stats (HP, size, speed, contact damage, XP), **look** (below) and
  **attacks** (which ones, in what order, their overrides, what it summons and when). No
  boss-specific code.
- **A look is a model, a palette and optional extras.** The user's direction: "the same model with
  different colours, or parts".
  - **Model:** a shared body: `beast`, `caster` or `king` today. More models get added as needed.
  - **Palette:** `main` (the body; lighter and darker shades are made from it), `accent` (trim,
    claws, crown, orbs; default gold) and `glow` (eyes and magic; default yellow). An existing
    model in new colours is the cheapest new boss.
  - **Extras** (optional, any number): parts drawn over the model, using the same palette plus
    fire and egg colours. Today: `flameCrown` (the Pyre King), `eggSacs` (the Brood Mother) and
    `iceCrown` (the Frozen King) and `voidCrown` (the Void King).
    Later ideas: wings, cape, spikes, flame aura, floating runes [P].
- Today's nine bosses use 3 models; the Hunter, Storm Caller, Juggernaut and Pyre King got their
  own accent and glow colours, and the Brood Mother and Pyre King their extras.
- **Real art:** a full-boss PNG (`boss-<map>-<index>.png`) replaces that boss's interim art, as
  before. Model PNGs that the palette recolours could come later if real art needs it.
- **A project skill, `pyros-content`** (`.claude/skills/pyros-content/`), knows the kit, the design
  rules and the flow (design with the user → spec → data → art prompt → tests → fight it in test
  mode → commit), so new bosses and maps are fast to make.

## 5. The player

- **Look:** semi-burnt clothes, hunched walk, flaming hands. HP bar (with the shield overlay) right under the sprite.
- **Movement:** WASD / arrow keys.
- **Auto-attack:** fireball on a fixed interval, aimed at the boss while it's in range, otherwise at the nearest monster. Fireballs aimed at the boss fly through monsters, so they always reach it.
- **Abilities:** fire on hotkeys and have cooldowns. They're unlocked through the talent tree's 1-cost nodes.
  - You start with two abilities:
    - **Flame Dash (Space):** a short dash in the direction you're moving. It moves you about 135 px in 0.15 s and gives **no immunity** (removed by the user, 2026-12-25). Boss dodging is a core mechanic from the first run.
    - **Great Fireball (Q):** a big fireball on a 10 s cooldown. It one-shots a ghoul, flies through everything and hits each enemy once, the boss included. It's aimed like the normal fireball (550 px range). It exists so a level-1 player can clear a path and win a run.
  - You also start with **Cauterize**, which is always on: a kill heals 1 HP, a boss kill 50 HP
    (user, 2026-12-23; was a talent, but too strong to go without).
  - Talent abilities: **Pyroblast on E**, **Blast Wave on F**, **Meteor on R**, **Fire Totem on V** (§6.2).
    (Fireblast, which was on E, was removed by the user on 2026-12-17.)
  - The keys above are the defaults; players can rebind them (§8, Controls).
  - Cooldowns are shown in a HUD bar.
  - **Out of range (2026-12-16, user's request):** an ability that needs a target is **greyed out
    in the HUD while no enemy is within its range**: Great Fireball and Pyroblast (550 px).
    Pressing it then does nothing and costs no cooldown. **[PROPOSAL]** Great Fireball no longer
    flies straight ahead with nothing in range, so grey always means "won't fire".
    Blast Wave, Fire Totem and the dash never grey out.
- **Casting (decided 2026-12-15):**
  - **Global cooldown of 0.5 s** shared by Q, E, F, R and V (it starts when a spell is released, so
    after Pyroblast's cast), so cast animations never overlap. The
    dash is not on it, so you can always dodge. The HUD dims the ready spell boxes during it; a spell that is still recharging keeps showing its own cooldown.
  - **Great Fireball (Q):** he winds up with the flame behind him, sweeps his arm forward and
    throws (new cast art, user, 2026-12-26). The orb leaves his outstretched hand on the throw, 0.15 s after the key press, aimed at that moment.
  - **Pyroblast (E):** the Great Fireball throw, slowed to fill the cast (he holds the wind-up
    while casting, sweep and throw on release) **[P]**. The orb leaves when the cast finishes, aimed at that moment.
  - **Blast Wave (F):** he pushes both hands down, fire flares at his feet, then it bursts. The
    ring spawns 0.25 s after the key press, from where he stands then.
  - **Flame Dash (Space):** he leans forward, then dashes stretched out. The lean plays as the dash
    starts; there's no delay before the dash moves (a delay would make lethal charges unfair).
  - Movement continues during casts, except spells with a **cast time** (below). A cast or dash
    animation takes over from walk and idle while it plays.
- **Cast time (new mechanic, user, 2026-12-17):** some spells need you to **stand still** while
  they charge. Pyroblast is the first (1 s).
  - A **cast bar** fills while casting: in the HUD, just above the ability boxes and as wide as
    their row (moved there from under the mage's HP bar by the user, 2026-12-17).
  - **Moving cancels the cast.** So does dashing (the dash always works, so you can still dodge).
    A cancelled cast costs **no cooldown** and doesn't start the global cooldown [P].
  - **Press buffer (user, 2026-12-22):** a spell key (Q, E, F, R) pressed a moment too early isn't
    dropped. If the only thing in the way is the **global cooldown**, or for Pyroblast that you're
    **still moving**, the press waits **0.2 s** and the spell goes out on the first frame it can;
    otherwise it lapses. A press that can't work anyway (own cooldown, no talent, during a cast,
    nothing in range once it could go) is dropped as before. A newer spell press replaces a
    waiting one, and a dash drops it. The movement check reads the keys at the moment of the
    press, so a key let go in the same frame counts as let go.
  - Getting hit doesn't cancel it [P]. Other spells can't be cast during a cast [P].
  - The target is picked when the cast finishes. If nothing is in range then, the cast fizzles
    without costing the cooldown [P].
- **Fireball effects (decided 2026-12-15)**, for the auto-attack fireball and the Great Fireball:
  - **Launch:** fireballs start at his flaming hand (the side he faces), with a short fire flash.
  - **Flight:** an animated flame pointing the way it flies, with a trail of fire and embers.
    Pyroblast's trail is as wide as its big orb (user, 2026-12-25).
  - **Impact:** an animated burst with sparks on every hit. The Great Fireball explodes big on
    its **first** hit, with a small screen shake, then keeps flying through with smaller bursts.
    (First tried at the end of its flight, but that's usually off-screen.)
  - **Fizzle:** a fireball that runs out of range puffs out in smoke (the Great Fireball always
    burns out this way at the end of its flight).
  - **Blast Wave:** a ring of fire (an animated sprite, seen from above) grows from his feet out
    to the wave's reach, shedding embers along its edge, and fades at the end (replaces the
    drawn red circle).
  - The drawn parts (flash, flame, burst, explosion, smoke, the Blast Wave ring) are sprites with interim art until
    the user's AI sprites replace them (`docs/ART_PROMPTS.md`); trails, sparks and the shake are code.
- **Mage animation frames** (one sheet, `assets/sprites/player.png`, square frames side by side):
  0–1 idle, 2–5 walk, 6–8 cast (wind up, sweep, throw), 9–10 dash (lean, dash), 11–13 Blast
  Wave (hands down, fire at the feet, burst), 14–19 Meteor (hands to the sky, then pulled down as
  they catch fire; user's art, 2026-12-26). Blast Wave starts with Meteor's first two frames (hands
  raised), then 11–13 (user, 2026-12-26). Fire Totem raises a hand (14), then plants it (11). A sheet with fewer frames still works: missing
  animations show the idle frame.
- **Healing:** no built-in regen. HP only comes back from **chests** and from **Cauterize**, which is built in (heal on every kill, 50 HP on a boss kill, §6.2).
- **Pause:** Esc (fixed, not rebindable).

## 6. Progression (persistent, across runs)

### 6.1 XP and levels

- You earn XP from monster kills, bosses and chests during a run: ghoul 2, imp 1, brute 8, chest 15, bosses 50 / 100 / 200.
- XP is banked when the run ends: **100% on a win, 50% on a loss [PROPOSAL for the exact %]**.
- The save stores only lifetime XP. Level and progress are calculated from it.
- Max level is **30**. **You start with 10 talent points at level 1** (user, 2026-12-17), then
  **1 more per level gained**: 39 points at max level.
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

Designed with the user on 2026-12-15, starting from `talentTree.md`.

**Rules**
- Organized in **rows** of up to **3 nodes**. A normal node takes **up to 3 points**; a
  **1-point node** is an ability or a strong passive.
- A row unlocks when the **rows above it hold 3 points per row in total**, split any way:
  row 2 needs 3 points in row 1, row 3 needs 6 in rows 1–2, row 4 needs 9, row 5 needs 12
  (changed 2026-12-16 by the user; before, each row needed 3 points in the row right above it).
- A talent can also **need another talent** first, on top of its row lock: **Fire Ward needs
  Pyroblast** (user, 2026-12-20). It stays locked until Pyroblast has its point, and Pyroblast
  can't be refunded while Fire Ward has its point.
- A save that holds more points in a talent than it now allows keeps
  the talent at its new max; the extra points come back to spend.
- Points are spent **only on the start screen**, between runs. **[PROPOSAL]** Free respec there.
- Rows can hold **1, 2 or 3 talents** (user, 2026-12-17). The tree has **8 rows** since
  2026-12-17 (was 5).
- The tree holds **44 points** (since 2026-12-26: Backdraft, Fire Totem and Ignite came in; 41 since 2026-12-23: Steady Hands and Cauterize left, Hot Feet came in; before that 44: 43 since the second batch, 2026-12-17; +1 for Fire Ward and −2 for
  Cauterize going to 1 point, 2026-12-20; −3 for the burning-ground merge, +1 Scorched Earth, +3
  Combustion, +1 Meteor Shower, 2026-12-22). Level 30 gives 39 (10 at the start + 29). So at max
  level you leave 5 points out. A level-1 player (10 points) can open
  rows 1–4.
- **Layout:** each row shows only its talents, **centred**: a row with one talent has it in the
  middle, a row with two has the pair centred. Empty slots aren't drawn (user, 2026-12-16).
- **Test mode** (`?test`) has its own talent build with enough points for the whole tree and
  a "Max all" button on the talent screen. A fresh test build starts with the whole tree maxed,
  so every ability is there; take points out to test a specific build. Abilities follow the
  build exactly, also in test mode. It's stored apart from the real save (`pyros.testTalents`),
  so testing never changes your real talents.

**The tree** (reworked 2026-12-17; values marked [P] are proposals, open to change; **new** marks
talents added in this rework, all of them [P] except Pyroblast, which the user suggested)

| Row | Column 1 | Column 2 | Column 3 |
|---|---|---|---|
| 1 | **Quick Fuse** (3): Great Fireball cooldown −1 s per point (10 → 7 s) | **Toughened** (3): +10 max HP per point | **Flame Guard** (3): each dash gives +2 shield per point (was 10, too strong; changed 2026-12-15) |
| 2 | **Bigger Bang** (3): Great Fireball +10% damage per point | **Blast Wave** (1): new ability on **F** (moved up from row 4) | **Hotter Flames** (3): auto-attack +10% damage per point |
| 3 | **Twin Flame** (1): auto-attack fires a second shot at a *different* enemy | **Quick Wave** (1): each enemy Blast Wave hits takes 1 s off its cooldown, up to 10 s (moved up from row 5) | **Meteor** *new* (1): new ability on **R**, a meteor on the thickest crowd (moved up from row 8, 2026-12-22, then from row 6, user, 2026-12-26) |
| 4 | **Rapid Fire** *new* (3): auto-attack fires 8% faster per point | **Wide Wave** *new* (3): Blast Wave reaches +20 px per point (180 → 240 px) | **Thick Skin** (3, user, 2026-12-26; replaced Burning Skin, which burned monsters touching you): you take 5% less damage per point |
| 5 | **Overcharge** (1): Great Fireball does +100% damage to the first enemy it hits | **Ricochet** *new* (3): a fireball that kills bounces on, 1 bounce per point (moved up from row 6, 2026-12-22) | **Scorched Earth** (1, user, 2026-12-22): the dash, Blast Wave and Pyroblast leave burning ground (moved up from row 6, user, 2026-12-26) |
| 6 | **Pyroblast** *new* (1): new ability on **E**, a huge fireball with a 1 s cast | **Backdraft** (1, needs Blast Wave, user, 2026-12-26): Blast Wave sucks monsters and bosses to its middle for 2 s (moved down from row 5, user, 2026-12-26) | **Hot Feet** (1, user, 2026-12-23; first tried as Long Dash, a 50% longer dash): each time a monster or boss hits you **by touch** (a boss charge too), the dash cooldown drops by 0.5 s [P]. Shots, spells and explosions don't count; touch during a dash does (moved down from row 3, user, 2026-12-26) |
| 7 | **Fire Ward** (1, needs Pyroblast): nothing hurts you while you cast Pyroblast, not even a charge (user, 2026-12-20; moved up from row 8, 2026-12-23) | **Ignite** (1, user, 2026-12-26): Great Fireball and Pyroblast burn what they hit for 40% of their damage over 10 s | **Twin Orbs** *new* (1): Q throws two Great Fireballs |
| 8 | **Fire Totem** (1, user, 2026-12-26): new ability on **V**, a totem that pulses half-strength Blast Waves for 10 s | **Combustion** (3, user, 2026-12-22): a dying monster may explode, 10% per point | **Meteor Shower** (1, needs Meteor, user, 2026-12-22): 2 smaller meteors fall with it |

Points per row: 9, 7, 3, 9, 5, 3, 3, 5 = 44. Row unlock costs: 3, 6, 9, 12, 15, 18, 21 points in
the rows above.

**Second batch (user, 2026-12-17),** picked from a list of ideas: Ember Field, Ricochet, Living
Bomb, Twin Orbs and Meteor added; **Fleet Foot and Phoenix removed.**

**Third batch (user, 2026-12-22):** Fire Trail, Ember Field and Living Bomb, the three talents that
made burning ground, become **one talent, Scorched Earth**, in row 6. **Combustion** and **Meteor
Shower** fill row 8; Meteor moves up to row 6 and Ricochet to row 5 to make room (Scorched Earth is in row 5 and Meteor in row 3 since the swaps of 2026-12-26).

**Removed on 2026-12-23 (user):** **Steady Hands** (Pyroblast's cast time, not fun to put points in);
Fire Ward takes its place in row 7. **Cauterize** is no longer a talent: everyone has it from the start.

**Removed on 2026-12-17 (user):** Fireblast and the talents that only upgraded it, Concussive Blast
and Chain Blast. Their E key goes to Pyroblast.

**Abilities and effects in detail**
- **Blast Wave (F):** a ring of fire spreads from you out to **180 px** over **0.4 s [P]**
  (shrunk from 300 by the user on 2026-12-15).
  It deals **64 damage [P]** to everything it passes, once each: kills imps and ghouls, hurts
  brutes and bosses. **15 s cooldown.**
- **Quick Wave** (reworked by the user, 2026-12-17; was −2 s cooldown per point over 3 points):
  every monster or boss the ring hits takes **1 s off Blast Wave's cooldown**, at most **10 s**
  per wave. So a wave into a crowd is back in 5 s, a wave that hits one enemy in 14 s. The time
  comes off the cooldown that wave started, as each enemy is hit.
- **Pyroblast (E)** (user, 2026-12-17): a **1 s cast** (stand still, §5 Cast time), then a fireball
  **5× the size and 5× the damage of the Great Fireball** (radius 80, 320 damage, before talents).
  **15 s cooldown.** It flies like the Great Fireball [P]: aimed the same way (boss first,
  550 px), through everything, hitting each enemy once, exploding big on its first hit.
  Bigger Bang and Overcharge don't apply to it [P].
- **Twin Flame:** every auto-attack also fires at the nearest enemy that isn't the main
  target. While a boss is in range the main shot still goes to the boss, so the second shot
  keeps the imps in check.
- **Rapid Fire:** the auto-attack interval shrinks 8% per point: 0.6 → 0.47 s at 3 points [P].
- **Overcharge:** the first enemy each Great Fireball hits takes double damage (handy on a boss).
- **Cauterize** (built in since 2026-12-23, no points needed): every monster kill heals **1 HP**, up to max HP, with **no cooldown**.
  A **boss kill heals 50 HP** (user, 2026-12-20: the 1 s cooldown removed, the boss heal added,
  and the talent cut from 3 points at 1 HP each to a single point; the cooldown came from a
  2026-12-16 nerf, when a Blast Wave into a crowd healed for every kill). This is the only
  healing outside chests.
- **Wide Wave:** Blast Wave's reach +20 px per point; the ring takes the same 0.4 s to get there [P].
- **Thick Skin** (user, 2026-12-26; replaced Burning Skin): every hit on you does **5% less damage per
  point** (15% at 3 points), whatever it comes from: touch, shots, explosions and boss attacks [P].
  It works before the shield, so the shield lasts longer too [P].
- **Flame Guard:** shield from the dash follows the normal shield cap (below).

- **Burning ground** (shared by Scorched Earth and Meteor): patches of
  fire on the ground. An enemy standing in any of them takes damage every **0.5 s**; where patches
  overlap it takes the strongest one's damage, not the sum [P].
- **Scorched Earth** (user, 2026-12-22; row 5, 1 point; replaces Fire Trail, Ember Field and
  Living Bomb, with their numbers): your fire stays on the ground. Each part works once you have
  its ability; every patch burns for **2 s [P]**, **16 damage [P]** every 0.5 s, bosses too.
  - **Flame Dash** leaves a strip of fire along its path (was Fire Trail).
  - **Blast Wave:** when the ring finishes, the ground it covered burns. The fire reaches **80% of
    the wave's reach** (made 20% smaller by the user, 2026-12-17): 144 px for a 180 px wave,
    192 px with full Wide Wave (was Ember Field).
  - **Pyroblast** drops **circles of lava all along its path**, the first one right as it leaves
    his hand, then one every **80 px [P]** of flight. Each is the size of the orb (radius
    **80 px**) (was Living Bomb; changed by the user, 2026-12-17, from one pool where it first hit).
- **Ricochet:** a fireball (auto-attack and Twin Flame) that **kills** its target flies on from
  there to the nearest other enemy within **300 px [P]**, with the same damage. 1 bounce per
  point; a bounce that kills can bounce again while bounces are left. Hitting without a kill ends it.
- **How burning ground looks:** small animated flames (the user's art, 2026-12-23) scattered
  about **36 px [P]** apart over dark, scorched ground that shows what burns, with
  a few embers rising. It all fades out over the last 0.4 s. It lies under the monsters and the boss
  warnings, so it never hides them. Scorched Earth and Meteor look the same. The
  scorched ground is **one merged shape with a ragged pixel edge**, so the dash's and Pyroblast's
  many patches don't show as stacked circles (user, 2026-12-23; was a red circle per patch). The
  edge is up to 10 px inside the real one. No brighter inner circle (removed by the user, 2026-12-17).
- **Twin Orbs:** Q throws **two** Great Fireballs: the first aimed as usual (boss first), the
  second at the nearest *other* enemy in range. With only one enemy in range, one orb flies [P].
  Bigger Bang and Overcharge apply to both.
- **Meteor (R)** (user, 2026-12-17): a meteor falls from the sky onto **the spot with the most
  monsters** within **550 px** (the Great Fireball's range). It **doesn't** pick the boss or the
  nearest enemy: it picks the enemy with the most other enemies within the impact radius around
  it (the boss counts as one; a tie goes to the spot nearest to you) [P].
  - A red warning circle shows where it lands; the meteor falls in **0.6 s [P]**.
  - **128 damage [P]** (2× a Great Fireball) to everything within **120 px [P]**, with a big
    explosion and a screen shake, then that ground **burns for 2 s** (16 damage every 0.5 s).
  - **20 s cooldown [P]**, instant (no cast time), on the global cooldown. Greyed out with no
    enemy within 550 px.
- **Meteor Shower** (user, 2026-12-22; row 8, 1 point, **needs Meteor**): each Meteor brings
  **2 smaller meteors [P]** onto the next-thickest crowds in range, falling **0.15 s [P]** apart
  after the first. Enemies the first meteor covers don't count when picking them, and each one
  takes its own crowd, so they spread out. Each hits **64 damage [P]** within **80 px [P]** and
  leaves burning ground of that size. With no other crowd in range, fewer fall.
- **Combustion** (user, 2026-12-22; row 8, **3 points**): a monster that dies, whatever killed it,
  has a **10% chance per point** (30% at 3) to explode **0.15 s [P]** later: **32 damage [P]** to
  every enemy within **60 px [P]**, bosses too. A monster an explosion kills rolls again, so
  explosions can chain through a crowd. They never hurt you.
- **Ignite** (user, 2026-12-26; row 7, 1 point [P], passive): every enemy a Great Fireball or Pyroblast hits
  burns for **40% of that hit's damage over 10 s**, in 10 equal ticks, one a second [P].
  - **Each hit is its own burn with its own timer.** A new one doesn't remove or refresh the ones already
    there; they all run at once and add up (both orbs of Twin Orbs count).
  - The share is of the damage the hit did, so Bigger Bang and Overcharge raise it [P]. Without
    talents: 26 from a Great Fireball, 128 from a Pyroblast. Bosses burn too.
  - Burning enemies shed embers. The burn can kill, and counts as a normal kill. A lit Bombling isn't hurt by it.
- **Fire Totem (V)** (user, 2026-12-26; row 8, 1 point): plants a totem beside the mage that stands for
  **10 s [P]** and sends out a **Blast Wave around itself every 2 s [P]** (5 in all). **25 s cooldown [P]**,
  instant, on the global cooldown; it needs no target. Only one stands at a time.
  - Each wave does **50% of Blast Wave's damage** (32) and leaves **no burning ground** (user,
    2026-12-26; the totem first shot fireballs instead).
  - It reaches as far as your Blast Wave, Wide Wave included [P]. Quick Wave and Backdraft only work on your own [P].
  - Enemies ignore it and can't destroy it [P].
- **Backdraft** (user, 2026-12-26; row 6, 1 point, **needs Blast Wave**; the name is [P]): for **2 s**
  after the ring bursts out, monsters and bosses **inside the circle on the ground** are sucked to its middle
  (where it was cast, not where you are now), so you can step out and leave them bunched up. The
  circle is the one Scorched Earth burns, 80% of the wave's reach: 144 px, up to 192 px with Wide Wave,
  and the same size without Scorched Earth (user, 2026-12-26; was 320 px).
  - Monsters move at **280 [P]** (faster than any of them walks), bosses at **150 [P]**.
  - A boss that is **charging, or showing its charge lane, isn't moved**, so the warning stays true [P].
  - They still hurt you by touch, and Bomblings still light their fuse. Embers spiral inward to show it.
- **Fire Ward** (user, 2026-12-20; row 7, 1 point, **needs Pyroblast**): while you cast Pyroblast, **no damage of any
  kind** reaches you: touch attacks, projectiles, Eruption circles, Shatter Lines, and even a
  boss's charge. Enemy shots that reach you are absorbed (gone, no damage). A gold ring around
  the mage shows it [P]. It lasts exactly as long as the cast; moving or dashing cancels both.

The first batch was built on 2026-12-17; the talent cards got shorter (56 px) so 8 rows fit above
the buttons.

**More talents:** on hold (user, 2026-12-23), apart from Backdraft, Fire Totem and Ignite (user, 2026-12-26). Every slot in the 8 rows is taken.

### 6.3 Milestones

A perk at levels 10 and 20 (user, 2026-12-23). They unlock by themselves, cost no talent points and
can't be turned off [P]. The name "Milestones" is a proposal [P]. Numbers in `TUNING.milestones`.

- **Level 10, Warm Start:** every run starts with **25 shield**.
- **Level 20, Shield Potion:** its own key (**C** [P], can be rebound) gives **+50 shield** on a **2 min
  cooldown**. **Each chest takes 30 s off** the cooldown.
  - It's ready at the start of a run [P]. It works at any time, also while casting or dashing, and doesn't use
    the global cooldown [P].
  - The normal shield cap applies (50% of max HP), so at 100 HP one potion fills an empty shield. With the shield already full
    the key does nothing and costs no cooldown [P].
- **Level 30:** nothing yet. Double Dash (two stored dashes) was built and removed for now by the user
  (2026-12-23).

A run uses the level you had when it started. A Milestone reached with a run's XP is named on the results
screen. The Character screen lists both, dimmed until their level. Test mode has both.

## 7. Battlefield

- **Large bounded map**, about **4000 × 4000 px [PROPOSAL]** (several screens in each direction). The camera follows the player.
- **The camera never stops at the map edge** (user, 2026-12-22): the mage stays in the middle of the
  screen, so near an edge you see past it (the dark background). Before, the camera stopped at the edge and
  the mage could walk down under the HUD.
- Map edges are solid. The background is a tiled pixel-art ground.
- Obstacles (rocks, ruins) come later. The first version is open ground with edges.

## 8. Screens

1. **Start screen:** level and XP bar, Start Run, the map, How to Play, Talents (shows unspent points), Character, Difficulty, Controls, Reset Progress (with a confirm step). Settings (volume) come with M7. Keyboard (↑/↓, Enter) and mouse both work.
2. **Talent tree screen:** the tree as rows of cards, each row centred (§6.2). Click or Enter to add a point, right-click or Backspace to remove one, and "Reset talents" refunds everything for free. Locked rows are dimmed. **A talent's description shows as a tooltip** next to its card when the mouse hovers it (user, 2026-12-16, replacing the panel at the bottom). With the keyboard, the tooltip follows the selected card. It says what the talent does, its points, and why it's locked if it is. Saved on every change.
3. **Controls screen** (new 2026-12-16, user's request): one row per action (move up, down, left,
   right, Flame Dash, Great Fireball, Pyroblast, Blast Wave, Meteor, Fire Totem, Shield Potion) with its key. Pick a row, press a key
   to bind it. A key that's already used swaps with the other action, so no key does two things
   and no action is left unbound. Esc cancels a rebind and stays fixed for pause and back.
   "Reset to defaults" restores WASD, Space, Q, E, F, R, V, C. The arrow keys keep working for moving
   alongside the bound keys. Bindable: letters, digits, Space, Shift, Ctrl, Alt, Tab, Enter and
   Backspace. The HUD shows the bound key on each ability, and the line of keys at the bottom of
   the start screen follows the bindings (talent texts no longer name keys). Bindings are a setting,
   so test mode uses the real ones. Saved on every change.
4. **Game:** world plus HUD (countdown clock, boss HP bar, "3/3 bosses remain" under it (user, 2026-12-23; the boss you're fighting counts until it dies), ability cooldowns with icons, player HP/shield).
5. **Pause** overlay (Esc): Resume, or Quit run. **Quitting counts as a loss** (50% XP kept).
6. **Results** screen.
7. **Character screen** (user, 2026-12-23): opened from the start screen. The mage with his level,
   max HP and max shield on the left, and three cards that explain what he can do from the start:
   how the **auto-attack** picks its target, how the **Great Fireball** does, and how **Cauterize**
   heals. The numbers follow your talents (the test build in test mode). The Milestones (§6.3) are listed
   under the mage.
8. **How to Play** (user, 2026-12-23): five pages on how the game works: the goal, moving, fighting, staying
   alive and getting stronger. **It doesn't explain boss mechanics;** finding those out is part of the game. Each page
   has a few short lines and a small looping scene made of the game's own sprites. ◀ ▶ or the arrow keys turn
   the page, Esc goes back. Keys follow the bindings and numbers come from the tuning. On a brand-new save,
   the start screen shows "New here? Read How to Play first" under the mage [P].

**Look of all screens (M6c, decided with the user 2026-12-15):**
- **Living title screen:** the selected map's ground drifts slowly behind the menu, embers rise,
  and the mage stands on the left in his glow. "PYROS" is a pixel-art logo in fire colours.
  **Every 4–7 s [P] the mage uses one of his abilities** (added 2026-12-16): the Great Fireball
  throw (an orb flies off and fizzles) or Blast Wave (the ring of fire at his feet), picked at
  random (the dash lean was tried and removed by the user), with the same animations and effects as in a run. Just for show: nothing to hit.
- Every menu sits in a **framed pixel panel**. The selected item is obvious: a filled bar behind
  it, a ▶ marker, and brighter text.
- **Font: Nunito bold everywhere** (OFL licence, bundled so it works offline), the HUD too.
  Chosen by the user on 2026-12-16 after a side-by-side trial in the real screens: the pixel font
  Tiny5 was hard to read. Also tried: Jersey 10, VT323, DotGothic16, Silkscreen, Press Start 2P.
  Nunito is not a pixel font; the logo and all art stay pixel art. (Before Tiny5, Pixelify Sans
  was dropped: its B, 5, E and "fi" read as G, S, € and A.)
- **Talent screen:** talents as framed cards. Points shown as pips (●●○), abilities (1-point
  talents) with a gold frame, locked rows clearly marked with what opens them, and descriptions in a
  hover tooltip (was a description panel at the bottom until 2026-12-16).
- **Difficulty screen:** each setting shows its step as pips, and the XP multiplier is shown large.
- **Results screen:** less text. A big title, three stat chips (time, kills, bosses), "+N XP" in
  large type (no breakdown of map or difficulty bonuses; only "50% kept on a loss" after a loss), then an **animated XP bar**: it starts where you were, fills with what you gained,
  and on each level-up the level number pops in and the bar starts over, until it stops at your
  new progress. After a level-up, a line under the bar says how many **new talent points** the run
  gave, and how many you can spend in total if you had some saved (user, 2026-12-23; not in test
  mode, which has its own build). A newly unlocked map gets its own banner (in the XP panel). **Next map** (after a win, §4.5) /
  Play again / Talents / Menu as buttons; Next map comes first and is selected when it's there.
  **Talents** shows how many points you can spend and is there only when you have some (user,
  2026-12-23); going back from the talent screen leads to the start screen.

## 9. Difficulty settings (start screen)

**Rebased on 2026-12-17 (user):** what used to be **all three on Very high is the new Normal**.
Runs get more crowded and tougher by default, and the player's damage goes up to match, so
abilities hit harder and feel stronger.
- The old Very high values (monster amount ×2, spawn frequency ×1.6, monster and boss HP ×2)
  move into the base numbers in `TUNING`, so Normal is ×1 again.
- **All player damage ×2 [P]** (auto-attack, Great Fireball, Blast Wave, Pyroblast, Burning
  Skin, Scorched Earth's dash trail), so the one-shot rules still hold (Great Fireball kills a ghoul, Blast Wave
  kills imps and ghouls). The auto-attack doubles too (user, 2026-12-17). Built 2026-12-17:
  fireball 20, Great Fireball 80, Blast Wave 80, Burning Skin 20 per point; ghoul 40 HP,
  imp 20, brute 200, spitter 50, bloater 80; packs ×2 (imps 6); spawn interval 0.875 → 0.69 s;
  every boss's base HP ×2 (in `src/config/maps.ts`).
- **Player damage −20% (user, 2026-12-17)**, right after the rebase: "a bit too much damage".
  Every player damage source drops by 20%: fireball 16, Great Fireball 64 (Pyroblast 320),
  Blast Wave 64, Burning Skin 16 per point, Fire Trail (now Scorched Earth) 16. **Imp HP goes 20 → 16** so one
  fireball still kills an imp (a decided rule, §4.2); a ghoul (40) still dies to one Great
  Fireball or Blast Wave.
- Map scaling (§4.6) multiplies on top, as before.

Five steps each (Very low, Low, Normal, High, Very high), Normal by default, now around the new
Normal: ×0.5, ×0.75, ×1, ×1.25, ×1.5 for each setting [P]:
- Monster **amount**: monsters per spawn (above 1 they come in packs)
- **Spawn frequency**: how often spawns happen
- Monster **HP**: this also scales the **bosses**.

The values live in `TUNING.difficulty`. The save stores the step, not the value, so retuning doesn't break saves
(a saved Normal stays Normal, so it plays harder after the rebase; that's intended).

Harder settings increase the XP you earn and easier settings reduce it, so
players can't farm XP on easy mode. XP multiplier = (amount × frequency × HP) ^ 0.5,
kept between ×0.25 and ×3: all Very high gives ×1.84, all Very low gives ×0.35. It
applies to the run's XP before the loss penalty. The multiplier is shown only on the
difficulty screen itself, not in the start menu or on the results screen (user's choice,
2026-12-15). With about 3× the monsters on Normal, a run gives more monster XP than before (§14).

## 10. Save data

- Stored in `localStorage`: lifetime XP, difficulty settings, spent talent points (save version 3), and from M5d the highest unlocked map and the chosen map (version 4), and from M6d the key bindings (version 5; older saves get the defaults). Best results come later.
- **Version 6 (talent rework, 2026-12-17):** the migration **refunds all talents** (the tree changed
  shape, so old builds may not fit) and renames the `fireblast` key binding to `pyroblast`,
  keeping the key. The 10 starting points need no migration: points are worked out from the level.
- **Version 7 (Meteor, 2026-12-17):** adds the `meteor` key binding: **R**, or the first free
  letter if R is already bound. Talents are checked as usual (Fleet Foot and Phoenix points are
  dropped; if that leaves a row locked with points, the talents are refunded).
- **Version 8 (Scorched Earth, 2026-12-22):** a point in Fire Trail, Ember Field or Living Bomb
  becomes **1 point in Scorched Earth**; any other points in them are refunded. If its row (5 since version 13) isn't open
  with the points left, the Scorched Earth point is refunded instead, so the rest of the build is
  kept. Then talents are checked as usual.
- **Version 9 (Cauterize built in, 2026-12-23):** points in Cauterize and Steady Hands come back to
  spend. If a row they helped open is now locked, only the talents in it are refunded; the rest of
  the build is kept (test builds get the same treatment).
- **Version 10 (Hot Feet, 2026-12-23):** a point in Long Dash becomes a point in Hot Feet, which took its
  place (test builds too).
- **Version 11 (Shield Potion, 2026-12-23):** adds the `shieldPotion` key binding: **C**, or the first free
  letter if C is already bound.
- **Version 12 (Fire Totem, 2026-12-26):** adds the `fireTotem` key binding: **V**, or the first free
  letter if V is already bound. Talents need no migration: the new ones only fill empty slots.
- **Version 13 (swaps, 2026-12-26):** Scorched Earth swapped places with Backdraft, and Meteor with Hot Feet.
  Only talents whose row isn't open any more are refunded; the rest of the build is kept (test builds too).
- **Version 14 (Thick Skin, 2026-12-26):** points in Burning Skin move to Thick Skin, which took its place
  (test builds too).
- Key bindings read from a save are checked: unknown actions or keys, duplicates or a missing
  action reset the bindings to the defaults (the rest of the save is kept).
- Talents read from a save are checked: unknown talents are dropped, and if the points don't fit the level or leave a locked row with points, the talents are cleared (XP is kept).
- Versioned format, so later changes can migrate old saves instead of wiping them.
- A "Reset Progress" button with a confirm step. It clears level, XP, talents and maps and keeps the settings (difficulty and key bindings).

## 11. Art and assets

Pixel art. Development uses **placeholder shapes** (colored circles and squares)
until the game plays well. Real art gets swapped in at milestone 6.

How to get *good* assets (no quick fixes):

1. **Pick one main source for the world.** Mixing packs from different artists is the most common reason indie games look cheap. Choose one artist's or studio's pack (itch.io has a lot; search for "top-down pixel art fantasy" or "survivor-like asset pack") that covers ground tiles, monsters and props. Check the license allows use in your game.
2. **Commission the hero.** He's the one character on screen the whole time, and nobody sells a "hunched burnt fire mage." A pixel artist (r/gameDevClassifieds, the itch.io community, Fiverr, or ArtStation filtered for pixel art) draws him *in the style of your chosen pack*, with idle, walk, cast, hurt and death animations. Get quotes first. Prices vary a lot with frame count and how experienced the artist is.
3. **Buy fire VFX separately.** Fireballs, explosions and burn effects matter more than anything else for how the game *feels*. There are good pixel VFX packs on itch.io.
4. **AI image tools (another chat):** good for **concept art and mood boards** to show a commissioned artist what you want. They're bad at consistent sprite sheets and animation frames. Use them for direction, not as final assets.
5. **Draw it yourself:** Aseprite is the standard pixel tool. Realistic if you want to learn, but it's slow.

**Decided 2026-12-15:**
- **Scale:** art is drawn at **16×16 for the mage** (imps smaller, brutes and bloaters bigger,
  bosses 32×32 to 48×48) and shown at **2×**. On-screen sizes and gameplay stay exactly as with
  the placeholder shapes: the visible area and every range are unchanged.
- **Two steps:**
  - **M6a, interim art:** Claude draws simple pixel sprites in code (mage, all monsters, all 9
    bosses, projectiles, explosions, chests, the three grounds with scattered details) so the
    game looks like a game now.
  - **M6b, real art:** the user picks packs; they replace the interim sprites one at a time.
- **Art system:** one list (`src/config/art.ts`) holds every sprite's interim art. Real art
  replaces a sprite by **dropping `<name>.png` into `assets/sprites/`** (no code change): frames
  side by side, same count as the interim art, any whole-number scale; magenta counts as
  transparent. Files that don't fit fall back to the interim art with a console warning.
  `docs/ART_PROMPTS.md` has prompts for AI image tools for every sprite, the style guide, and
  the naming and size table.
- **Animation:** the mage has idle and walk and faces the way he moves. Monsters have a walk
  cycle. Bosses have idle and glow during their windup. Projectiles flicker.
- **Procedural motion (user, 2026-12-24):** so monsters and bosses don't feel static without new
  frames, the game moves the drawing on top of the art (`src/logic/motion.ts`, numbers in
  `TUNING.motion`): each step hops, squashes as it lands, stretches at the top and rocks side to
  side; standing still, they breathe. Each monster type has its own gait (ghouls shamble, imps
  skitter, brutes stomp, bloaters wobble, shards tumble, bomblings bounce), and members of a pack
  are out of step. A hit squashes them for a moment, a lit Bombling shakes and swells. **Every boss
  has its own gait (user, 2026-12-24):** it picks a base walk from a kit (`TUNING.motion.bossGaits`:
  stomp, march, prowl, waddle, float) and tweaks it in its `BossDef` (`gait`). Casters and the Void
  King float (a steady bob, no steps), the Juggernaut has the heaviest stomp, the hunters prowl, the
  Brood Mother waddles. Bosses **crouch and shake before a charge** and stretch into it. Other attacks still get no tell
  on the boss (§4.3). The pose is only applied while drawing, so **hitboxes never move or change
  size**. It works the same on real art files.
- **The mage is shown at 48 × 48** (art 16×16 at 3×, or more detailed art scaled to fit), bigger than
  his 32 px hitbox, so the hero reads well (user, 2026-12-15).
- **The mage glows:** a soft warm light around him, so he's easy to find in a crowd of monsters
  (added in M6a after screenshots showed him getting lost among imps).
- **Bosses** are a shared model (beast, caster, king) in the boss's palette, with optional extras
  drawn on top (§4.6).
- **Each map scatters its own decorations** on the ground (not solid): bones, rocks and embers;
  reeds, puddles and mushrooms; crystals, skulls and lava cracks.
- **Icons (2026-12-16, user's request):** every ability and every talent gets an icon, shown in
  the HUD's cooldown boxes and on the talent cards. **16×16 art [P]**, shown at 2× or 3×, through
  the art list like any sprite (`icon-<name>`, a PNG in `assets/sprites/` replaces the interim
  one). Interim icons are drawn in code until then. `docs/ART_PROMPTS.md` gets a **base prompt
  for icons** (shared frame, palette, lighting, readable at small size) and **one prompt per
  icon**: the 6 abilities (Flame Dash, Great Fireball, Pyroblast, Blast Wave, Meteor, Fire Totem), the 24
  talents, and Cauterize (built in). Ability talents (Pyroblast, Blast Wave, Meteor, Fire Totem) use the same icon as the ability, so
  there are 27 icons. The two Milestones (§6.3) add one each: 29 (2026-12-26).
- **Favicon (2026-12-23):** a pixel flame, `public/favicon.svg`.
  Talents that upgrade an ability show that ability's symbol with a small badge in the corner
  (clock = cooldown, plus = damage, bolt = Overcharge, flame = Cauterize, shield = Fire Ward).
  The Fireblast, Concussive Blast and Chain Blast icons go when those talents are removed (2026-12-17).
- **Where they show:** in the HUD each cooldown box shows its icon with the key in the bottom-right
  corner; the cooldown shade covers the icon and an out-of-range ability greys it. On the talent
  screen each card has its icon on the left, dimmed while its row is locked.
- **The hero** is decided later. Once the main pack sets the style, he's commissioned to match
  it, or a fitting character is found. Until then the interim mage stays.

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
| M5a | Content | Imp and Brute, chests and shield, balance pass for "barely winnable at level 1" |
| M5b | Talent tree design | Design session with the user: rows, nodes, abilities (E/R/F), healing. Result goes into this spec |
| M5c | Talent tree | Screen in the menu, spending and refunding points, talents working in the game. Test mode (`?test`) has its own build with all points, starting maxed |
| M5d | Maps | 3 maps unlocked in order, map choice on the start screen, per-map scaling and XP, 6 new bosses, Spitter and Bloater |
| M6a | Interim art | Art system (`src/config/art.ts`), interim pixel sprites for everything, animations, ground details per map |
| M6c | Screens | Living title screen, framed pixel panels, pixel font, clearer talent and difficulty screens, results with an animated XP bar |
| M6d | Playtest round 1 (2026-12-16) | Boss-rush runs, greyed-out abilities, Cauterize nerf and Quick Wave, centred talent rows with tooltips, font chosen, Next map after a win, the menu mage casting, Orb Tide, boss looks from a kit and the pyros-content skill, icons (prompts and interim art), Controls screen with key binds |
| M6e | Playtest round 2 (2026-12-17) | Map numbers on the start screen, difficulty rebased (old Very high = Normal, player damage ×2), 10 starting talent points, talent rework (Fireblast out, Quick Wave reworked, 8 rows, new talents), Pyroblast and the cast-time mechanic, second talent batch (Ember Field, Ricochet, Living Bomb, Twin Orbs, Meteor on R; Fleet Foot and Phoenix out), map 4 the Shattered Glacier (Shardling, Shatter Lines, enrage) |
| M6b | Real art | Packs picked by the user replace the interim sprites one at a time; the hero commissioned or found |
| M7 | Audio and polish | Music, SFX, screen shake, hit effects |

## 14. Open questions

1. **Runs may feel repetitive.** You chose no power-ups during a run, so every run plays much the same until your talents change. Chest and boss variety helps. If runs feel stale after M3 playtesting, should we revisit this?
2. **XP on loss:** is 50% right?
3. **Chest spawning:** a timed spawn plus a boss drop. Is that OK?
4. **XP with boss-rush runs (2026-12-16):** runs are now a few minutes shorter, so they give less
   monster XP. Leveling per minute played is about the same, but per run it's slower. Retune
   the XP curve or boss XP after playtests?
5. **Tree vs max level:** the tree holds 44 points, level 30 gives 39 (2026-12-26). Fine as is,
   or should a maxed player own the whole tree?
6. **Level 1 with 10 points (2026-12-17):** "barely winnable at level 1" (M5a) was tuned for a
   player with 0 points. With 10 points and the difficulty rebase, the first run needs a new
   balance pass.
7. **XP after the rebase:** about 3× the monsters on Normal means more XP per run. Lower monster
   XP, or keep it and let leveling speed up?

## 15. Out of scope (for now)

Multiplayer, mobile/touch, controller, multiple playable characters, power-ups
during a run, online leaderboards, a Steam build.
