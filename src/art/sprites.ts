import type { BossExtra, BossLook, BossModel } from '../config/maps';
import { circleGrid, layer, mirror, outline, replaceRows, shade, shiftDown, shiftRight, swapChars, type PixelArt } from './pixel';

// Interim pixel art (SPEC.md §11, M6a), drawn as text. Shown at 2× (bosses 2× or 3×).
// Real art from packs replaces these through src/config/art.ts.

// ── The mage: hunched, half-burnt robe, dark hood, glowing eyes, a flaming hand ──

const MAGE_BASE = [
  '................',
  '.......kkkk.....',
  '......kRRRRk....',
  '.....kRRRRRRk...',
  '....kRRRrhhhk...',
  '....kRRrhhehk...',
  '....kRRrhhhhk...',
  '...kRRRRrkkkk.F.',
  '..kRRrRRRRRkdFd.',
  '..kRrrrRRRRkFfF.',
  '..kRrsrrRRRRkFd.',
  '.kRrrsrrrRRk....',
  '.kRsrrsrrRRk....',
  '.kRrrrrrsRRk....',
  '..kbk..kbk......',
  '..kkk..kkk......',
];
const MAGE_STEP_A = replaceRows(MAGE_BASE, { 14: '..kbk...kbk.....', 15: '..kk.....kk.....' });
const MAGE_STEP_B = replaceRows(MAGE_BASE, { 14: '....kbkbk.......', 15: '....kkkkk.......' });
const FLICKER = { f: 'F', F: 'f' };

// Cast: pull the flame back, it swells, throw it.
const MAGE_CAST_PULL = replaceRows(MAGE_BASE, {
  7: '...kRRRRrkkkk...',
  8: '..kRRrRRRRRkFd..',
  9: '..kRrrrRRRRkfF..',
  10: '..kRrsrrRRRRk...',
});
const MAGE_CAST_SWELL = replaceRows(MAGE_BASE, {
  6: '....kRRrhhhhk.d.',
  7: '...kRRRRrkkkkdFd',
  8: '..kRRrRRRRRkFfFd',
  9: '..kRrrrRRRRkFffF',
  10: '..kRrsrrRRRRkFFd',
});
const MAGE_CAST_THROW = replaceRows(MAGE_BASE, {
  7: '...kRRRRrkkkk...',
  8: '..kRRrRRRRRRk.dF',
  9: '..kRrrrRRRRRRkFf',
  10: '..kRrsrrRRRRk.dF',
});
// Dash: lean the upper body forward, then stretch out.
const MAGE_LEAN = shiftRight(MAGE_BASE, 0, 9, 1);
const MAGE_DASH = shiftRight(MAGE_STEP_B, 0, 11, 2);
// Blast Wave: hands down, fire at the feet, then the burst.
const MAGE_HANDS_DOWN = replaceRows(MAGE_BASE, {
  7: '...kRRRRrkkkk...',
  8: '..kRRrRRRRRk....',
  9: '..kRrrrRRRRk....',
  10: '..kRrsrrRRRRk...',
  12: 'dkRsrrsrrRRkd...',
  13: 'FkRrrrrrsRRkF...',
});
const MAGE_FEET_FIRE = replaceRows(MAGE_HANDS_DOWN, {
  14: 'dFkbkdFkbkFd....',
  15: 'FfFkFfFkkFfF....',
});
const MAGE_BURST = replaceRows(MAGE_HANDS_DOWN, {
  11: 'd.kRrrsrrrRRk.d.',
  12: 'FdkRsrrsrrRRkdF.',
  13: 'fFkRrrrrrsRRkFf.',
  14: 'FfFbkdFfFkFfFd..',
  15: 'dFfFfFfFfFfFfd..',
});

/** Frames (SPEC.md §5): 0–1 idle, 2–5 walk, 6–8 cast, 9–10 dash, 11–13 Blast Wave. */
export const MAGE: PixelArt = {
  palette: {
    k: 0x120a06, R: 0x7a5a4c, r: 0x4e3a32, s: 0xf06a2a, h: 0x0e0806, e: 0xffd34d,
    f: 0xfff0a0, F: 0xff8a1a, d: 0xd0381a, b: 0x1e1410,
  },
  frames: [
    MAGE_BASE,
    swapChars(MAGE_BASE, FLICKER),
    MAGE_STEP_A,
    swapChars(MAGE_BASE, FLICKER),
    MAGE_STEP_B,
    MAGE_BASE,
    MAGE_CAST_PULL,
    MAGE_CAST_SWELL,
    MAGE_CAST_THROW,
    MAGE_LEAN,
    MAGE_DASH,
    MAGE_HANDS_DOWN,
    MAGE_FEET_FIRE,
    MAGE_BURST,
  ],
};

// ── Monsters (2-frame walk each) ──

const GHOUL_A = [
  '................',
  '......kkkk......',
  '.....kGGggk.....',
  '.....kGeGek.....',
  '.....kgggmk.....',
  '......kggk......',
  '....kkccccgkkk..',
  '...kgcccccgggGk.',
  '...kgccccckkkk..',
  '...kdcccccck....',
  '....kccccck.....',
  '....kdccdck.....',
  '....kdk.kdk.....',
  '....kdk.kdk.....',
  '...kddk.kddk....',
  '...kkk...kkk....',
];
export const GHOUL: PixelArt = {
  palette: { k: 0x10160c, g: 0x5f7a4a, G: 0x7f9c62, d: 0x3c4f2e, e: 0xd8f070, c: 0x2a1e16, m: 0x5a1a1a },
  frames: [
    GHOUL_A,
    replaceRows(GHOUL_A, {
      12: '....kdk..kdk....',
      13: '...kdk...kdk....',
      14: '...kdk....kddk..',
      15: '...kk.....kkk...',
    }),
  ],
};

const IMP_A = mirror([
  '.h....',
  '.hk.kk',
  '..kRRr',
  'w.kReR',
  'wwkrrr',
  'wwkrdk',
  '.wkrrr',
  '..krrr',
  '..kdrr',
  '..kdkk',
  '..kd..',
  '..kk..',
]);
export const IMP: PixelArt = {
  palette: { k: 0x1a0806, r: 0xc0442a, R: 0xe0663a, d: 0x7a2214, e: 0xffe060, w: 0x5a1a12, h: 0xe8d8b0 },
  frames: [
    IMP_A,
    mirror([
      '.h....',
      '.hk.kk',
      'w.kRRr',
      'wwkReR',
      '.wkrrr',
      '..krdk',
      '..krrr',
      '..krrr',
      '..kdrr',
      '..kdkk',
      '...kd.',
      '...kk.',
    ]),
  ],
};

