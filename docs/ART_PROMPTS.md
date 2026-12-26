# Pyros art prompts

Prompts for AI image tools (ChatGPT, Midjourney, Gemini, PixelLab and so on) that describe every
sprite the game needs. At the end there's a short guide to getting the images into the game.

## How to use this file

1. **Start every new chat by pasting the style guide** (the next section). Then paste the prompt
   for the sprite you want. Every sprite then shares the same style, palette and view.
2. **Make one sprite at a time.** If you ask for a whole sheet of characters at once, the style
   drifts from one character to the next.
3. **Start with one good frame (the "key frame"), then ask for the animation frames.** Upload the
   key frame and say "same character, same size, same palette, next frame: …".
4. **Expect to clean up.** AI tools rarely produce a clean pixel grid. Open the image in a pixel
   editor (Aseprite, or the free Pixelorama or Piskel), fix stray pixels, and check the size.
   For a concept to show an artist, the raw image is fine.
5. If the tool can't make a transparent background, ask for **solid magenta (#FF00FF)**. The game
   turns magenta transparent by itself.

---

## Style guide (paste this first in every chat)

```
You are making pixel art sprites for "Pyros", a 2D top-down action game in the style of
Vampire Survivors: the player is a fire mage in the middle of the screen, surrounded by
swarms of monsters, fighting bosses on large dark maps.

STYLE
- Clean pixel art on a strict pixel grid. No anti-aliasing, no blur, no gradients, no
  soft shadows, no dithering noise. Hard pixel edges only.
- Every character has a 1-pixel dark outline (#120a06).
- Light comes from the top-left. Shade with 2–3 tones per colour, not more.
- Mood: dark fantasy, ash and embers. Fire is the brightest thing on screen; everything
  else is muted, so fire, enemies and danger stand out.
- View: top-down 3/4 view (you see the front and a bit of the top). Characters face
  RIGHT (the game mirrors them when they walk left).
- Readable at small size: strong silhouette, big shapes, few details.
- Transparent background (or solid magenta #FF00FF if transparency isn't possible).
- No text, no watermark, no frame, no ground shadow, no extra props.

PALETTE (stay close to these)
- Outline / darkest: #120a06
- Fire: core #fff0a0, yellow #ffe08a, gold #ffc23d, orange #ff8a1a, red #e0451a, deep red #a02a10
- Ash / stone: #7a5a4c, #4e3a32, #2e221d
- Bone: #f0e6c8, #d8ceb0
- Mage robe: #7a5a4c (light), #4e3a32 (dark), burn marks #f06a2a, glowing eyes #ffd34d

SIZE
- I will give an exact size in pixels for each sprite. Make the art fit that grid exactly.
  If you can't output that small, make it exactly 4× or 8× bigger with each art pixel as a
  perfect square block.
- Animation frames go side by side, left to right, in one row, all the same size.
```

---

## Concept and mood board (optional, good for direction)

```
Make a concept art mood board for Pyros (not pixel art, painted style is fine): a hunched,
half-burnt fire mage in a scorched robe with glowing eyes under a dark hood and flames
burning in his hands, standing in an ash field at night while rotting ghouls, small
red imps and a hulking brute close in. Embers in the air. Colour mood: near-black
browns and greys, with fire orange and yellow as the only bright colours.
```

---

## The hero: the fire mage

**Who he is:** a fire mage who has burned himself too many times. He's hunched, his robe is half
burnt with glowing ember spots, his face is hidden in a dark hood with two glowing yellow eyes, and
**his hands are on fire**. He's not a heroic knight. He's dangerous, a bit sad, and stubborn.

**Size:** 16 × 16 px per frame. **6 frames in one row:** 2 idle + 4 walk.

**Key frame:**
```
Pixel art sprite, 16x16 pixels, of the hero of Pyros: a hunched fire mage seen from a
top-down 3/4 view, facing right. Long ragged robe in ash-brown (#7a5a4c / #4e3a32) with
burnt holes and glowing orange ember spots (#f06a2a). Deep hood, face in darkness except
two glowing yellow eyes (#ffd34d). One hand stretched forward holding a small living
flame (yellow core, orange, red edge). Slightly bent forward, like he's tired but
determined. 1px dark outline. Transparent background.
```

**Animation frames** (upload the key frame first):
```
Same character, same size (16x16), same palette, same outline. Make a sprite sheet of
6 frames in one row, left to right, each 16x16:
1–2: idle, standing still; only the hand flame flickers (frame 2 swaps the flame's
     yellow and orange) and the robe hem moves 1 pixel.
3–6: walk cycle facing right: right foot forward, passing, left foot forward, passing.
     Body bobs 1 pixel. The hand flame keeps burning.
```

### The mage's spell animations (post these in the same chat as the mage)

Post these **in the chat where you made the mage**, one at a time, so he stays the same. Each
reply should be one image with the frames side by side, like the first sheet.

