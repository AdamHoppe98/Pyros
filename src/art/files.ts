// Art files dropped into assets/sprites/ (SPEC.md §11): how they're named, split and scaled.

/** `…/monster-imp.png` → `monster-imp`: the file name is the art key. */
export function fileKeyFromPath(path: string): string {
  const name = path.split('/').pop() ?? path;
  return name.replace(/\.png$/i, '');
}

/** Width of one frame when `frames` frames sit side by side, or null if they don't fit evenly. */
export function fileFrameWidth(imageWidth: number, frames: number): number | null {
  return imageWidth % frames === 0 ? imageWidth / frames : null;
}

/**
 * How much to scale a file's frames. With a target (the interim art's on-screen size) the
 * file is fitted into it, keeping its proportions, so art at 1×, 2× or 4× all lands at the
 * same size. Without one (ground tiles, decorations) each file pixel becomes `pixelSize` pixels.
 */
export function fileScale(frameW: number, frameH: number, target: { w: number; h: number } | null, pixelSize: number): number {
  if (!target) return pixelSize;
  return Math.min(target.w / frameW, target.h / frameH);
}

/** Magenta (#FF00FF) counts as transparent, for image tools that can't make transparent PNGs. */
export function isColorKey(r: number, g: number, b: number): boolean {
  return r >= 235 && b >= 235 && g <= 40;
}

/**
 * How many frames a file holds. For sprites with square frames (characters, monsters,
 * bosses, effects) a row of squares is counted from the image, which is what
 * `npm run sprite` writes; otherwise the file is assumed to match the interim art.
 */
export function fileFrameCount(imageWidth: number, imageHeight: number, interimFrames: number, squareFrames: boolean): number {
  return squareFrames && imageHeight > 0 && imageWidth % imageHeight === 0 ? imageWidth / imageHeight : interimFrames;
}

/** An animation's frames that the texture actually has; frame 0 if none (e.g. art not made yet). */
export function framesAvailable(frames: readonly number[], frameTotal: number): number[] {
  const kept = frames.filter((f) => f < frameTotal);
  return kept.length > 0 ? kept : [0];
}