const BRUTE_A = mirror([
  '............',
  '............',
  '.........kkk',
  '........kBBB',
  '.......kBBbb',
  '.......kBebb',
  '.......kbbbb',
  '.......kbtbk',
  '....kkkkkbbb',
  '...kBBBBbbbb',
  '..kBBbbbbbbb',
  '..kBbbbbbbbb',
  '.kBbbkbbbbbb',
  '.kbbk.kbbbbb',
  '.kbbk.kbbbbb',
  '.kddk.kbbbbb',
  '..kk..klllll',
  '......kldlll',
  '......kbbkkk',
  '......kbbk..',
  '......kbbk..',
  '.....kddbk..',
  '.....kkkkk..',
  '............',
]);
export const BRUTE: PixelArt = {
  palette: { k: 0x120c08, b: 0x6b5a4a, B: 0x8a7660, d: 0x463a30, e: 0xff4020, t: 0xf0e6c8, l: 0x3a2a20 },
  frames: [
    BRUTE_A,
    replaceRows(BRUTE_A, {
      18: '......kbbkkkkkkkkbbk....',
      19: '.......kbbk....kbbk.....',
      20: '.......kbbk....kbbk.....',
      21: '......kddbk....kbddk....',
      22: '......kkkkk....kkkkk....',
    }),
  ],
};

const SPITTER_OPEN = mirror([
  '.......',
  '....kkk',
  '...kGGg',
  '..kGggg',
  '.kGgggg',
  '.kggkkk',
  '.kgkmtm',
  '.kggkkk',
  '..kgggg',
  '...kddd',
  '....kss',
  '.....ks',
  '...kkss',
  '..kkkkk',
]);
export const SPITTER: PixelArt = {
  palette: { k: 0x0a1a14, g: 0x3aa58a, G: 0x6ad0b0, d: 0x1e6a56, m: 0x1a0a0a, t: 0xe0f0d0, s: 0x2a5a30 },
  frames: [SPITTER_OPEN, replaceRows(SPITTER_OPEN, { 5: '.kgggggggggggk', 6: '.kgkkkkkkkkkgk', 7: '.kgggggggggggk' })],
};

const BLOATER_A = mirror([
  '..........',
  '......kkkk',
  '....kkPPPP',
  '...kPPPppp',
  '..kPPppppp',
  '..kPpppvpp',
  '.kPpppvppp',
  '.kPppvppep',
  '.kpppppppp',
  '.kpvpppppp',
  '.kppvppppp',
  '.kdppppvpp',
  '.kdpppppvp',
  '..kdpppppp',
  '..kddppppp',
  '...kddpppp',
  '....kkdddd',
  '......kkkk',
  '....kd..kd',
  '....kk..kk',
]);
export const BLOATER: PixelArt = {
  palette: { k: 0x1a0f1e, p: 0x9a6ab0, P: 0xc095d4, d: 0x6a4080, v: 0xd04a6a, e: 0xffe060 },
  frames: [BLOATER_A, swapChars(BLOATER_A, { v: 'P', P: 'v' })],
};

/** Map 4: a blocky ice golem with glowing blue eyes; it shatters when it dies. */
const SHARDLING_A = mirror([
  '..........',
  '.......kkk',
  '......kCCC',
  '.....kCccc',
  '.....kCcec',
  '.....kcccc',
  '...kkkkccc',
  '..kCCckccc',
  '.kCcccckcc',
  '.kCccckccc',
  '.kcccckccc',
  '..kkkkcccc',
  '.....kcccc',
  '.....kcddd',
  '....kcdkkk',
  '....kcdk..',
  '....kkkk..',
]);

const ICE_MONSTER = { k: 0x0e1a24, c: 0x8fc8e8, C: 0xd8f0ff, d: 0x4a7a9a, e: 0x3ad0ff, w: 0xffffff };

export const SHARDLING: PixelArt = {
  palette: ICE_MONSTER,
  frames: [SHARDLING_A, shiftDown(SHARDLING_A)],
};

/** A splinter of a shattered Shardling: small, quick, glinting. */
const SHARD_A = mirror([
  '...k',
  '..kC',
  '.kCc',
  'kCcw',
  'kccw',
  '.kcc',
  '..kc',
  '...k',
]);

export const SHARD: PixelArt = {
  palette: ICE_MONSTER,
  frames: [SHARD_A, swapChars(SHARD_A, { w: 'C', C: 'w' })],
};

/** Map 5: a round violet bomb on quick little legs, its fuse sparking. Frame 2 is the lit flash. */
const BOMBLING_A = mirror([
  '......f',
  '.....yf',
  '......k',
  '...kkkk',
  '..kVVvv',
  '.kVvvvv',
  '.kvvevv',
  '.kvveev',
  '.kvvvvv',
  '.kdvvvv',
  '..kddvv',
  '...kkkk',
  '...kk..',
  '..kkk..',
]);
export const BOMBLING: PixelArt = {
  palette: { k: 0x120818, v: 0x6a35b0, V: 0xa070e8, d: 0x3e1c70, e: 0xffe060, f: 0xffb040, y: 0xfff0a0, W: 0xffffff, w: 0xf0d8ff },
  frames: [
    BOMBLING_A,
    replaceRows(swapChars(BOMBLING_A, { f: 'y', y: 'f' }), { 12: '....kk..kk....', 13: '....kkk.kkk...' }),
    swapChars(BOMBLING_A, { v: 'w', V: 'W', d: 'V', e: 'k', f: 'y' }),
  ],
};

// ── Bosses: shared models, recoloured per boss, with optional extras on top (SPEC.md §4.6) ──

const BEAST = mirror([
  '................',
  '................',
  '...kk...........',
  '...khk..........',
  '....khk.........',
  '....khhk.....kkk',
  '.....khhk..kkMMM',
  '......khhkkMMMMM',
  '.......khkMMmmmm',
  '........kMMmmmmm',
  '........kMmmeemm',
  '........kmmmmmmm',
  '........kmmxxxxx',
  '.....kkkkmmxwxwx',
  '...kkMMMMmmmmmmm',
  '..kMMMmmmmmmmmmm',
  '.kMMmmmmmmmmmmmm',
  '.kMmmmddmmmmmmmm',
  'kMmmmdkdmmmmmmmm',
  'kmmmdk.kdmmmmmmm',
  'kmmmdk.kdmmmmmmm',
  'kmmmk..kmmmmmmmm',
  'kdddk..kmmmmmmmm',
  'kaaak..kddmmmmmm',
  '.kkk...kdddmmmmm',
  '.......kddddmmmd',
  '.......kdddk.kdd',
  '.......kmmmk.kmm',
  '......kmmmk..kmm',
  '......kmmmk..kmm',
  '.....kdddk...kdd',
  '.....kkkk....kkk',
]);

