import type Phaser from 'phaser';

// One look for every screen (SPEC.md §8): Nunito bold, warm dark panels, fire accents.

export const FONT = '"Nunito", sans-serif';
const FONT_WEIGHT = 'bold';
/** Sizes in the scenes were tuned for the old pixel font; this keeps Nunito at the same visual size. */
const FONT_SCALE = 0.95;

/** A nominal text size in pixels, scaled for the font. */
export function fontPx(size: number): number {
  return Math.round(size * FONT_SCALE);
}

export const COLOR = {
  text: '#ffe2b0',
  dim: '#a8896a',
  accent: '#ff8a1a',
  gold: '#ffc23d',
  danger: '#ff4a2a',
  good: '#7fe07a',
  shield: '#7fd8ff',
} as const;

export const FILL = {
  panel: 0x16100c,
  panelEdge: 0x6a4a30,
  panelShine: 0xa07040,
  outline: 0x080504,
  select: 0x7a3310,
  selectEdge: 0xff8a1a,
  locked: 0x0e0a08,
  lockedEdge: 0x2e241c,
  gold: 0xd4a63a,
  barBack: 0x0a0605,
  xp: 0xffc23d,
} as const;

/** Text style with a dark outline, so it reads over the moving background. */
export function textStyle(size: number, color: string = COLOR.text, extra: Phaser.Types.GameObjects.Text.TextStyle = {}): Phaser.Types.GameObjects.Text.TextStyle {
  return { fontFamily: FONT, fontSize: `${fontPx(size)}px`, fontStyle: FONT_WEIGHT, color, stroke: '#0a0605', strokeThickness: Math.max(2, Math.round(size / 7)), ...extra };
}
