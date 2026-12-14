import { describe, expect, it } from 'vitest';
import { bossKilled, bossSpawned, createRun, playerDied, playerQuit, tick, type RunRules } from './runClock';

const rules: RunRules = {
  startClockSeconds: 180,
  firstBossAtSeconds: 120,
  bossKillBonusSeconds: 180,
  nextBossDelaySeconds: 120,
  bossCount: 3,
};

describe('run clock', () => {
  it('starts at 3:00 with no boss', () => {
    const run = createRun(rules);
    expect(run.clock).toBe(180);
    expect(run.bossAlive).toBe(false);
    expect(run.outcome).toBe('running');
  });

  it('asks for boss 1 two minutes in, with 1:00 left', () => {
    let { run, spawnBoss } = tick(createRun(rules), 119.9);
    expect(spawnBoss).toBe(false);
    ({ run, spawnBoss } = tick(run, 0.1));
    expect(spawnBoss).toBe(true);
    expect(run.clock).toBeCloseTo(60);
  });

  it('asks for a boss only once', () => {
    let { run } = tick(createRun(rules), 120);
    run = bossSpawned(run);
    const second = tick(run, 1);
    expect(second.spawnBoss).toBe(false);
  });

  it('follows the example in SPEC.md §4.1', () => {
    // Boss 1 spawns at 2:00, dies at 2:40 → clock 0:20 + 3:00 = 3:20, boss 2 due at 4:40 with 1:20 left.
    let { run } = tick(createRun(rules), 120);
    run = bossSpawned(run);
    ({ run } = tick(run, 40));
    run = bossKilled(run);
    expect(run.clock).toBeCloseTo(200);
    let spawnBoss: boolean;
    ({ run, spawnBoss } = tick(run, 119.9));
    expect(spawnBoss).toBe(false);
    ({ run, spawnBoss } = tick(run, 0.1));
    expect(spawnBoss).toBe(true);
    expect(run.clock).toBeCloseTo(80);
  });

  it('keeps ticking during a boss fight', () => {
    let { run } = tick(createRun(rules), 120);
    run = bossSpawned(run);
    ({ run } = tick(run, 10));
    expect(run.clock).toBeCloseTo(50);
  });

  it('is lost when the clock reaches 0:00', () => {
    const { run } = tick(createRun(rules), 180);
    expect(run.clock).toBe(0);
    expect(run.outcome).toBe('lost');
    expect(run.lossReason).toBe('time');
  });

  it('is lost when the player dies', () => {
    const run = playerDied(createRun(rules));
    expect(run.outcome).toBe('lost');
    expect(run.lossReason).toBe('killed');
  });

  it('is won when the last boss dies', () => {
    let run = createRun(rules);
    for (let i = 0; i < 3; i++) {
      ({ run } = tick(run, run.nextBossAt! - run.elapsed));
      run = bossKilled(bossSpawned(run));
    }
    expect(run.bossesKilled).toBe(3);
    expect(run.outcome).toBe('won');
    expect(run.nextBossAt).toBeNull();
  });

  it('stops changing once the run is over', () => {
    const lost = playerDied(createRun(rules));
    const { run, spawnBoss } = tick(lost, 500);
    expect(run).toBe(lost);
    expect(spawnBoss).toBe(false);
  });
});

describe('quitting', () => {
  it('ends the run as a loss', () => {
    const run = playerQuit(createRun(rules));
    expect(run.outcome).toBe('lost');
    expect(run.lossReason).toBe('quit');
  });
});
