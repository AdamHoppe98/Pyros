import { describe, expect, it } from 'vitest';
import { behaviourAt, createBrain, isEnraged, stepBrain, type BossBehaviour, type AttackRules } from './bossBrain';

const attacks: AttackRules = {
  windupSeconds: 0.8,
  recoverSeconds: 0.6,
  charge: { speed: 600, durationSeconds: 0.5 },
  volley: { count: 5, spreadRadians: 0.8 },
  nova: { count: 12 },
  orb: { castSeconds: 1, aimLockSeconds: 0.25 },
};

const charger: BossBehaviour = { speed: 70, preferredRange: 0, attackEverySeconds: 3, attacks: ['charge'] };
const caster: BossBehaviour = { speed: 80, preferredRange: 350, attackEverySeconds: 2, attacks: ['volley', 'nova'] };

const boss = { x: 0, y: 0 };
const playerRight = { x: 1000, y: 0 };

/** Advance in small steps, like the game loop does. */
function run(behaviour: BossBehaviour, seconds: number, player = playerRight) {
  let brain = createBrain();
  const outputs = [];
  for (let t = 0; t < seconds; t += 0.05) {
    const out = stepBrain(brain, 0.05, boss, player, behaviour, attacks);
    brain = out.brain;
    outputs.push(out);
  }
  return { brain, outputs };
}

describe('boss brain', () => {
  it('walks toward a distant player', () => {
    const out = stepBrain(createBrain(), 0.05, boss, playerRight, charger, attacks);
    expect(out.brain.phase).toBe('move');
    expect(out.velocity.x).toBeCloseTo(70);
    expect(out.velocity.y).toBeCloseTo(0);
  });

  it('backs away when the player is inside its preferred range', () => {
    const out = stepBrain(createBrain(), 0.05, boss, { x: 100, y: 0 }, caster, attacks);
    expect(out.velocity.x).toBeLessThan(0);
  });

  it('stands still at its preferred range', () => {
    const out = stepBrain(createBrain(), 0.05, boss, { x: 350, y: 0 }, caster, attacks);
    expect(out.velocity).toEqual({ x: 0, y: 0 });
  });

  it('winds up (telegraphs) before attacking, standing still and aimed at the player', () => {
    const { brain, outputs } = run(charger, 3.1);
    expect(brain.phase).toBe('windup');
    expect(brain.attack).toBe('charge');
    expect(brain.aimAngle).toBeCloseTo(0);
    expect(outputs.at(-1)!.velocity).toEqual({ x: 0, y: 0 });
  });

  it('keeps its aim locked during the windup, so the player can dodge', () => {
    let brain = run(charger, 3.1).brain;
    const playerBelow = { x: 0, y: 1000 };
    brain = stepBrain(brain, 0.05, boss, playerBelow, charger, attacks).brain;
    expect(brain.aimAngle).toBeCloseTo(0);
  });

  it('charges along the locked aim after the windup, then recovers', () => {
    const { outputs } = run(charger, 3 + 0.8 + 0.6);
    const charging = outputs.filter((o) => o.brain.phase === 'charge');
    expect(charging.length).toBeGreaterThan(0);
    expect(charging[0]!.velocity.x).toBeCloseTo(600);
    expect(outputs.at(-1)!.brain.phase).toBe('recover');
  });

  it('fires a volley spread around the aim', () => {
    const { outputs } = run(caster, 2 + 0.8 + 0.05);
    const shot = outputs.find((o) => o.fire);
    expect(shot!.fire!.attack).toBe('volley');
    expect(shot!.fire!.angles).toHaveLength(5);
    expect(shot!.fire!.angles[0]).toBeCloseTo(-0.4);
    expect(shot!.fire!.angles[4]).toBeCloseTo(0.4);
  });

  it('cycles through its attacks in order', () => {
    const { outputs } = run(caster, 2 * (2 + 0.8 + 0.6) + 0.1);
    const shots = outputs.filter((o) => o.fire).map((o) => o.fire!.attack);
    expect(shots).toEqual(['volley', 'nova']);
  });

  it('fires a nova evenly in all directions', () => {
    const nova = { ...caster, attacks: ['nova' as const] };
    const shot = run(nova, 2 + 0.8 + 0.05).outputs.find((o) => o.fire)!;
    expect(shot.fire!.angles).toHaveLength(12);
    expect(shot.fire!.angles[1]! - shot.fire!.angles[0]!).toBeCloseTo((Math.PI * 2) / 12);
  });
});