const CASTER = mirror([
  '................',
  '..........kkkkkk',
  '.........kMMMMMM',
  '........kMMmmmmm',
  '........kMmmmmmm',
  '.......kMmmkkkkk',
  '.......kMmkddddd',
  '.......kmmkdeedd',
  '.......kmmkddddd',
  '......kMmmmkkkkk',
  '.....kMMmmmmmmmm',
  '....kMMmmmmmmmmm',
  '...kMmmmmmmmaamm',
  '..kMmmmmmmmmaamm',
  '..kmmkkmmmmmmmmm',
  '.kmmk.kmmmmmmmmm',
  '.kmk..kmmmmmmmmm',
  'kok...kmmmmmmmmm',
  'kook..kmmmmmmmmm',
  '.kk...kmmmmmmmmm',
  '......kmmmmmmmmm',
  '......kMmmmmmmmm',
  '.....kMmmmmmmmmm',
  '.....kMmmmmmmmmm',
  '....kMmmmmmmmmmm',
  '....kmmmmmmmmmmm',
  '...kMmmmmmmmmmmm',
  '...kmmmmmmmmmmmm',
  '..kmmdmmmdmmmdmm',
  '..kddddddddddddd',
  '..kkkkkkkkkkkkkk',
  '................',
]);

const KING = mirror([
  '................',
  '..........k..k.k',
  '.........khkkhkh',
  '.........khhhhhh',
  '.........kaaaaaa',
  '........kMMMMMMM',
  '........kMmmmmmm',
  '........kmmeemmm',
  '........kmmmmmmm',
  '........kdmxxxxx',
  '.........kdmmmmm',
  '......kkkkkaaaaa',
  '....kkaaaMMMMMMM',
  '...kaaaMMMmmmmmm',
  '..kaaaMMmmmmmmmm',
  '..kaaMmmmmmammmm',
  '..kkkmmmmmmammmm',
  '...kMmkmmmmammmm',
  '...kmmkmmmmmmmmm',
  '...kmmkmmmmmmmmm',
  '...kaakdmmmmmmmm',
  '...kkk.kmmmmmmmm',
  '.......kmmmmmmmm',
  '.......kmmaaaaaa',
  '.......kmmmmmmmm',
  '......kMmmmmmmmm',
  '......kmmmmdmmmm',
  '.....kMmmmmkdmmm',
  '.....kmmmmk.kmmm',
  '....kmmmmk..kmmm',
  '....kddddk..kddd',
  '....kkkkk...kkkk',
]);

const BOSS_MODEL_ART: Record<BossModel, string[]> = { beast: BEAST, caster: CASTER, king: KING };

/**
 * Extras, drawn over the model from its top-left corner (`.` is see-through). Each has two
 * frames for the idle pulse. They use the boss palette plus fire (r, F, f) and egg (g, v, V) colours.
 */
const FLAME_CROWN = mirror([
  '..........F..r.f',
  '.........rFr.FrF',
  '.........kfFkrFf',
  '.........khhhhhh',
]);

const EGG_SACS = mirror([
  '................',
  '................',
  '................',
  '................',
  '................',
  '................',
  '................',
  '................',
  '.kkk............',
  'kgggk.kk........',
  'kgvgkkggk.......',
  'kgggkgggk.......',
  '.kkkkgvgk.......',
  '....kkkk........',
]);

/** Jagged ice spikes in the accent colour, a white glint on the tips (the Frozen King). */
const ICE_CROWN = mirror([
  '..........w...a.',
  '.........kak.kak',
  '.........kaakwak',
  '.........kaaaaaa',
]);

/** Tall floating shards in the accent colour with glowing tips (the Void King). */
const VOID_CROWN = mirror([
  '.......e..e....e',
  '.......a..a.k.ka',
  '........k.kakkaa',
  '.........kaaaaaa',
]);

const BOSS_EXTRA_ART: Record<BossExtra, [string[], string[]]> = {
  flameCrown: [FLAME_CROWN, swapChars(FLAME_CROWN, { F: 'f', f: 'F' })],
  eggSacs: [EGG_SACS, swapChars(EGG_SACS, { v: 'V' })],
  voidCrown: [VOID_CROWN, swapChars(VOID_CROWN, { e: 'o', a: 'e' })],
  iceCrown: [ICE_CROWN, swapChars(ICE_CROWN, { w: 'a', a: 'w' })],
};

/** A boss sprite: its model in its colours, extras on top. Frame 1 makes the eyes and orb pulse. */
export function bossArt(look: BossLook): PixelArt {
  const body = BOSS_MODEL_ART[look.model];
  let frames = [body, swapChars(body, { e: 'o', o: 'e' })];
  for (const extra of look.extras ?? []) {
    const [a, b] = BOSS_EXTRA_ART[extra];
    frames = [layer(frames[0]!, a), layer(frames[1]!, b)];
  }
  const main = look.main;
  return {
    palette: {
      k: 0x0c0806, m: main, M: shade(main, 0.3), d: shade(main, -0.45), o: shade(main, 0.65),
      e: look.glow ?? 0xffe060, a: look.accent ?? 0xd4a63a, h: 0xf0e6c8, x: 0x1a0a0a, w: 0xf0e6c8,
      r: 0xd0381a, F: 0xff8a1a, f: 0xfff0a0,
      g: 0xe8d8a0, v: 0xb07040, V: 0xff9a50,
    },
    frames,
  };
}

// ── Projectiles and effects ──

const FIRE = { d: 0xd0381a, F: 0xff8a1a, f: 0xfff0a0, w: 0xffffe0 };

/**
 * A flame flying to the right: a round head on the right, a flickering tail tapering off to
 * the left. `phase` (0–3) varies the tail so the frames loop.
 */
function comet(size: number, headR: number, phase: number): string[] {
  const mid = (size - 1) / 2;
  const hx = size - headR - 1.5;
  const tailLen = hx;
  const rows: string[] = [];
  for (let y = 0; y < size; y++) {
    let row = '';
    for (let x = 0; x < size; x++) {
      const d = Math.hypot(x - hx, y - mid);
      let ch = '.';
      if (d <= headR) ch = d <= headR * 0.35 ? 'w' : d <= headR * 0.65 ? 'f' : d <= headR * 0.9 ? 'F' : 'd';
      else if (x < hx) {
        const t = (hx - x) / tailLen; // 0 at the head, 1 at the end
        const wave = Math.sin((x + phase * 1.7) * 1.3) * headR * 0.25;
        const half = headR * (1 - t) * 0.95;
        const dy = Math.abs(y - mid - wave * t);
        if (dy <= half) ch = t < 0.35 && dy <= half * 0.5 ? 'f' : dy <= half * 0.6 ? 'F' : 'd';
        // Embers breaking off the end of the tail.
        else if (t > 0.6 && (x * 7 + y * 3 + phase * 5) % 11 === 0 && dy <= half + 2) ch = 'F';
      }
      row += ch;
    }
    rows.push(row);
  }
  return rows;
}

