import Phaser from 'phaser';
import { textureKeys } from '../../config/art';

/**
 * The living background behind every menu (SPEC.md §8): the map's ground drifting slowly,
 * embers rising, and darker edges so panels stand out.
 */
export function addBackdrop(scene: Phaser.Scene, mapIndex: number, opts: { dim?: number } = {}): void {
  const { width, height } = scene.scale;
  const ground = scene.add.tileSprite(0, 0, width, height, textureKeys.ground(mapIndex)).setOrigin(0).setDepth(-10);
  const drift = () => {
    ground.tilePositionX += 0.15;
    ground.tilePositionY -= 0.08;
  };
  scene.events.on(Phaser.Scenes.Events.UPDATE, drift);
  scene.events.once(Phaser.Scenes.Events.SHUTDOWN, () => scene.events.off(Phaser.Scenes.Events.UPDATE, drift));

  scene.add
    .particles(0, height + 10, textureKeys.ember, {
      x: { min: 0, max: width },
      speedY: { min: -70, max: -25 },
      speedX: { min: -12, max: 12 },
      lifespan: { min: 4000, max: 9000 },
      scale: { start: 1, end: 0.3 },
      alpha: { start: 0.9, end: 0 },
      tint: [0xffd08a, 0xff8a1a, 0xff5a1a],
      frequency: 90,
    })
    .setDepth(-8);

  // Darken everything a little, and the edges more. The vignette is one smooth gradient: stacked
  // rectangles showed as bands and dark corner squares on the pale ice ground of map 4.
  scene.add.rectangle(0, 0, width, height, 0x000000, opts.dim ?? 0.35).setOrigin(0).setDepth(-7);
  scene.add.image(0, 0, vignetteTexture(scene, width, height)).setOrigin(0).setDepth(-7);
}

const VIGNETTE_KEY = 'backdrop-vignette';

/** A screen-sized texture, clear in the middle and darker towards the edges (an ellipse). */
function vignetteTexture(scene: Phaser.Scene, width: number, height: number): string {
  if (scene.textures.exists(VIGNETTE_KEY)) return VIGNETTE_KEY;
  const texture = scene.textures.createCanvas(VIGNETTE_KEY, width, height);
  if (!texture) return VIGNETTE_KEY;
  const ctx = texture.context;
  // Draw in a unit space stretched to the screen, so the circle becomes an ellipse; 1 is a side's middle.
  ctx.setTransform(width / 2, 0, 0, height / 2, width / 2, height / 2);
  const gradient = ctx.createRadialGradient(0, 0, 0, 0, 0, Math.SQRT2);
  gradient.addColorStop(0, 'rgba(0, 0, 0, 0)');
  gradient.addColorStop(0.55, 'rgba(0, 0, 0, 0)');
  gradient.addColorStop(1 / Math.SQRT2, 'rgba(0, 0, 0, 0.3)');
  gradient.addColorStop(1, 'rgba(0, 0, 0, 0.55)');
  ctx.fillStyle = gradient;
  ctx.fillRect(-1, -1, 2, 2);
  texture.refresh();
  return VIGNETTE_KEY;
}
