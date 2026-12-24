import Phaser from 'phaser';
import { feetOffset, REST_POSE, type Pose } from '../logic/motion';

/** A sprite that is drawn in a pose (src/logic/motion.ts) on top of where it really is. */
export interface Posed extends Phaser.GameObjects.Sprite {
  pose: Pose;
}

/**
 * Draws `sprite` in its `pose` each frame. The pose is put on only while the sprite renders and
 * taken off straight after, so physics never sees it: the hitbox doesn't move, grow or shrink.
 * Squashing keeps the feet on the ground. WebGL only; with the canvas renderer the pose is skipped.
 */
export function drawPosed(sprite: Posed): void {
  sprite.pose = REST_POSE;
  sprite.addRenderStep((renderer, gameObject, drawingContext, parentMatrix, renderStep = 0, displayList, displayListIndex) => {
    const s = gameObject as Posed;
    const { x, y, scaleX, scaleY, rotation } = s;
    const p = s.pose;
    s.x = x + p.dx;
    s.y = y + p.dy + feetOffset(p.scaleY, s.displayHeight);
    s.scaleX = scaleX * p.scaleX;
    s.scaleY = scaleY * p.scaleY;
    s.rotation = rotation + p.angle;
    s.renderWebGLStep(renderer, s, drawingContext, parentMatrix, renderStep + 1, displayList, displayListIndex);
    s.x = x;
    s.y = y;
    s.scaleX = scaleX;
    s.scaleY = scaleY;
    s.rotation = rotation;
  }, 0);
}