**First message (paste once, before the three below):**
```
Great, that's the mage. Now I need more animation sheets of the SAME character. For every
sheet keep exactly the same: character design, colours, pixel size, outline, scale and
facing direction (right), the same frame size as the sheet you made, frames side by side
in one row, transparent background, and the character standing on the same ground line in
every frame (his feet at the same height). Only his pose changes. I'll ask for one sheet
at a time.
```

**1. Casting a fireball (3 frames)**
```
Sheet 1: CASTING, 3 frames side by side.
1) Wind-up: his burning hand is drawn back behind him, the other hand reaches forward for
   balance, body tensed.
2) Sweep: he swings the arm forward, robe flying back, an arc of fire in front of his open hand.
3) Follow-through: the arm is stretched out to the right, the hand open and empty. No fireball
   in the picture (the game draws it).
```

**2. Dash (2 frames)**
```
Sheet 2: DASH, 2 frames side by side.
1) He leans hard forward to the right, about to burst into motion; robe pulled back
   behind him, the hand flame streaming backwards.
2) Mid-dash: body stretched forward and low, robe and hood flowing straight back, a trail
   of fire and embers behind his feet.
```

**3. Blast Wave (3 frames)**
```
Sheet 3: BLAST WAVE, 3 frames side by side.
1) He thrusts BOTH hands down towards the ground at his sides, palms down, body bent over.
2) Fire bursts up from the ground around his feet, flames licking at his robe.
3) The fire erupts outward in a low ring around him; he's crouched in the middle of it,
   hands still pressed down.
```

Save the three images in `assets/source/` (e.g. `mage-cast.png`, `mage-dash.png`,
`mage-blast.png`) and run this to combine them with the first sheet into the game's mage:

```
npm run sprite -- player --size 32 --frame 56 "assets/source/Hooded Mage Flame Animation Spritesheet.png:6:use=0-1" "assets/source/Hooded Fire Mage Walk Cycle.png:4:fit" "assets/source/Hooded Fire Mage Throwing Sequence.png:3:fit:at=0-620,620-1341,1342-1867" "assets/source/mage-dash.png:2:at=0-746@338,746-1774@1225" "assets/source/mage-blast.png:3" "assets/source/Hooded Mage’s Flamecasting Sprite Sheet.png:6:use=0-4:fit:black:rows=180-510:at=0-374@183,374-733@539,733-1091@897,1091-1452@1260,1452-1808@1620,1808-2172@1983" "assets/source/Hooded Mage’s Flamecasting Sprite Sheet.png:6:use=5:fit:black:rows=184-514:at=0-374@183,374-733@539,733-1091@897,1091-1452@1260,1452-1808@1620,1808-2172@1983"
```

This is the command that built the current mage: the 2 standing frames of the first sheet,
then the walk cycle, cast, dash, Blast Wave and Meteor. The order matters.
- `:use=0-1` takes only frames 0 and 1 of a sheet.
- `:fit` scales an upright sheet (walk, cast) so he's exactly as tall as when standing; image
  tools tend to draw each sheet at a slightly different size. Crouched sheets (dash, Blast Wave)
  are scaled by their measured pixel size instead, so he stays lower there.
- `:at=0-620,620-1341,1342-1867` gives each frame's own columns in the image, when the poses aren't
  evenly spaced, or to leave something out. The throwing sheet has a fireball painted next to his
  last pose; it's cut off there, because the game throws a real one. `0-746@338` also says which
  column is his middle, for the dash.
- `:black` makes a black background transparent. `:rows=180-510` (with `:at`) says where the top of his
  head and the ground are, when embers fall below his feet. Meteor's last frame is listed on its own
  because it's drawn a little lower; without that his eyes are lost.
- `:flip` mirrors a sheet where he faces left. The tool lines all sheets up by his feet
and keeps the scale of the first sheet, so he doesn't jump between animations. Animations you
haven't made yet just show him standing.

**Walk cycle (4 frames):** "Sheet: WALK, 4 frames side by side: right foot forward, passing,
left foot forward, passing; the robe swings, the body bobs one pixel." (Done: it's the
`Hooded Fire Mage Walk Cycle.png` sheet in the command above.)

---

## Fireball effects (post these in the mage chat too)

The two fireballs and their effects. The flames are drawn **flying to the right**; the game turns
them to the direction they fly. Same style, palette and pixel size as the mage. Transparent
background, frames side by side in one row, each effect centred in its frames.

**First message (paste once, before the six below):**
```
Now I need fire EFFECTS for this mage's spells, in exactly the same pixel art style, palette
and pixel size as the mage. Each sheet: frames side by side in one row, all the same size,
transparent background, the effect centred in every frame. No character in these, only fire.
```

