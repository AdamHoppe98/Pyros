import Phaser from 'phaser';
import { ART, animKey, type ArtEntry } from '../config/art';
import { ART_FILES } from './assetFiles';
import { fileFrameCount, fileFrameWidth, fileScale, framesAvailable, isColorKey } from './files';
import { TRANSPARENT, type PixelArt } from './pixel';

const fileKey = (key: string) => `file:${key}`;

/** Queue every art file found in assets/sprites/ (call from a scene's preload). */
export function loadArtFiles(scene: Phaser.Scene): void {
  const known = new Set(ART.map((e) => e.key));
  for (const [key, url] of Object.entries(ART_FILES)) {
    if (known.has(key)) scene.load.image(fileKey(key), url);
    else console.warn(`assets/sprites: "${key}.png" matches no sprite, so it's ignored. Valid names: ${[...known].join(', ')}`);
  }
}

/** A texture for every art entry: from its file when there is a usable one, else the interim pixel art. Then animations. */
export function createArt(scene: Phaser.Scene): void {
  for (const entry of ART) {
    if (!scene.textures.exists(entry.key) && !buildFromFile(scene, entry)) {
      bakePixelArt(scene, entry.key, entry.pixel.art, entry.pixel.pixelSize);
    }
    createAnims(scene, entry);
  }
}

/**
 * Turn a dropped-in PNG into the entry's texture: split into as many frames as the interim
 * art has (side by side), scale with sharp pixels to the interim art's on-screen size, and
 * make magenta transparent. Returns false (with a console warning) when it doesn't fit.
 */
function buildFromFile(scene: Phaser.Scene, entry: ArtEntry): boolean {
  if (!scene.textures.exists(fileKey(entry.key))) return false;
  const source = scene.textures.get(fileKey(entry.key)).getSourceImage() as HTMLImageElement;
  const art = entry.pixel.art;
  const interimSquare = art.frames[0]!.length === art.frames[0]![0]!.length;
  const frames = fileFrameCount(source.width, source.height, art.frames.length, interimSquare && !entry.freeSize);
  const frameW = fileFrameWidth(source.width, frames);
  if (frameW === null) {
    console.warn(`${entry.key}.png is ${source.width}px wide, which doesn't split into ${frames} equal frames. Using the interim art.`);
    return false;
  }
  const frameH = source.height;
  const ps = entry.pixel.pixelSize;
  const target = entry.freeSize
    ? null
    : entry.fileSize
      ? { w: entry.fileSize, h: entry.fileSize }
      : { w: art.frames[0]![0]!.length * ps, h: art.frames[0]!.length * ps };
  const scale = fileScale(frameW, frameH, target, ps);
  const outW = Math.max(1, Math.round(frameW * scale));
  const outH = Math.max(1, Math.round(frameH * scale));

  const texture = scene.textures.createCanvas(entry.key, outW * frames, outH);
  if (!texture) return false;
  const ctx = texture.context;
  ctx.imageSmoothingEnabled = false;
  for (let f = 0; f < frames; f++) {
    ctx.drawImage(source, f * frameW, 0, frameW, frameH, f * outW, 0, outW, outH);
  }
  const pixels = ctx.getImageData(0, 0, outW * frames, outH);
  const d = pixels.data;
  for (let i = 0; i < d.length; i += 4) if (isColorKey(d[i]!, d[i + 1]!, d[i + 2]!)) d[i + 3] = 0;
  ctx.putImageData(pixels, 0, 0);
  for (let f = 0; f < frames; f++) texture.add(f, 0, f * outW, 0, outW, outH);
  texture.refresh();
  return true;
}

/** Draw pixel art into a canvas texture: frames side by side, one Phaser frame each (named 0, 1, …). */
export function bakePixelArt(scene: Phaser.Scene, key: string, art: PixelArt, pixelSize: number): void {
  const h = art.frames[0]!.length;
  const w = art.frames[0]![0]!.length;
  const texture = scene.textures.createCanvas(key, w * pixelSize * art.frames.length, h * pixelSize);
  if (!texture) return;
  const ctx = texture.context;
  art.frames.forEach((frame, f) => {
    frame.forEach((row, y) => {
      [...row].forEach((ch, x) => {
        if (ch === TRANSPARENT) return;
        ctx.fillStyle = `#${art.palette[ch]!.toString(16).padStart(6, '0')}`;
        ctx.fillRect((f * w + x) * pixelSize, y * pixelSize, pixelSize, pixelSize);
      });
    });
    texture.add(f, 0, f * w * pixelSize, 0, w * pixelSize, h * pixelSize);
  });
  texture.refresh();
}

function createAnims(scene: Phaser.Scene, entry: ArtEntry): void {
  for (const anim of entry.anims ?? []) {
    const key = animKey(entry.key, anim.name);
    if (scene.anims.exists(key)) continue;
    scene.anims.create({
      key,
      // A file may have fewer frames than the interim art (animations not drawn yet).
      frames: scene.anims.generateFrameNumbers(entry.key, { frames: framesAvailable(anim.frames, scene.textures.get(entry.key).frameTotal - 1) }),
      frameRate: anim.frameRate,
      repeat: anim.repeat,
    });
  }
}
