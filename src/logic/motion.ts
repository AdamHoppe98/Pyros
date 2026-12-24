// Procedural motion (SPEC.md §11): hops, squash and stretch, waddle and breathing laid over the
// sprite art, so monsters and bosses feel alive without extra frames. Pure math; the scene
// applies the pose only while drawing, so hitboxes never move or change size.

/** How a sprite is drawn this frame, relative to where its body is. */
export interface Pose {
  dx: number;
  dy: number;
  scaleX: number;
  scaleY: number;
  /** Radians, clockwise. */
  angle: number;
}

export interface MotionStyle {
  /** Steps per second at full speed. */
  stridesPerSecond: number;
  /** How high each step lifts the sprite, in px. */
  hopPx: number;
  /** 0–1: how much the body squashes as it lands (and stretches at the top). */
  squash: number;
  /** Side-to-side waddle per step, radians. */
  rockRad: number;
  /** 0–1: squash of the breathing loop while standing still. */
  breathe: number;
  breatheHz: number;
  /** Tumbles while it moves (shards). */
  spinRadPerSecond?: number;
  /**
   * Hovers instead of stepping: it bobs `hopPx` up and down at `breatheHz` all the time, never
   * lands (no squash), and sways by `rockRad` as it moves.
   */
  float?: boolean;
}

export const REST_POSE: Pose = { dx: 0, dy: 0, scaleX: 1, scaleY: 1, angle: 0 };

const clamp01 = (v: number) => Math.min(1, Math.max(0, v));

/** Walks the stride on: faster movement takes more steps. `speedFraction` is speed / top speed. */
export function advanceStride(stride: number, dt: number, speedFraction: number, style: MotionStyle): number {
  return stride + dt * style.stridesPerSecond * clamp01(speedFraction);
}

/**
 * The walk-and-breathe pose. One step is one unit of `stride`: the sprite lifts, stretches at the
 * top, squashes as it lands and rocks to the other side. Standing still, it breathes instead.
 */
export function movePose(stride: number, timeSeconds: number, speedFraction: number, style: MotionStyle): Pose {
  const k = clamp01(speedFraction);
  if (style.float) return floatPose(stride, timeSeconds, k, style);
  const wave = Math.sin(Math.PI * stride);
  const lift = Math.abs(wave);
  const land = (1 - lift) ** 2;
  const amount = style.squash * k;
  let scaleY = 1 - amount * land + amount * 0.4 * lift;
  const breath = style.breathe * (1 - k) * Math.sin(2 * Math.PI * style.breatheHz * timeSeconds);
  scaleY *= 1 + breath;
  const spin = style.spinRadPerSecond ? (style.spinRadPerSecond * k * timeSeconds) % (2 * Math.PI) : 0;
  return {
    dx: 0,
    dy: -lift * style.hopPx * k,
    scaleX: 1 / scaleY,
    scaleY,
    angle: style.rockRad * k * wave + spin,
  };
}

/** Hovering: a steady bob, stretched a little at the top, swaying while it moves. */
function floatPose(stride: number, timeSeconds: number, k: number, style: MotionStyle): Pose {
  const bob = Math.sin(2 * Math.PI * style.breatheHz * timeSeconds);
  const scaleY = 1 + style.breathe * bob;
  return {
    dx: 0,
    dy: -style.hopPx * (0.5 + 0.5 * bob),
    scaleX: 1 / scaleY,
    scaleY,
    angle: style.rockRad * k * Math.sin(Math.PI * stride),
  };
}

/** A quick wide squash just after a hit, fading over `seconds`. */
export function withHit(pose: Pose, sinceHitSeconds: number, hit: { squash: number; seconds: number }): Pose {
  const pop = sinceHitSeconds >= 0 ? clamp01(1 - sinceHitSeconds / hit.seconds) : 0;
  if (pop === 0) return pose;
  return { ...pose, scaleX: pose.scaleX * (1 + hit.squash * pop), scaleY: pose.scaleY * (1 - hit.squash * pop) };
}

/** Shaking in place (a boss winding up, a lit bomb). `amount` is 0–1 of `px`. */
export function withTremble(pose: Pose, amount: number, timeSeconds: number, tremble: { px: number; hz: number }): Pose {
  const a = clamp01(amount) * tremble.px;
  const t = 2 * Math.PI * tremble.hz * timeSeconds;
  return { ...pose, dx: pose.dx + Math.sin(t) * a, dy: pose.dy + Math.sin(t * 1.3 + 1) * a * 0.5 };
}

/** Swelling up evenly (a lit bomb about to go off). */
export function withSwell(pose: Pose, amount: number): Pose {
  return { ...pose, scaleX: pose.scaleX * (1 + amount), scaleY: pose.scaleY * (1 + amount) };
}

/** A boss winding up an attack: it crouches lower as `progress` (0–1) grows. */
export function windupPose(progress: number, crouch: number): Pose {
  const scaleY = 1 - crouch * clamp01(progress);
  return { ...REST_POSE, scaleX: 1 / scaleY, scaleY };
}

/**
 * A boss charging along `angle`: stretched along the way it goes and leaning into it.
 * The art faces its direction already (flipped), so the lean follows the horizontal part.
 */
export function chargePose(angle: number, stretch: number, leanRad: number): Pose {
  const along = Math.abs(Math.cos(angle)) - Math.abs(Math.sin(angle));
  const scaleX = 1 + stretch * along;
  return { ...REST_POSE, scaleX, scaleY: 1 / scaleX, angle: leanRad * Math.cos(angle) };
}

/** Squashing about the centre would lift the feet; this moves the sprite down to keep them on the ground. */
export function feetOffset(scaleY: number, heightPx: number): number {
  return ((1 - scaleY) * heightPx) / 2;
}