**1. Fireball, flying (4 frames, loops)** — the small auto-attack
```
Sheet: FIREBALL, 4 frames that loop: a small fireball flying to the RIGHT. Bright white-yellow
round head on the right, a short flickering tail of orange and red flames streaming to the
left, a few sparks breaking off the end. Each frame the flames of the tail flicker differently.
About the size of the flame in the mage's hand.
```

**2. Great Fireball, flying (4 frames, loops)** — Q
```
Sheet: GREAT FIREBALL, 4 frames that loop: a big, powerful fireball flying to the RIGHT, about
twice the size of the mage's head. A swirling ball of fire with a white-hot core, orange and
red flames rolling around it, a long trail of fire and embers streaming to the left. Each frame
the flames swirl a bit further.
```

**3. Cast flash (3 frames, plays once)** — at his hand when a fireball leaves it
```
Sheet: CAST FLASH, 3 frames played once. ONLY the flash: no mage, no hand, no arm, no
character at all, just the burst of fire floating on a transparent background, centred in
each frame. 1) a small white-hot spark, 2) a bigger star-shaped burst of yellow and orange
flame, 3) a thin ring of red fire fading out.
```
(The first try included the mage, whose arm overlapped the flash, so it couldn't be cut out.
If the image tool keeps adding him, say "effect only, like the explosion sheet".)

**4. Fireball impact (5 frames, plays once)** — when a fireball hits
```
Sheet: FIRE IMPACT, 5 frames played once: a fireball hitting something. 1) a small white
flash, 2) a round burst of yellow fire, 3) bigger orange flames bursting out with sparks,
4) a ring of red fire with an empty middle, 5) a few fading embers and smoke wisps.
```

**5. Great Fireball explosion (6 frames, plays once)** — the Great Fireball's first hit
```
Sheet: GREAT EXPLOSION, 6 frames played once: a big fire explosion, much larger than the
impact. 1) a white-hot flash, 2) a growing ball of yellow fire, 3) a huge orange fireball with
flames licking outward, 4) a thick ring of fire with a dark empty centre and flying sparks,
5) the ring breaking into dark red flames and grey smoke, 6) a fading ring of grey smoke.
```

**6. Fizzle (4 frames, plays once)** — a fireball running out of range
```
Sheet: FIZZLE, 4 frames played once: a small fireball going out. 1) a dying orange flame,
2) it turns into a small puff of grey smoke with a last orange spark, 3) the smoke puff grows
and thins out, 4) a faint grey wisp almost gone.
```

Save them in `assets/source/` and run one command per effect. `--center` centres effects
instead of lining them up by the feet, and finds the frames by the empty gaps between them
(image tools often space a growing explosion unevenly). These built the current effects:

```
npm run sprite -- fireball --center --size 12 "assets/source/Pixel-Art Fireball Animation Sprite Sheet.png:4"
npm run sprite -- great-fireball --center --size 24 "assets/source/Pixel-Art Great Fireball Sprite Sheet.png:4"
npm run sprite -- fire-impact --center --size 16 "assets/source/Pixel Art Fire Explosion Spritesheet.png:5"
npm run sprite -- great-explosion --center --size 32 "assets/source/Pixel Art Explosion Animation Frames.png:6"
npm run sprite -- fizzle --center --size 12 "assets/source/Pixel-Art Fire Fizzle Frames.png:4"
npm run sprite -- cast-flash --center --size 12 "assets/source/<cast flash image>.png:3"
```

(Or just tell me you've added them and I'll run them.)

---

## Burning ground: one small flame

The fire that Scorched Earth and Meteor leave on the ground. It's **one small flame**; the game
scatters copies of it over the burning area, so it stays sharp at any size.

```
Pixel art sprite sheet, 4 frames side by side in one row, 16x16 pixels per frame. A small low
flame burning on the ground, seen slightly from above, for a dark fantasy action game. Deep red
(#d0381a) at the edges, orange (#ff8a1a) inside, a small pale yellow (#fff0a0) core at the
bottom. Each frame the flame flickers and changes shape a little, and the frames loop. The base
of the flame stays in the same spot in every frame. Wide and low, not a tall torch flame. No
character, no ground, no smoke. Transparent background.
```

This built the current one (no `--center`: the flame is lined up by its base):

```
npm run sprite -- burning-ground --size 8 --frame 16 "assets/source/Pixel-Art Flame Animation Sprite Sheet.png:4"
```

---

## Blast Wave: the ring of fire (post in the mage chat too)

The ring that bursts out from the mage when he presses F. Drawn **at full size, seen from
straight above**; the game grows it from his feet outward and fades it at the end.

```
Sheet: BLAST WAVE RING, 4 frames that loop, same pixel art style and palette as the mage.
A flat ring of fire seen from straight above (a perfect circle, not tilted), filling the
frame: a band of fire about one eighth of the ring's width, with flames licking OUTWARD from
the ring and a few sparks flying off. The middle is completely EMPTY (transparent). White-yellow
fire on the inner side of the band, orange in the middle, dark red at the outer flame tips.
Each frame the flames flicker and shift a little around the ring. Transparent background,
the ring centred in every frame, nothing else in the picture.
```