/** A round burst: frames grow from a white flash to a fading ring of fire. */
function burst(size: number, steps: { r: number; hole: number; core: string }[]): string[][] {
  return steps.map(({ r, hole, core }) =>
    circleGrid(size, [
      { radius: r, char: 'd' },
      { radius: r * 0.8, char: 'F' },
      { radius: r * 0.5, char: core },
      ...(hole > 0 ? [{ radius: hole, char: '.' }] : []),
    ]),
  );
}

/** Auto-attack fireball, flying right (turned in code). 4 looping frames. */
export const FIREBALL: PixelArt = {
  palette: FIRE,
  frames: [0, 1, 2, 3].map((p) => comet(12, 3, p)),
};

/** Great Fireball, flying right (turned in code). 4 looping frames. */
export const GREAT_FIREBALL: PixelArt = {
  palette: FIRE,
  frames: [0, 1, 2, 3].map((p) => comet(24, 7, p)),
};

/** The flash at his hand when a fireball leaves it. 3 frames, played once. */
export const CAST_FLASH: PixelArt = {
  palette: FIRE,
  frames: burst(12, [
    { r: 2.5, hole: 0, core: 'w' },
    { r: 5, hole: 0, core: 'f' },
    { r: 5.8, hole: 4, core: 'F' },
  ]),
};

/** A fireball hitting something. 5 frames, played once. */
export const FIRE_IMPACT: PixelArt = {
  palette: FIRE,
  frames: burst(16, [
    { r: 2.5, hole: 0, core: 'w' },
    { r: 4.5, hole: 0, core: 'w' },
    { r: 6.5, hole: 0, core: 'f' },
    { r: 7.5, hole: 4.5, core: 'F' },
    { r: 7.9, hole: 6.5, core: 'd' },
  ]),
};

/** The Great Fireball's explosion when its flight ends. 6 frames, played once. */
export const GREAT_EXPLOSION: PixelArt = {
  palette: { ...FIRE, s: 0x5a504a, S: 0x7a6e66 },
  frames: [
    ...burst(32, [
      { r: 4, hole: 0, core: 'w' },
      { r: 9, hole: 0, core: 'w' },
      { r: 13, hole: 0, core: 'f' },
      { r: 15, hole: 8, core: 'F' },
    ]),
    circleGrid(32, [{ radius: 15.5, char: 'S' }, { radius: 13.5, char: 'd' }, { radius: 12, char: '.' }]),
    circleGrid(32, [{ radius: 15.9, char: 's' }, { radius: 14.5, char: '.' }]),
  ],
};

/**
 * Blast Wave: a ring of fire seen from above, flames licking outward, empty middle. `phase`
 * (0–3) moves the flame tongues so the frames loop. The game grows it from the mage outward.
 */
function fireRing(size: number, phase: number): string[] {
  const c = (size - 1) / 2;
  const R = size / 2 - 1;
  const rows: string[] = [];
  for (let y = 0; y < size; y++) {
    let row = '';
    for (let x = 0; x < size; x++) {
      const d = Math.hypot(x - c, y - c);
      const a = Math.atan2(y - c, x - c);
      // Ragged outer edge: flame tongues around the ring, shifting each frame.
      const tongue = (Math.sin(a * 14 + phase * 1.6) + Math.sin(a * 23 - phase * 2.1)) * 0.5;
      const outer = R - 3 + tongue * 3;
      const inner = R - 11 + Math.sin(a * 9 + phase) * 1.5;
      let ch = '.';
      if (d <= outer && d >= inner) {
        const t = (d - inner) / Math.max(1, outer - inner); // 0 inside edge … 1 outer edge
        ch = t < 0.25 ? 'd' : t < 0.5 ? 'F' : t < 0.8 ? 'f' : 'F';
        if (t > 0.92) ch = 'd';
      } else if (d > outer && d <= outer + 2 && (Math.round(a * 30 + phase * 3) % 7 === 0)) ch = 'F'; // sparks
      row += ch;
    }
    rows.push(row);
  }
  return rows;
}

/** Blast Wave ring, 4 looping frames (grown from the mage outward in code). */
export const FIRE_RING: PixelArt = {
  palette: FIRE,
  frames: [0, 1, 2, 3].map((p) => fireRing(120, p)),
};

/** A fireball running out without hitting anything: a puff of smoke. 4 frames, played once. */
export const FIZZLE: PixelArt = {
  palette: { k: 0x2a2420, s: 0x5a504a, S: 0x8a7e76, F: 0xff8a1a },
  frames: [
    circleGrid(12, [{ radius: 2.5, char: 'S' }, { radius: 1.2, char: 'F' }]),
    circleGrid(12, [{ radius: 4, char: 's' }, { radius: 2.8, char: 'S' }]),
    circleGrid(12, [{ radius: 5.2, char: 's' }, { radius: 3.5, char: 'S' }, { radius: 2, char: '.' }]),
    circleGrid(12, [{ radius: 5.8, char: 'k' }, { radius: 4.8, char: '.' }]),
  ],
};

/** Burning ground: one low flame, base on row 12 of 16. 4 frames that loop. */
export const GROUND_FLAME: PixelArt = {
  palette: { r: 0xa82410, R: 0xd0381a, F: 0xff8a1a, f: 0xfff0a0 },
  frames: [
    [
      '................',
      '................',
      '................',
      '................',
      '................',
      '......r.........',
      '.....rR...r.....',
      '..r..RFR.rR.....',
      '..Rr.RFFRFR.r...',
      '.rRFRFFFFFRrR...',
      '.rRFFFffFFFRr...',
      '...rRFffFRr.....',
      '................',
      '................',
      '................',
      '................',
    ],
    [
      '................',
      '................',
      '................',
      '................',
      '..........r.....',
      '.....r...rR.....',
      '.....R...RR.....',
      '..r.rFR.RFR.....',
      '..RrRFFRFFRr....',
      '.rRFFFFFFFFRr...',
      '..rRFFffFFFRr...',
      '...rRFffFRr.....',
      '................',
      '................',
      '................',
      '................',
    ],
    [
      '................',
      '................',
      '................',
      '................',
      '................',
      '.........r......',
      '....r...rR......',
      '....Rr..RFr.....',
      '..r.RFRRFFR.r...',
      '.rRrFFFFFFRrR...',
      '.rRFFFffFFFRr...',
      '...rRFffFRr.....',
      '................',
      '................',
      '................',
      '................',
    ],
    [
      '................',
      '................',
      '................',
      '................',
      '.......r........',
      '.......R........',
      '......RR........',
      '..r..rRFr...r...',
      '..R.rRFFR..rR...',
      '.rRrRFFFFRrRr...',
      '.rRFFFffFFFRr...',
      '...rRFffFRr.....',
      '................',
      '................',
      '................',
      '................',
    ],
  ],
};

