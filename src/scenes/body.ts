import Phaser from 'phaser';

/**
 * A circular physics body of `radius`, centred on the sprite's current frame. Art can be
 * bigger or smaller than the hitbox, so the offset is worked out from the frame size.
 */
export function centerCircle(sprite: Phaser.Physics.Arcade.Sprite | Phaser.Physics.Arcade.Image, radius: number): void {
  sprite.setCircle(radius, sprite.width / 2 - radius, sprite.height / 2 - radius);
}

/** Play `<texture>-<name>` if the art list defines that animation. */
export function playArt(sprite: Phaser.GameObjects.Sprite, name: string): void {
  const key = `${sprite.texture.key}-${name}`;
  if (sprite.scene.anims.exists(key)) sprite.play(key, true);
}