Save it in `assets/source/` and run (or tell me):

```
npm run sprite -- blast-wave --center --size 120 "assets/source/Pixel-Art Flaming Ring Sprite Sheet.png:4"
```

---

## Monsters

Each one has 2 frames (a small walk or idle loop) in one row.

**Ghoul (16 × 16, 2 frames):** the basic enemy, slow and in large numbers.
```
Pixel art sprite sheet, 2 frames of 16x16 in one row: a rotting ghoul from a top-down
3/4 view, facing right. Hunched, sickly green-grey skin (#7f9c62 / #5f7a4a / #3c4f2e),
torn dark rags, pale yellow-green glowing eyes, one arm reaching forward. Frame 1 and 2:
legs alternate (shuffling walk). 1px dark outline, transparent background.
```

**Imp (12 × 12, 2 frames):** fast, comes in groups of 3, a little faster than the player.
```
Pixel art sprite sheet, 2 frames of 12x12 in one row: a tiny red fire imp from a
top-down view, front facing. Red skin (#e0663a / #c0442a / #7a2214), two small bone-white
horns, little bat wings, yellow eyes, mischievous grin. Frame 1 wings down, frame 2
wings up (flapping). 1px dark outline, transparent background.
```

**Brute (24 × 24, 2 frames):** slow, tough, hits hard.
```
Pixel art sprite sheet, 2 frames of 24x24 in one row: a hulking brute ogre from a
top-down 3/4 view, front facing. Grey-brown stony skin (#8a7660 / #6b5a4a / #463a30),
huge shoulders, small head, two bone tusks, red glowing eyes, dark loincloth. Frame 1
and 2: heavy stomping step, legs apart then together. 1px dark outline, transparent
background.
```

**Spitter (14 × 14, 2 frames, map 2 onwards):** keeps its distance and spits green blobs.
```
Pixel art sprite sheet, 2 frames of 14x14 in one row: a carnivorous swamp plant monster
from a top-down 3/4 view, front facing. A teal bulb head (#6ad0b0 / #3aa58a / #1e6a56)
with a wide mouth full of small pale teeth, on a short dark-green stem. Frame 1 mouth
wide open, frame 2 mouth shut. 1px dark outline, transparent background.
```

**Bloater (20 × 20, 2 frames, map 3):** slow, bursts when it dies.
```
Pixel art sprite sheet, 2 frames of 20x20 in one row: a bloated round purple creature
from a top-down 3/4 view, front facing. Swollen body (#c095d4 / #9a6ab0 / #6a4080) with
glowing red-pink veins (#d04a6a), tiny yellow eyes, small stubby legs. It looks like it
is about to pop. Frame 2: veins pulse brighter and the body swells 1 pixel. 1px dark
outline, transparent background.
```

**Shardling (20 × 20, 2 frames, map 4):** a slow ice golem that shatters into Shards.
```
Pixel art sprite sheet, 2 frames of 20x20 in one row: a small blocky golem made of
cracked ice, top-down 3/4 view, front facing. Pale blue ice (#d8f0ff / #8fc8e8 / #4a7a9a)
with darker cracks, two glowing bright blue eyes (#3ad0ff), heavy square arms and stubby
legs. Frame 2: it bobs one pixel down as it steps. 1px dark blue-black outline
(#0e1a24), transparent background.
```

**Shard (8 × 8, 2 frames, map 4):** a quick splinter left by a broken Shardling.
```
Pixel art sprite sheet, 2 frames of 8x8 in one row: a small jagged splinter of ice,
diamond shaped, pale blue (#d8f0ff / #8fc8e8) with a white glint. Frame 2: the glint moves
to the other side. 1px dark blue-black outline (#0e1a24), transparent background.
```

**Bombling (14 × 14, 3 frames, map 5):** a walking bomb that runs at you and explodes.
```
Pixel art sprite sheet, 3 frames of 14x14 in one row: a small round bomb creature from a
top-down 3/4 view, front facing. Violet shell (#a070e8 / #6a35b0 / #3e1c70), angry yellow
eyes (#ffe060), a short fuse with an orange spark on top, two quick little legs. Frames 1
and 2: running, legs swap. Frame 3: the same bomb flashing almost white just before it
explodes. 1px dark outline (#120818), transparent background.
```

---

## Bosses

In the game, bosses share three body models (beast, caster, king) recoloured per boss, with
extras like a flame crown or egg sacs on top (SPEC.md §4.6). A real-art PNG is still made per boss,
so each one can look as unique as you like.

Each boss is **32 × 32 px, 2 frames** (idle: frame 2 makes the eyes or magic pulse brighter),
front facing, and much more detailed than the monsters. The colour given is the boss's main
colour.