describe('eruption attack', () => {
  it('fires with no projectiles: the scene places the circles', () => {
    const zoner: BossBehaviour = { speed: 80, preferredRange: 300, attackEverySeconds: 2, attacks: ['zones'] };
    const shot = run(zoner, 2 + 0.8 + 0.05).outputs.find((o) => o.fire)!;
    expect(shot.fire!.attack).toBe('zones');
    expect(shot.fire!.angles).toEqual([]);
  });
});

describe('orb tide attack', () => {
  it('fires with no aimed projectiles: the scene sends the wall', () => {
    const tider: BossBehaviour = { speed: 80, preferredRange: 300, attackEverySeconds: 2, attacks: ['tide'] };
    const shot = run(tider, 2 + 0.8 + 0.05).outputs.find((o) => o.fire)!;
    expect(shot.fire!.attack).toBe('tide');
    expect(shot.fire!.angles).toEqual([]);
  });
});

describe('void orb attack', () => {
  const orber: BossBehaviour = { speed: 80, preferredRange: 300, attackEverySeconds: 2, attacks: ['orb'] };
  const below = { x: 0, y: 1000 };
  const casting = { phase: 'windup' as const, phaseTime: 0, attackIndex: 0, attack: 'orb' as const, aimAngle: 0 };

  it('has its own cast time, then throws one ball', () => {
    expect(run(orber, 2 + 0.9).outputs.some((o) => o.fire)).toBe(false);
    const shot = run(orber, 2 + 1.1).outputs.find((o) => o.fire)!;
    expect(shot.fire).toEqual({ attack: 'orb', angles: [0] });
  });

  it('follows the player during the cast', () => {
    const out = stepBrain({ ...casting, phaseTime: 0.5 }, 0.05, boss, below, orber, attacks);
    expect(out.brain.aimAngle).toBeCloseTo(Math.PI / 2);
  });

  it('locks its aim just before the throw, so a late sidestep works', () => {
    const out = stepBrain({ ...casting, phaseTime: 0.8 }, 0.05, boss, below, orber, attacks);
    expect(out.brain.aimAngle).toBe(0);
  });
});

describe('pylon grid attack', () => {
  it('fires with no projectiles: the scene raises the pylons', () => {
    const keeper: BossBehaviour = { speed: 80, preferredRange: 300, attackEverySeconds: 2, attacks: ['pylons'] };
    const shot = run(keeper, 2 + 0.8 + 0.05).outputs.find((o) => o.fire)!;
    expect(shot.fire).toEqual({ attack: 'pylons', angles: [] });
  });
});

describe('enrage (SPEC.md §4.6)', () => {
  const calm: BossBehaviour & { enrage?: { belowHpFraction: number; attackEverySeconds: number } } = {
    speed: 90, preferredRange: 180, attackEverySeconds: 1.8, attacks: ['nova'], enrage: { belowHpFraction: 0.5, attackEverySeconds: 1.1 },
  };

  it('attacks more often below the HP share, and only then', () => {
    expect(behaviourAt(calm, 0.6).attackEverySeconds).toBe(1.8);
    expect(behaviourAt(calm, 0.5).attackEverySeconds).toBe(1.8);
    expect(behaviourAt(calm, 0.49).attackEverySeconds).toBe(1.1);
  });

  it('never enrages a boss without it', () => {
    const { enrage: _, ...plain } = calm;
    expect(isEnraged(0.01, undefined)).toBe(false);
    expect(behaviourAt(plain, 0.01).attackEverySeconds).toBe(1.8);
  });
});
