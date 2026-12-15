import Phaser from 'phaser';

/**
 * A circular physics body of `radius`, centred on the sprite's current frame. Art can be
 * bigger or smaller than the hitbox, so the offset is worked out from the frame size.
 */
export function centerCircle(sprite: Phaser.Physics.Arcade.Sprite | Phaser.Physics.Arcade.Image, radius: number): void {
  sprite.setCircle(radius, sprite.width / 2 - radius, sprite.height / 2 - radius);
}

/**
 * Play `<texture>-<name>` if the art list defines that animation. By default an animation
 * that's already playing keeps going; `restart` starts it over (e.g. a second cast).
 * Returns how long one pass takes in ms (0 if there's no such animation).
 */
export function playArt(sprite: Phaser.GameObjects.Sprite, name: string, restart = false): number {
  const key = `${sprite.texture.key}-${name}`;
  const anim = sprite.scene.anims.get(key);
  if (!anim) return 0;
  sprite.play(key, !restart);
  return (anim.frames.length / anim.frameRate) * 1000;
}