```
Pixel art boss sprite sheet, 2 frames of 32x32 in one row, top-down 3/4 view, front
facing, for the boss [NAME]: [DESCRIPTION]. Main colour [COLOUR] with lighter and
darker tones of it. Frame 2: the glowing parts (eyes, magic, cracks) pulse brighter.
1px dark outline, transparent background.
```

Fill in `[NAME]`, `[DESCRIPTION]` and `[COLOUR]` from this list:

| File | Map | Name | Description | Colour |
|---|---|---|---|---|
| `boss-0-0` | Ashen Fields | The Charger | a horned beast built to ram, lowered head with two big curved horns, massive shoulders, hooves | rust red #8a3b2e |
| `boss-0-1` | Ashen Fields | The Caster | a tall robed sorcerer with a hood, glowing eyes and a floating purple orb in each hand | violet #5b3a8a |
| `boss-0-2` | Ashen Fields | The Warlord | an armoured giant with a crown of iron spikes, gold-trimmed pauldrons and a war belt | black iron #2e2e2e, gold trim |
| `boss-1-0` | Cinder Marsh | The Brood Mother | a swollen, many-legged beast with egg sacs on her back, from which imps hatch | mud brown #8a5a2e |
| `boss-1-1` | Cinder Marsh | The Hunter | a lean, fast horned predator crouched to pounce, sharp claws, wild eyes | moss green #3a6b3a |
| `boss-1-2` | Cinder Marsh | The Storm Caller | a hooded marsh witch surrounded by crackling blue lightning and swirling rain | storm blue #2e4a8a |
| `boss-2-0` | Obsidian Keep | The Juggernaut | an enormous armoured battering-ram demon with obsidian plates and a lowered horned helm | dark blood #4a2e2e |
| `boss-2-1` | Obsidian Keep | The Sorcerer | an elegant robed archmage with a high collar, a staff of purple crystal and runes floating around him | royal purple #6a2e8a |
| `boss-2-2` | Obsidian Keep | The Pyre King | the final boss: a burning king of obsidian and fire with a crown of flames, molten cracks across his armour and a burning cape | fire red #8a1a1a, molten orange |
| `boss-3-0` | Shattered Glacier | The Rime Hound | a lean, fast ice hound with frost on its back, white claws and pale blue glowing eyes, built to charge | ice blue #5a8ab0, white |
| `boss-3-1` | Shattered Glacier | The Frost Witch | a tall witch in a white hooded robe with a staff of pale blue ice, frost swirling around her hands | white #e8f0f8, pale blue #9fe0ff |
| `boss-3-2` | Shattered Glacier | The Frozen King | the final boss: a king in blue-black armour with a crown of jagged ice spikes, frost on his cape and pale blue glowing eyes | blue-black #1e2a44, pale blue #9fe0ff |
| `boss-4-0` | Rift Sanctum | The Rift Stalker | a hulking horned beast from the void, dark violet hide, glowing purple eyes and claws, purple energy leaking from cracks in its body | dark violet #3e3158, purple #9a5ae0 |
| `boss-4-1` | Rift Sanctum | The Pylon Keeper | a tall hooded temple guardian in teal robes with glowing purple eyes, small stone obelisks floating around the hands | teal #2a8a88, purple #b060ff |
| `boss-4-2` | Rift Sanctum | The Void King | the final boss: a king in black-purple armour with a crown of floating crystal shards with glowing tips, a cape that fades into the void | black-purple #2a1a40, purple #b060ff |

---

## Maps: ground and decorations

**Ground tiles** (one image per map, any size, e.g. 64 × 64 or 128 × 128; it **must tile
seamlessly**: the right edge continues into the left, the top into the bottom):
```
Seamless tileable pixel art ground texture, 64x64 pixels, top-down view, for a dark
action game. [GROUND]. Low contrast and dark so characters and fire stand out clearly
on top of it. No large features, no objects, no lighting gradient. Hard pixels.
```