export const BOSS_SHOT: PixelArt = {
  palette: { k: 0x4a0f66, p: 0xd04dff, P: 0xf0b0ff },
  frames: [
    circleGrid(7, [{ radius: 3.5, char: 'k' }, { radius: 2.5, char: 'p' }, { radius: 1, char: 'P' }]),
    circleGrid(7, [{ radius: 3.5, char: 'k' }, { radius: 2.5, char: 'P' }, { radius: 1, char: 'p' }]),
  ],
};

/** Void Orb: a big ball of void, 22 px (44 on screen), 3× a boss shot. 2 pulsing frames. */
export const VOID_ORB: PixelArt = {
  palette: { k: 0x2a0848, d: 0x6a1cb0, p: 0xa040f0, P: 0xe0a0ff, w: 0xffffff },
  frames: [
    circleGrid(22, [{ radius: 11, char: 'P' }, { radius: 10, char: 'd' }, { radius: 8, char: 'p' }, { radius: 5.5, char: 'P' }, { radius: 3, char: 'w' }]),
    circleGrid(22, [{ radius: 11, char: 'p' }, { radius: 10, char: 'd' }, { radius: 7, char: 'p' }, { radius: 4.5, char: 'k' }, { radius: 2.5, char: 'P' }]),
  ],
};

/** Pylon Grid: a dark stone obelisk with a glowing violet core. 2 pulsing frames. */
const PYLON_A = mirror([
  '.......k',
  '......kP',
  '.....kPp',
  '.....kpp',
  '.....kSk',
  '....kSss',
  '....kSsp',
  '....kSpP',
  '....kSpP',
  '....kSsp',
  '....ksss',
  '...kSsss',
  '...kssss',
  '..kSssss',
  '..kddddd',
  '..kkkkkk',
]);
export const PYLON: PixelArt = {
  palette: { k: 0x0a0a12, s: 0x46506a, S: 0x7a88a8, d: 0x2a3044, p: 0xb060ff, P: 0xf0d0ff },
  frames: [PYLON_A, swapChars(PYLON_A, { p: 'P', P: 'p' })],
};

/** Fire Totem: a squat carved idol with burning eyes and mouth, fire in the bowl on its head. 2 flickering frames. */
const TOTEM_BODY = [
  '..kkkkkk',
  '..kBbbbb',
  '...kkkkk',
  '..kBbbbb',
  '..kbkkbb',
  '..kbkfkb',
  '..kBbbbb',
  '..kbbkkk',
  '..kbkfFf',
  '..kbbkkk',
  '...kbbbb',
  '..kBbbbb',
  '..kddddd',
  '..kkkkkk',
];
export const TOTEM: PixelArt = {
  palette: { k: 0x120a06, b: 0x7a4a2c, B: 0xa86c40, d: 0x4a2a18, r: 0xd0381a, F: 0xff8a1a, f: 0xfff0a0 },
  frames: [
    mirror(['.......r', '......rF', '....r.Ff', '....rFFf', '....rFff', ...TOTEM_BODY]),
    mirror(['........', '.....r.r', '.....rrF', '....rFFf', '....rFff', ...TOTEM_BODY]),
  ],
};

/** Orb Tide: a fire orb, 12 px (24 on screen), bigger than a boss shot so the wall reads. */
export const TIDE_ORB: PixelArt = {
  palette: { k: 0x6a1a08, r: 0xd0381a, o: 0xff8a1a, y: 0xffe080 },
  frames: [
    circleGrid(12, [{ radius: 6, char: 'k' }, { radius: 5, char: 'r' }, { radius: 3.5, char: 'o' }, { radius: 1.8, char: 'y' }]),
    circleGrid(12, [{ radius: 6, char: 'k' }, { radius: 5, char: 'o' }, { radius: 3.5, char: 'y' }, { radius: 1.8, char: 'o' }]),
  ],
};

export const SPITTER_SHOT: PixelArt = {
  palette: { k: 0x1a5a40, g: 0x7fe0b0, G: 0xd0ffe8 },
  frames: [
    circleGrid(6, [{ radius: 3, char: 'k' }, { radius: 2, char: 'g' }, { radius: 1, char: 'G' }]),
    circleGrid(6, [{ radius: 3, char: 'k' }, { radius: 2, char: 'G' }, { radius: 1, char: 'g' }]),
  ],
};

/** 4 frames: flash, fireball, ring, fading ring. */
export const EXPLOSION: PixelArt = {
  palette: FIRE,
  frames: [
    circleGrid(16, [{ radius: 3, char: 'w' }]),
    circleGrid(16, [{ radius: 5.5, char: 'F' }, { radius: 3.5, char: 'f' }]),
    circleGrid(16, [{ radius: 7.5, char: 'd' }, { radius: 6, char: 'F' }, { radius: 4, char: '.' }]),
    circleGrid(16, [{ radius: 7.9, char: 'd' }, { radius: 7, char: '.' }]),
  ],
};

const CHEST_A = mirror([
  '........',
  '........',
  '..kkkkkk',
  '.kWWWWWW',
  '.kwwwwww',
  '.kgggggg',
  '.kwwwwgG',
  '.kwwwwgG',
  '.kgggggg',
  '.kwwwwww',
  '.kwwwwww',
  '.kWwwwww',
  '.kgggggg',
  '.kkkkkkk',
  '........',
  '........',
]);
export const CHEST: PixelArt = {
  palette: { k: 0x2a1608, w: 0x8a5a1a, W: 0xb07a2a, g: 0xd4a63a, G: 0xfff0b0 },
  frames: [CHEST_A, swapChars(CHEST_A, { g: 'G', G: 'g' })],
};

// ── Ground: tiles and scattered details per map ──

export interface GroundStyle {
  base: number;
  alt: number;
  speck: number;
  /** The map's own detail colour (embers, moss, obsidian). */
  accent: number;
}

/**
 * A 16×16 ground tile, made from a seed: mostly base colour with patches of the alt
 * colour, specks, and now and then an accent mark.
 */
