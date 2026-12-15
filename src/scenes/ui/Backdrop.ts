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

  // Darken everything a little, and the edges more (a cheap vignette).
  const shade = scene.add.graphics().setDepth(-7);
  shade.fillStyle(0x000000, opts.dim ?? 0.35).fillRect(0, 0, width, height);
  for (let i = 0; i < 6; i++) {
    const inset = i * 14;
    shade.fillStyle(0x000000, 0.07);
    shade.fillRect(0, 0, width, 90 - inset);
    shade.fillRect(0, height - 90 + inset, width, 90 - inset);
    shade.fillRect(0, 0, 120 - inset, height);
    shade.fillRect(width - 120 + inset, 0, 120 - inset, height);
  }
}