| File | Map | `[GROUND]` |
|---|---|---|
| `ground-0` | Ashen Fields | Scorched ash and dirt, dark brown (#2a201a / #33271f), with faint cracks and a few tiny dull ember specks |
| `ground-1` | Cinder Marsh | Dark swamp mud and moss, murky green-brown (#1e2418 / #252c1d), small wet patches |
| `ground-2` | Obsidian Keep | Dark obsidian stone floor, purple-grey (#1f1a24 / #27202e), faint purple veins and fine cracks |
| `ground-3` | Shattered Glacier | Pale cracked ice, light blue-grey (#8fa9ba / #9ab4c4), fine white cracks and a few frosty specks; muted so fire and monsters stand out |
| `ground-4` | Rift Sanctum | Ruined temple floor of near-black blue-green stone (#14211f / #1a2b29), worn slabs, fine cracks with a faint teal glow (#1e5a56) |

**Decorations** (single images, small, about 10 × 8 px; they're scattered on the ground and are
not solid):
```
Pixel art decoration sprite, about 10x8 pixels, top-down view, for a dark fantasy game
ground: [OBJECT]. Muted colours, 1px dark outline, transparent background.
```

| File | Map | `[OBJECT]` |
|---|---|---|
| `deco-rock` | 1, 2 and 4 | a small grey-brown rock |
| `deco-bones` | 1 | a pair of crossed old bones |
| `deco-ember` | 1 | a crack in the ground with a dim glowing ember inside |
| `deco-reeds` | 2 | a tuft of swamp reeds with brown tips |
| `deco-puddle` | 2 | a small dark puddle with a pale reflection |
| `deco-mushroom` | 2 | a small cluster of red-capped swamp mushrooms |
| `deco-crystal` | 3 | a small cluster of purple obsidian crystals |
| `deco-skull` | 3 | an old yellowed skull |
| `deco-lavaCrack` | 3 | a thin crack in black stone glowing with lava |
| `deco-iceShard` | 4 | a small cluster of pale blue ice shards pointing up |
| `deco-iceCrack` | 4 | a thin bright crack in pale ice |
| `deco-snowDrift` | 4 | a small low drift of white snow |
| `deco-runeCrack` | 5 | a small crack in dark stone glowing teal, shaped like a broken rune |
| `deco-brokenPillar` | 5 | the broken stump of a small grey-green stone pillar |
| `deco-voidPool` | 5 | a tiny black hole in the ground with a purple rim and a star inside |

---

## Effects and items

All frames in one row. Keep them simple and bright: these are the most important things to read
during a fight.

| File | Size per frame | Frames | Prompt |
|---|---|---|---|
| `boss-shot` | 7 × 7 | 2 | A round magic bolt, bright violet with a pink core and dark purple rim. Frame 2: core pulses. |
| `spitter-shot` | 6 × 6 | 2 | A round glob of glowing green spit, pale mint core, dark green rim. Frame 2: core pulses. |
| `tide-orb` | 12 × 12 | 2 | A round orb of fire for the Orb Tide (a wall of them sweeps the map): dark red rim, red and orange body, pale yellow hot core. Frame 2: the core flares bigger. |
| `void-orb` | 22 × 22 | 2 | A big round ball of void energy: pale violet rim, deep purple body, bright white core. Frame 2: the core turns dark, as if it's collapsing inward. |
| `pylon` | 16 × 16 | 2 | A dark blue-grey stone obelisk standing on a wide base, with a glowing violet crystal in its tip and middle. Frame 2: the glow is brighter. |
| `fire-totem` | 16 × 19 | 2 | A squat carved wooden idol with burning eyes and a glowing mouth, and a fire burning in the bowl on its head. Frame 2: the fire flickers. |
| `explosion` | 16 × 16 | 4 | A fire explosion played once: 1) small white-hot flash, 2) round fireball, 3) ring of fire with an empty middle, 4) thin fading red ring. |
| `chest` | 16 × 16 | 2 | A small wooden treasure chest with gold bands and a gold lock, front view. Frame 2: a gleam of light on the lock. |
| `ember` | 2 × 2 | 1 | A single tiny pale-orange square (used for rising embers on the title screen). |

**Logo** (`logo`, one image, about 31 × 9 px or any size with the same shape; it's scaled to fit
248 × 72):
```
Pixel art game logo reading "PYROS" in thick blocky pixel letters, filled with a
fire gradient from pale yellow at the top through orange to deep red at the bottom,
with a 1px near-black outline around every letter. Transparent background.
```

---

## Icons: abilities and talents

Every ability and talent has a **16 × 16 icon, 1 frame**, shown at 48 × 48 in the HUD's cooldown
boxes and on the talent cards. Make them all in **one chat** so they match: paste the style guide,
then the base prompt below, then one icon prompt at a time (upload the first finished icon with
each new request: "same frame, same style, new icon: …").

**Base prompt for icons** (paste after the style guide; it overrides "no frame" for icons only):

```
Now we make ICONS for the abilities and talents of the fire mage. Rules for every icon:
- Exactly 16x16 pixels (or exactly 4x / 8x bigger with each art pixel a perfect square).
- A square icon with a 1-pixel dark outline (#120a06) and slightly rounded corners
  (the corner pixels are transparent). Inside: a dark warm background, #3a2416 in the top
  half and #2a1a10 in the bottom half.
- One big, simple symbol in the middle, about 12x12 pixels, with its own dark outline.
  It must read at a glance at 48x48 pixels on screen: bold silhouette, 2-3 tones per colour.
- Fire symbols use the fire palette (core #fff0a0, orange #ff8a1a, red #d0381a).
- Talents that upgrade an ability show THAT ability's symbol plus a small 7x7 badge in the
  bottom-right corner, overlapping the frame: a white clock = shorter cooldown, a gold plus =
  more damage, a gold bent arrow = bounces on, a gold lightning bolt = double damage on the
  first hit, a small flame = heals (on the dash: leaves fire).
- Same frame, background and lighting (top-left) on every icon, so they look like one set.
```

| File | Used for | Prompt |
|---|---|---|
| `icon-flame-dash` | Flame Dash (Space) | A flaming arrow dashing to the right: bright white-yellow arrowhead, a streak of orange fire and speed lines trailing to the left. |
| `icon-great-fireball` | Great Fireball (Q) | A big fireball flying to the upper right: round white-hot core, orange and red flames, a short fiery tail to the lower left. |
| `icon-pyroblast` | Pyroblast (E), and the Pyroblast talent | A huge fireball filling the whole frame like a small sun: white-hot centre, yellow, then orange and a dark red rim, no tail. |
| `icon-meteor` | Meteor (R), and the Meteor talent | A burning grey rock falling from the upper left to the lower right, with a long trail of orange fire behind it. |
| `icon-blast-wave` | Blast Wave (F), and the Blast Wave talent | A ring of fire seen from above: a thick orange-red ring with a bright yellow inner edge and an empty dark middle. |
| `icon-quick-fuse` | Quick Fuse (Great Fireball cooldown) | The Great Fireball symbol with a white clock badge. |
| `icon-bigger-bang` | Bigger Bang (Great Fireball damage) | The Great Fireball symbol with a gold plus badge. |
| `icon-overcharge` | Overcharge (Great Fireball first hit ×2) | The Great Fireball symbol with a gold lightning-bolt badge. |
| `icon-quick-wave` | Quick Wave (Blast Wave cooldown per enemy hit) | The Blast Wave ring with a white clock badge. |
| `icon-rapid-fire` | Rapid Fire (auto-attack fires faster) | The tall single flame with a white clock badge. |
| `icon-wide-wave` | Wide Wave (Blast Wave reaches further) | A thin ring of fire seen from above that reaches the very edge of the frame, with a dark middle. |
| `icon-ricochet` | Ricochet (a killing fireball bounces on) | The tall single flame with a gold bent-arrow badge. |
| `icon-scorched-earth` | Scorched Earth (the dash, Blast Wave and Pyroblast leave burning ground) | A row of small flames standing on a strip of cracked, glowing red ground. |
| `icon-combustion` | Combustion (dying monsters may explode) | A white-hot burst in the middle with short orange rays shooting out in every direction. |
| `icon-meteor-shower` | Meteor Shower (Meteor brings smaller ones) | The Meteor rock with a small badge of three tiny falling rocks. |
| `icon-fire-totem` | Fire Totem (V), and the Fire Totem talent | A carved wooden idol's face with glowing eyes and mouth, fire burning on top of its head. |
| `icon-backdraft` | Backdraft (Blast Wave sucks enemies in) | The Blast Wave ring with a small badge of gold arrows pointing to a white middle. |
| `icon-ignite` | Ignite (Great Fireball and Pyroblast set enemies on fire) | The Great Fireball symbol with a small flame badge. |
| `icon-fire-ward` | Fire Ward (no damage while casting Pyroblast) | The Pyroblast sun with a small gold shield badge. |
| `icon-twin-orbs` | Twin Orbs (Q throws two Great Fireballs) | Two small Great Fireballs flying side by side to the upper right, one higher than the other. |
| `icon-hotter-flames` | Hotter Flames (auto-attack damage), and the auto-attack on the Character screen | A tall single flame, white-hot at the bottom, with a gold plus badge. |
| `icon-twin-flame` | Twin Flame (a second auto-attack shot) | Two identical small flames side by side. |
| `icon-toughened` | Toughened (max HP) | A big red heart with a pink highlight at the top left. |
| `icon-cauterize` | Cauterize (built in: heal on kill; shown on the Character screen) | The red heart with a small flame badge. |
| `icon-flame-guard` | Flame Guard (shield on dash) | A pointed kite shield in light blue (#7fd8ff) with a pale highlight on the left edge. |
| `icon-hot-feet` | Hot Feet (touch hits shorten the dash cooldown) | The Flame Dash arrow with a white clock badge. |
| `icon-warm-start` | Warm Start (level 10 Milestone: start with shield) | The light-blue kite shield with a small flame badge. |
| `icon-shield-potion` | Shield Potion (C, level 20 Milestone) | A round glass flask with a cork, half full of glowing light-blue liquid (#7fd8ff). |
| `icon-burning-skin` | Burning Skin (monsters touching you burn) | The mage's hooded silhouette (dark grey-brown robe, two glowing yellow eyes) with small orange flames all around its outline. |

---

## Getting the images into the game

**Images from an AI tool: clean them up first with one command.** AI images usually have lots of
empty space around the sprite, no clean pixel grid, and half-transparent pixels. This command
fixes all three and saves the result in the right place under the right name:

```
npm run sprite -- <name> --size <pixels> "assets/source/<your image>.png:<frames>"
```

- `<name>`: the file name from the table below, without `.png` (e.g. `player`, `monster-imp`).
- `:<frames>` after the image: how many frames sit side by side in it. You can list several
  images; their frames are joined in that order and lined up by the character's feet.
- `--size`: how many pixels tall the art should be. Use the "art size" from the table, or
  double it for more detail.
- `--frame` (optional): the frame size, if the art needs room around it (the mage uses 56).
- Keep your original images in `assets/source/`. The game only reads `assets/sprites/`.

Example (the mage, see "The mage's spell animations" for all his sheets):
`npm run sprite -- player --size 32 --frame 56 "assets/source/Hooded Mage Flame Animation Spritesheet.png:6"`

**Images that are already clean pixel art** go straight in:

1. **Save the PNG in `assets/sprites/`** (subfolders are fine, e.g. `assets/sprites/bosses/`).
2. **Name it exactly like the "File" names above**, plus `.png`: `player.png`, `monster-imp.png`,
   `boss-1-2.png`, `ground-0.png`, and so on. The mage is **`player.png`**.
3. **Frames go side by side in one row**, in the order listed, all the same width. A 6-frame mage
   at 16 × 16 is one image of 96 × 16 px.
4. **Any whole-number size works.** The game scales each sprite to the right on-screen size with
   sharp pixels, so 16 × 16 frames and 64 × 64 frames of the mage both work. Ground tiles and
   decorations are shown at 2× their own size.
5. **Transparent background, or magenta (#FF00FF).** Magenta is made transparent.
6. **Check it:** with `npm run dev` running, the page reloads by itself. Open
   http://localhost:5173/?art to see every sprite and its animation side by side.
7. **If something is wrong,** open the browser console (F12). A file with an unknown name, or one
   whose width doesn't split into the right number of frames, is reported there. The game then
   keeps using the built-in placeholder art for that sprite, so nothing breaks.

To go back to the placeholder art, delete (or rename) the PNG.

| File | Frames | Art size per frame | Shown in game at |
|---|---|---|---|
| `player` | 20: 2 idle, 4 walk, 3 cast, 2 dash, 3 Blast Wave, 6 Meteor (fewer is fine) | 32 tall in 56 × 56 frames (use the command above) | 48 tall |
| `monster-ghoul` | 2 | 16 × 16 | 32 × 32 |
| `monster-imp` | 2 | 12 × 12 | 24 × 24 |
| `monster-brute` | 2 | 24 × 24 | 48 × 48 |
| `monster-spitter` | 2 | 14 × 14 | 28 × 28 |
| `monster-bloater` | 2 | 20 × 20 | 40 × 40 |
| `monster-shardling` | 2 | 20 × 20 | 40 × 40 |
| `monster-shard` | 2 | 8 × 8 | 16 × 16 |
| `monster-bombling` | 3 | 14 × 14 | 28 × 28 |
| `boss-0-1`, `boss-1-1`, `boss-2-1`, `boss-3-1`, `boss-4-1` | 2 | 32 × 32 | 64 × 64 |
| other `boss-…` | 2 | 32 × 32 | 96 × 96 |
| `ground-0/1/2/3/4` | 1 | any (tiling) | 2× |
| `deco-…` | 1 | any (about 10 × 8) | 2× |
| `fireball` | 4 (flies right) | 12 × 12 | 24 × 24 |
| `great-fireball` | 4 (flies right) | 24 × 24 | 48 × 48 |
| `cast-flash` | 3 | 12 × 12 | 24 × 24 (bigger for Q) |
| `fire-impact` | 5 | 16 × 16 | 32 × 32 |
| `great-explosion` | 6 | 32 × 32 | 96 × 96 |
| `fizzle` | 4 | 12 × 12 | 24 × 24 |
| `blast-wave` | 4 (loops) | 120 × 120 | grows from 0 to 360 × 360 |
| `burning-ground` | 4 (loops) | 8 tall in 16 × 16 frames, base on row 12 | 32 × 32 |
| `spitter-shot` | 2 | 6 × 6 | 12 × 12 |
| `tide-orb` | 2 | 12 × 12 | 24 × 24 |
| `boss-shot` | 2 | 7 × 7 | 14 × 14 |
| `void-orb` | 2 | 22 × 22 | 44 × 44 |
| `pylon` | 2 | 16 × 16 | 48 × 48 |
| `fire-totem` | 2 | 16 × 19 | 48 × 57 |
| `explosion` | 4 | 16 × 16 | scaled to the blast |
| `chest` | 2 | 16 × 16 | 48 × 48 |
| `logo` | 1 | about 31 × 9 | 248 × 72 (title screen ×1.5) |
| `ember` | 1 | 2 × 2 | 4 × 4 |
| `icon-…` | 1 | 16 × 16 | 48 × 48 |

**Licences:** if you use a bought or downloaded pack instead of AI, check that its licence allows
use in a game you might publish. Keep a note of where each file came from.