export function groundTile(seed: number): string[] {
  let s = seed * 9301 + 49297;
  const rand = () => ((s = (s * 9301 + 49297) % 233280) / 233280);
  const rows: string[][] = Array.from({ length: 16 }, () => Array(16).fill('b'));
  for (let i = 0; i < 3; i++) {
    const cx = Math.floor(rand() * 16), cy = Math.floor(rand() * 16), r = 0.8 + rand() * 1.7;
    for (let y = 0; y < 16; y++) for (let x = 0; x < 16; x++) if (Math.hypot(x - cx, y - cy) <= r) rows[y]![x] = 'a';
  }
  for (let i = 0; i < 8; i++) rows[Math.floor(rand() * 16)]![Math.floor(rand() * 16)] = rand() < 0.5 ? 's' : 'a';
  if (rand() < 0.35) {
    let x = Math.floor(rand() * 12), y = Math.floor(rand() * 12);
    for (let i = 0; i < 4; i++) {
      rows[y]![x] = 'c';
      x += rand() < 0.5 ? 1 : 0;
      y += 1;
    }
  }
  return rows.map((r) => r.join(''));
}

export function groundPalette(style: GroundStyle): Record<string, number> {
  return { b: style.base, a: style.alt, s: style.speck, c: style.accent };
}

/** Small decorations scattered over each map (not solid). */
export const DECORATIONS: Record<string, PixelArt> = {
  rock: {
    palette: { k: 0x14100c, r: 0x4a423a, R: 0x6a5e52 },
    frames: [[
      '..........',
      '...kkkk...',
      '..kRRRrk..',
      '.kRRrrrrk.',
      '.kRrrrrrk.',
      'kRrrrrrrrk',
      'krrrrrrrrk',
      '.kkkkkkkk.',
    ]],
  },
  bones: {
    palette: { k: 0x2a2418, w: 0xd8ceb0, W: 0xf0e8d0 },
    frames: [[
      '..........',
      'kk......kk',
      'kWk....kWk',
      '.kwk..kwk.',
      '..kwkkwk..',
      '..kwkkwk..',
      '.kwk..kwk.',
      'kWk....kWk',
      'kk......kk',
    ]],
  },
  ember: {
    palette: { k: 0x1a0a06, d: 0x7a2a10, F: 0xff8a1a },
    frames: [[
      '..k.......',
      '..kd......',
      '...kdk....',
      '....kdFk..',
      '...kdk....',
      '..kd....k.',
      '.kd....kd.',
      '.k....kd..',
    ]],
  },
  reeds: {
    palette: { k: 0x0c140a, g: 0x4a6a2a, G: 0x7a9a3a, b: 0x5a3a1a },
    frames: [[
      '.b....b...',
      '.k..b.k...',
      '.g..k.g.b.',
      '.g..g.g.k.',
      '.gk.g.Gkg.',
      '.Gg.Gkgg..',
      '..gkggg...',
      '..kkkkk...',
    ]],
  },
  puddle: {
    palette: { k: 0x0a100c, p: 0x1a2a2a, P: 0x3a5a5a },
    frames: [[
      '...kkkk...',
      '.kkppppkk.',
      'kppPPppppk',
      'kpppppPPpk',
      '.kkppppkk.',
      '...kkkk...',
    ]],
  },
  mushroom: {
    palette: { k: 0x1a0c0a, r: 0x8a3a2a, R: 0xc06a4a, w: 0xe8dcc0 },
    frames: [[
      '..kkkk....',
      '.kRrRrk...',
      'kRrwrRrk..',
      'kkkkkkkk..',
      '...kwk....',
      '...kwk.kk.',
      '..kkwkkRk.',
      '..kkkkkkk.',
    ]],
  },
  crystal: {
    palette: { k: 0x08060c, o: 0x2a1e3a, O: 0x5a3e7a, p: 0x9a7ad0 },
    frames: [[
      '....k.....',
      '...kpk....',
      '...kOk.k..',
      '..kOok.pk.',
      '..kOok.Ok.',
      '.kOooOkok.',
      '.kOooookk.',
      '.kkkkkkk..',
    ]],
  },
  skull: {
    palette: { k: 0x1a1612, w: 0xc8bea0, W: 0xe8e0c8, h: 0x2a2018 },
    frames: [[
      '..kkkkk...',
      '.kWWwwwk..',
      'kWwwwwwwk.',
      'kwhhwhhwk.',
      'kwhhwhhwk.',
      '.kwwhwwk..',
      '..kwkwk...',
      '...kkk....',
    ]],
  },
  iceShard: {
    palette: { k: 0x2a3e4e, a: 0x8fc8e8, A: 0xc8e8f8, w: 0xffffff },
    frames: [[
      '....k.....',
      '...kwk....',
      '...kak.k..',
      '..kaAk.wk.',
      '..kaAk.ak.',
      '.kaAAakAk.',
      '.kaAAAAkk.',
      '.kkkkkkk..',
    ]],
  },
  iceCrack: {
    palette: { k: 0x5a7a8e, A: 0xd8f0ff, w: 0xffffff },
    frames: [[
      'k.........',
      'kA........',
      '.kAk......',
      '..kwAk....',
      '...kAwAk..',
      '....kkAwk.',
      '.......kAk',
      '........kk',
    ]],
  },
  snowDrift: {
    palette: { k: 0x7a93a4, w: 0xd8e8f0, W: 0xf4fbff },
    frames: [[
      '..........',
      '...kkkk...',
      '..kwwwWk..',
      '.kwwWWWWk.',
      'kwwWWWWWWk',
      'kkkkkkkkkk',
    ]],
  },
  runeCrack: {
    palette: { k: 0x081210, t: 0x1e6a66, T: 0x4ac8c0 },
    frames: [[
      'kk........',
      'ktk....k..',
      '.ktk..ktk.',
      '..kTkktk..',
      '...kTTk...',
      '..ktkkTk..',
      '.ktk..ktk.',
      '..k....kk.',
    ]],
  },
  brokenPillar: {
    palette: { k: 0x0a1412, s: 0x3a4e4c, S: 0x5e7674, d: 0x263634 },
    frames: [[
      '..k..kk...',
      '.kSkkSsk..',
      '.kSSSssk..',
      '.kSsdsdk..',
      '.kSsdsdk..',
      '.kSsdsdkk.',
      'kSSSssssdk',
      'kkkkkkkkkk',
    ]],
  },
  voidPool: {
    palette: { k: 0x050a0c, v: 0x140a24, p: 0x5a2e90, w: 0xc8a0f0 },
    frames: [[
      '...pppp...',
      '.ppkkkkpp.',
      'pkkvwvvkkp',
      'pkvvvvwvkp',
      '.ppkkkkpp.',
      '...pppp...',
    ]],
  },
  lavaCrack: {
    palette: { k: 0x0c0606, d: 0x8a1a0a, F: 0xff6a1a },
    frames: [[
      'k.........',
      'kd........',
      '.kdk......',
      '..kFdk....',
      '...kdFdk..',
      '....kkdFk.',
      '.......kdk',
      '........kk',
    ]],
  },
};

