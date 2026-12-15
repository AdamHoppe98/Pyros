import Phaser from 'phaser';
import { ART, animKey, type ArtEntry } from '../config/art';
import { TRANSPARENT, type PixelArt } from './pixel';

/** Queue every pack file listed in the art list (call from a scene's preload). */
export function loadArtFiles(scene: Phaser.Scene): void {
  for (const entry of ART) {
    if (entry.file) scene.load.spritesheet(entry.key, entry.file.url, { frameWidth: entry.file.frameWidth, frameHeight: entry.file.frameHeight });
  }
}

/** Make a texture for every entry that has no loaded file, then create all animations. */
export function createArt(scene: Phaser.Scene): void {
  for (const entry of ART) {
    if (!scene.textures.exists(entry.key)) bakePixelArt(scene, entry.key, entry.pixel.art, entry.pixel.pixelSize);
    createAnims(scene, entry);
  }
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
      frames: scene.anims.generateFrameNumbers(entry.key, { frames: anim.frames }),
      frameRate: anim.frameRate,
      repeat: anim.repeat,
    });
  }
}
