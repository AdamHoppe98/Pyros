// The game's font, and a dev-only font trial (SPEC.md §8, "Font under review").
// `?font=<key>` in a dev build swaps every text in the game to that font so the user
// can compare them in the real screens. Release builds always use the default.

export interface FontChoice {
  family: string;
  /** Size factor so each font reads about as large as Tiny5 at the same nominal size. */
  scale: number;
  /** Phaser `fontStyle`, e.g. 'bold' for a font loaded only in weight 700. */
  fontStyle?: string;
  /** Loads the font's CSS (bundled by Vite, works offline). */
  load: () => Promise<unknown>;
}

export const DEFAULT_FONT = 'tiny5';

export const FONTS: Record<string, FontChoice> = {
  tiny5: { family: 'Tiny5', scale: 1, load: () => import('@fontsource/tiny5/400.css') },
  // Trial candidates, dev only. The losers are removed once the user picks. Scales were
  // measured against Tiny5: x-height for most, line width for the wide Silkscreen and Press Start.
  jersey10: { family: 'Jersey 10', scale: 1.15, load: () => import('@fontsource/jersey-10/400.css') },
  vt323: { family: 'VT323', scale: 1.2, load: () => import('@fontsource/vt323/400.css') },
  dotgothic16: { family: 'DotGothic16', scale: 0.9, load: () => import('@fontsource/dotgothic16/400.css') },
  silkscreen: { family: 'Silkscreen', scale: 0.7, load: () => import('@fontsource/silkscreen/400.css') },
  pressstart: { family: 'Press Start 2P', scale: 0.45, load: () => import('@fontsource/press-start-2p/400.css') },
  nunito: { family: 'Nunito', scale: 0.95, fontStyle: 'bold', load: () => import('@fontsource/nunito/700.css') },
};

function chosenKey(): string {
  if (!import.meta.env.DEV) return DEFAULT_FONT;
  const key = new URLSearchParams(window.location.search).get('font');
  return key && key in FONTS ? key : DEFAULT_FONT;
}

export const FONT_KEY = chosenKey();
export const FONT_CHOICE = FONTS[FONT_KEY]!;

/** Load the chosen font before the first screen: Phaser draws text onto canvases. */
export async function loadFont(): Promise<void> {
  await FONT_CHOICE.load();
  await document.fonts.load(`${FONT_CHOICE.fontStyle ?? ''} 16px "${FONT_CHOICE.family}"`.trim()).catch(() => {});
}