/** Which decorations each map scatters (by map index). */
export const MAP_DECORATIONS: readonly (readonly string[])[] = [
  ['rock', 'bones', 'ember'],
  ['reeds', 'puddle', 'mushroom', 'rock'],
  ['crystal', 'skull', 'lavaCrack'],
  ['iceShard', 'iceCrack', 'snowDrift', 'rock'],
  ['runeCrack', 'brokenPillar', 'voidPool', 'runeCrack'],
];

export const GROUND_ACCENTS: readonly number[] = [0x6a2a14, 0x3a5a2a, 0x4a3a6a, 0xc8e4f0, 0x1e5a56];

// ── The PYROS logo: pixel letters in a fire gradient, outlined ──

const LETTERS: Record<string, string[]> = {
  P: ['####.', '#...#', '#...#', '####.', '#....', '#....', '#....'],
  Y: ['#...#', '#...#', '.#.#.', '..#..', '..#..', '..#..', '..#..'],
  R: ['####.', '#...#', '#...#', '####.', '#.#..', '#..#.', '#...#'],
  O: ['.###.', '#...#', '#...#', '#...#', '#...#', '#...#', '.###.'],
  S: ['.####', '#....', '#....', '.###.', '....#', '....#', '####.'],
};
/** Colour per letter row, top to bottom: hot yellow down to dark red. */
const FIRE_ROWS = ['y', 'y', 'o', 'o', 'r', 'r', 'd'];

function word(text: string): string[] {
  const rows = FIRE_ROWS.map((fire, y) =>
    [...text].map((ch) => LETTERS[ch]![y]!.replaceAll('#', fire)).join('.'),
  );
  return outline(rows, 'k');
}

export const LOGO: PixelArt = {
  palette: { y: 0xffe08a, o: 0xff9a2a, r: 0xe0451a, d: 0xa02a10, k: 0x1a0a06 },
  frames: [word('PYROS')],
};

/** A small square ember for the title screen's rising sparks. */
export const EMBER: PixelArt = {
  palette: { f: 0xffd08a },
  frames: [['ff', 'ff']],
};

// ── Icons: abilities and talents (SPEC.md §11), 16×16 shown at 3× ──
// A dark square with a 12×12 glyph in the middle. Talents that improve an ability show that
// ability's glyph with a 7×7 badge in the bottom-right corner (clock = cooldown, plus = damage).

export const ICON_NAMES = [
  'flame-dash', 'great-fireball', 'pyroblast', 'blast-wave',
  'quick-fuse', 'toughened', 'flame-guard', 'bigger-bang', 'hotter-flames', 'twin-flame',
  'cauterize', 'thick-skin', 'overcharge', 'quick-wave',
  'rapid-fire', 'wide-wave', 'scorched-earth', 'combustion', 'meteor-shower',
  'meteor', 'ricochet', 'twin-orbs', 'fire-ward', 'hot-feet',
  'warm-start', 'shield-potion', 'fire-totem', 'backdraft', 'ignite',
] as const;
export type IconName = (typeof ICON_NAMES)[number];

const ICON_PALETTE = {
  k: 0x0c0806, b: 0x2a1a10, B: 0x3a2416,
  r: 0xd0381a, F: 0xff8a1a, f: 0xfff0a0, w: 0xffffe0,
  g: 0xffc23d, h: 0xd0304a, H: 0xff8090, c: 0x3a90c8, C: 0xa8e4ff, d: 0x5a4a40, e: 0xffc23d,
};

const ICON_FRAME = [
  '.kkkkkkkkkkkkkk.',
  ...Array.from({ length: 14 }, (_, i) => (i < 7 ? 'kBBBBBBBBBBBBBBk' : 'kbbbbbbbbbbbbbbk')),
  '.kkkkkkkkkkkkkk.',
];

const GLYPH = {
  /** Flames standing on a strip of burnt ground: Scorched Earth. */
  scorchedEarth: [
    '............',
    '..F.....F...',
    '.FF....FF...',
    '.FfF..FfF.F.',
    'FfwfF.FwF.FF',
    'FfwfF.FwfFfF',
    '.FFF..FFFfwF',
    '..r....r.FF.',
    'rrrrrrrrrrrr',
    'kBkBkBkBkBkB',
    'BkBBkBBkBBkB',
    '............',
  ],
  /** A burst with rays: Combustion. */
  combustion: [
    '.....FF.....',
    '.F...FF...F.',
    '..F..ff..F..',
    '...FfwwfF...',
    '....fwwf....',
    'FFfwwwwwwfFF',
    'FFfwwwwwwfFF',
    '....fwwf....',
    '...FfwwfF...',
    '..F..ff..F..',
    '.F...FF...F.',
    '.....FF.....',
  ],
  greatFireball: [
    '.......kkkk.',
    '......kFFFFk',
    '.....kFfffFk',
    '....kFfwwfFk',
    '...kFFfwwfFk',
    '..kFrFFffFk.',
    '.kFrFFFFFk..',
    '.krFrFkkk...',
    'krFrk.......',
    'krrk........',
    '.kk.........',
    '............',
  ],
  // A white-hot sun filling the frame: the Great Fireball grown huge.
  pyroblast: circleGrid(12, [{ radius: 5.9, char: 'k' }, { radius: 5.3, char: 'r' }, { radius: 4.4, char: 'F' }, { radius: 3.2, char: 'f' }, { radius: 1.8, char: 'w' }]),
  // A thin ring out to the frame's edge: Blast Wave reaching further.
  wideWave: circleGrid(12, [{ radius: 5.9, char: 'k' }, { radius: 5.4, char: 'F' }, { radius: 4.8, char: 'f' }, { radius: 4.2, char: 'k' }, { radius: 3.7, char: '.' }]),
  // A burning rock falling from the upper left.
  meteor: [
    'F...........',
    'kF..F.......',
    '.kFF.F......',
    '..kFfF......',
    '...kFffF....',
    '....kFfwkk..',
    '.....kfkddk.',
    '.....kkdBddk',
    '......kdddBk',
    '......kdBddk',
    '.......kddk.',
    '........kk..',
  ],
  // Two Great Fireballs side by side.
  twinOrbs: [
    '.......kkkk.',
    '......kFffFk',
    '......kfwwfk',
    '......kFffFk',
    '.....rkkkkk.',
    '....rr......',
    '..kkkk......',
    '.kFffFk.....',
    '.kfwwfk.....',
    '.kFffFk.....',
    'krkkkk......',
    'kk..........',
  ],
  blastWave: circleGrid(12, [{ radius: 5.9, char: 'k' }, { radius: 5.2, char: 'r' }, { radius: 4.5, char: 'F' }, { radius: 3.6, char: 'f' }, { radius: 2.8, char: '.' }]),
  flameDash: [
    '............',
    '.......k....',
    '.......kk...',
    '.r.FF..kFk..',
    '..FFFFFkfFk.',
    'rFFffffffwFk',
    'rFFffffffwFk',
    '..FFFFFkfFk.',
    '.r.FF..kFk..',
    '.......kk...',
    '.......k....',
    '............',
  ],
  flame: [
    '.....F......',
    '....FF......',
    '....FFF.F...',
    '...FFfFFF...',
    '..FFfffFF...',
    '..FfffwfFF..',
    '.FFfwwwfFF..',
    '.FfwwwwwfF..',
    '.FfwwwwwfF..',
    '.FFfwwwfFF..',
    '..FFfffFF...',
    '...rrrrr....',
  ],
  twinFlame: [
    '..F......F..',
    '..FF.....FF.',
    '.FFF....FFF.',
    '.FfF....FfF.',
    'FFfFF..FFfFF',
    'FfwfF..FfwfF',
    'FfwfF..FfwfF',
    'FFfFF..FFfFF',
    '.FFF....FFF.',
    '.rrr....rrr.',
    '............',
    '............',
  ],
  heart: mirror([
    '......',
    '..kkk.',
    '.kHHhk',
    'kHHhhh',
    'kHhhhh',
    'khhhhh',
    '.khhhh',
    '..khhh',
    '...khh',
    '....kh',
    '.....k',
    '......',
  ]),
  /** A round flask of blue shield: Shield Potion. */
  potion: mirror([
    '....kk',
    '....kd',
    '...kkk',
    '....kw',
    '....kw',
    '...kww',
    '..kwCC',
    '.kwCCc',
    '.kCCcc',
    '.kCccc',
    '..kccc',
    '...kkk',
  ]),
  shield: mirror([
    '.kkkkk',
    'kCCccc',
    'kCcccc',
    'kCcccc',
    'kccccc',
    'kccccc',
    '.kcccc',
    '.kcccc',
    '..kccc',
    '...kcc',
    '....kc',
    '.....k',
  ]),
  /** The totem's face with fire on its head: Fire Totem. */
  totem: mirror([
    '.....r',
    '....rF',
    '...rFf',
    '.kkkkk',
    '.kBbdd',
    '.kkddd',
    '.kdkkd',
    '.kdfFk',
    '.kdddd',
    '.kdkkk',
    '.kdkfF',
    '.kkkkk',
  ]),
  mage: mirror([
    '......',
    '....kk',
    '...kdd',
    '..kddd',
    '..kdde',
    '..kddd',
    '..kddd',
    '.kdddd',
    '.kdddd',
    '.kdddd',
    '..kddd',
    '......',
  ]),
};

const BADGE = {
  plus: ['..kkk..', '..kgk..', 'kkkgkkk', 'kgggggk', 'kkkgkkk', '..kgk..', '..kkk..'],
  clock: ['.kkkkk.', 'kwwkwwk', 'kwwkwwk', 'kwwkkwk', 'kwwwwwk', 'kwwwwwk', '.kkkkk.'],
  bolt: ['....kk.', '...kgk.', '..kgk..', '.kgggk.', '..kgk..', '.kgk...', '.kk....'],
  /** A bent arrow: bounces on. */
  bounce: ['.kkkk..', 'kggggk.', 'kgkkgk.', 'kk.kgkk', '..kgggk', '...kgk.', '....k..'],
  flame: ['...F...', '..FF...', '..FfF..', '.FfwfF.', '.FfwfF.', '.FFfFF.', '..rrr..'],
  /** Gold arrows pointing in to a white middle: Backdraft. */
  inward: ['gk...kg', 'kgk.kgk', '.kgkgk.', '..kwk..', '.kgkgk.', 'kgk.kgk', 'gk...kg'],
  /** Three small falling rocks: Meteor Shower. */
  rocks: ['Fk.....', '.dd....', '.dd.Fk.', '.....dd', 'Fk...dd', '.dd....', '.dd....'],
  /** A small shield: Fire Ward, Thick Skin. */
  shield: ['kkkkkkk', 'kgggggk', 'kgwwwgk', 'kgwwwgk', '.kgwgk.', '..kgk..', '...k...'],
};

function icon(glyph: string[], badge?: string[]): PixelArt {
  let frame = layer(ICON_FRAME, glyph, 2, 2);
  if (badge) frame = layer(frame, badge, 9, 9);
  return { palette: ICON_PALETTE, frames: [frame] };
}

export const ICONS: Record<IconName, PixelArt> = {
  'flame-dash': icon(GLYPH.flameDash),
  'hot-feet': icon(GLYPH.flameDash, BADGE.clock),
  'warm-start': icon(GLYPH.shield, BADGE.flame),
  'shield-potion': icon(GLYPH.potion),
  'great-fireball': icon(GLYPH.greatFireball),
  pyroblast: icon(GLYPH.pyroblast),
  'blast-wave': icon(GLYPH.blastWave),
  'quick-fuse': icon(GLYPH.greatFireball, BADGE.clock),
  toughened: icon(GLYPH.heart),
  'flame-guard': icon(GLYPH.shield),
  'bigger-bang': icon(GLYPH.greatFireball, BADGE.plus),
  'hotter-flames': icon(GLYPH.flame, BADGE.plus),
  'twin-flame': icon(GLYPH.twinFlame),
  cauterize: icon(GLYPH.heart, BADGE.flame),
  'thick-skin': icon(GLYPH.mage, BADGE.shield),
  overcharge: icon(GLYPH.greatFireball, BADGE.bolt),
  'quick-wave': icon(GLYPH.blastWave, BADGE.clock),
  'rapid-fire': icon(GLYPH.flame, BADGE.clock),
  'wide-wave': icon(GLYPH.wideWave),
  meteor: icon(GLYPH.meteor),
  ricochet: icon(GLYPH.flame, BADGE.bounce),
  'scorched-earth': icon(GLYPH.scorchedEarth),
  combustion: icon(GLYPH.combustion),
  'meteor-shower': icon(GLYPH.meteor, BADGE.rocks),
  'twin-orbs': icon(GLYPH.twinOrbs),
  'fire-totem': icon(GLYPH.totem),
  backdraft: icon(GLYPH.blastWave, BADGE.inward),
  ignite: icon(GLYPH.greatFireball, BADGE.flame),
  'fire-ward': icon(GLYPH.pyroblast, BADGE.shield),
};
