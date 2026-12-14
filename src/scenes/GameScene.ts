import Phaser from 'phaser';
import { TUNING } from '../config/tuning';
import { GameEvent } from '../events';
import { findNearest } from '../logic/targeting';
import { applyDamage, isDead, type Vitals } from '../logic/health';
import { pickSpawnPoint, spawnIntervalAt } from '../logic/spawning';
import { Fireball } from './Fireball';
import { Monster } from './Monster';
import { Tex } from './textures';

type MoveKeys = Record<'up' | 'down' | 'left' | 'right' | 'w' | 'a' | 's' | 'd', Phaser.Input.Keyboard.Key>;

const HP_BAR = { width: 40, height: 5, offsetY: TUNING.player.radius + 8 };

export class GameScene extends Phaser.Scene {
  private player!: Phaser.Physics.Arcade.Image;
  private vitals!: Vitals;
  private monsters!: Phaser.Physics.Arcade.Group;
  private fireballs!: Phaser.Physics.Arcade.Group;
  private keys!: MoveKeys;
  private hpBar!: Phaser.GameObjects.Graphics;
  private hud!: Phaser.GameObjects.Text;

  // Run state. Set in create() because scene.restart() reuses this instance.
  private elapsed = 0;
  private spawnTimer = 0;
  private fireTimer = 0;
  private lastHitAt = 0;
  private kills = 0;
  private dead = false;

  constructor() {
    super('Game');
  }

  create(): void {
    this.elapsed = 0;
    this.spawnTimer = 0;
    this.fireTimer = 0;
    this.lastHitAt = -Infinity;
    this.kills = 0;
    this.dead = false;

    const { width, height } = TUNING.world;
    this.physics.world.setBounds(0, 0, width, height);
    this.add.tileSprite(0, 0, width, height, Tex.Ground).setOrigin(0);
    this.add.graphics().lineStyle(6, 0xff5a00, 0.8).strokeRect(0, 0, width, height);

    this.player = this.physics.add.image(width / 2, height / 2, Tex.Player).setDepth(10);
    this.player.setCircle(TUNING.player.radius).setCollideWorldBounds(true);
    this.vitals = { hp: TUNING.player.maxHp, maxHp: TUNING.player.maxHp, shield: 0 };

    this.monsters = this.physics.add.group({ classType: Monster, maxSize: TUNING.spawning.maxAlive });
    this.fireballs = this.physics.add.group({ classType: Fireball, maxSize: 100 });

    this.physics.add.collider(this.monsters, this.monsters); // keeps monsters from stacking into one blob
    this.physics.add.overlap(this.fireballs, this.monsters, (f, m) => this.onFireballHit(f as Fireball, m as Monster));
    this.physics.add.overlap(this.player, this.monsters, (_p, m) => this.onMonsterContact(m as Monster));

    this.cameras.main.setBounds(0, 0, width, height).startFollow(this.player, true, 0.15, 0.15);

    this.keys = this.input.keyboard!.addKeys({
      up: 'UP', down: 'DOWN', left: 'LEFT', right: 'RIGHT', w: 'W', a: 'A', s: 'S', d: 'D',
    }) as MoveKeys;

    this.hpBar = this.add.graphics().setDepth(11);
    this.hud = this.add
      .text(16, 16, '', { fontFamily: 'monospace', fontSize: '20px', color: '#ffd08a' })
      .setScrollFactor(0)
      .setDepth(100);
  }

  update(time: number, delta: number): void {
    if (this.dead) return;
    const dt = delta / 1000;
    this.elapsed += dt;

    this.movePlayer();
    this.chasePlayer();
    this.spawnMonsters(dt);
    this.autoFire(dt, time);
    this.expireFireballs(time);
    this.drawHpBar();
    this.drawHud();
  }

  private movePlayer(): void {
    const k = this.keys;
    const x = Number(k.right.isDown || k.d.isDown) - Number(k.left.isDown || k.a.isDown);
    const y = Number(k.down.isDown || k.s.isDown) - Number(k.up.isDown || k.w.isDown);
    const dir = new Phaser.Math.Vector2(x, y).normalize().scale(TUNING.player.speed);
    this.player.setVelocity(dir.x, dir.y);
  }

  private chasePlayer(): void {
    for (const m of this.activeMonsters()) {
      this.physics.moveToObject(m, this.player, m.speed);
    }
  }

  private spawnMonsters(dt: number): void {
    this.spawnTimer += dt;
    const interval = spawnIntervalAt(this.elapsed, TUNING.spawning);
    while (this.spawnTimer >= interval) {
      this.spawnTimer -= interval;
      const monster = this.monsters.get() as Monster | null;
      if (!monster) return; // pool is full
      const view = this.cameras.main.worldView;
      const p = pickSpawnPoint(view, this.physics.world.bounds, TUNING.spawning.marginPx, Math.random);
      monster.setTexture(Tex.Ghoul);
      monster.spawn(p.x, p.y, TUNING.monsters.ghoul);
    }
  }

  private autoFire(dt: number, now: number): void {
    const { intervalSeconds, rangePx } = TUNING.fireball;
    // Hold the timer at "ready" while nothing is in range, so the next fireball goes out at once.
    this.fireTimer = Math.min(this.fireTimer + dt, intervalSeconds);
    if (this.fireTimer < intervalSeconds) return;

    const target = findNearest(this.player, this.activeMonsters(), rangePx);
    if (!target) return;
    const fireball = this.fireballs.get() as Fireball | null;
    if (!fireball) return;

    fireball.setTexture(Tex.Fireball);
    fireball.launch(this.player, target, now, TUNING.fireball);
    this.fireTimer = 0;
    this.events.emit(GameEvent.FireballCast);
  }

  private expireFireballs(now: number): void {
    for (const f of this.fireballs.getChildren() as Fireball[]) {
      if (f.active && f.isExpired(now)) f.kill();
    }
  }

  private onFireballHit(fireball: Fireball, monster: Monster): void {
    if (!fireball.active || !monster.active) return;
    fireball.kill();
    monster.hp -= fireball.damage;
    if (monster.hp <= 0) {
      monster.kill();
      this.kills++;
      this.events.emit(GameEvent.MonsterKilled, monster.x, monster.y);
      return;
    }
    monster.setTint(0xffffff).setTintMode(Phaser.TintModes.FILL);
    this.time.delayedCall(60, () => monster.clearTint().setTintMode(Phaser.TintModes.MULTIPLY));
    this.events.emit(GameEvent.MonsterHit);
  }

  private onMonsterContact(monster: Monster): void {
    const now = this.time.now;
    if (this.dead || now - this.lastHitAt < TUNING.player.hitCooldownSeconds * 1000) return;
    this.lastHitAt = now;
    this.vitals = applyDamage(this.vitals, monster.contactDamage);
    this.events.emit(GameEvent.PlayerHit);
    this.cameras.main.shake(80, 0.004);
    this.player.setTint(0xff4040).setTintMode(Phaser.TintModes.FILL);
    this.time.delayedCall(100, () => this.player.clearTint().setTintMode(Phaser.TintModes.MULTIPLY));
    if (isDead(this.vitals)) this.die();
  }

  private die(): void {
    this.dead = true;
    this.physics.pause();
    this.drawHpBar();
    this.events.emit(GameEvent.PlayerDied);

    const { width, height } = this.scale;
    this.add.rectangle(0, 0, width, height, 0x000000, 0.6).setOrigin(0).setScrollFactor(0).setDepth(200);
    this.add
      .text(width / 2, height / 2 - 30, 'YOU DIED', { fontFamily: 'monospace', fontSize: '64px', color: '#ff5a00' })
      .setOrigin(0.5).setScrollFactor(0).setDepth(201);
    this.add
      .text(width / 2, height / 2 + 40, `Survived ${formatTime(this.elapsed)}  ·  ${this.kills} kills\n\nPress R to try again`, {
        fontFamily: 'monospace', fontSize: '22px', color: '#ffd08a', align: 'center',
      })
      .setOrigin(0.5, 0).setScrollFactor(0).setDepth(201);
    this.input.keyboard!.once('keydown-R', () => this.scene.restart());
  }

  private drawHpBar(): void {
    const { width, height, offsetY } = HP_BAR;
    const x = this.player.x - width / 2;
    const y = this.player.y + offsetY;
    const ratio = this.vitals.hp / this.vitals.maxHp;
    this.hpBar.clear();
    this.hpBar.fillStyle(0x000000, 0.7).fillRect(x - 1, y - 1, width + 2, height + 2);
    this.hpBar.fillStyle(ratio > 0.3 ? 0x4ccf4c : 0xe0402a).fillRect(x, y, width * ratio, height);
  }

  private drawHud(): void {
    this.hud.setText(`${formatTime(this.elapsed)}   Kills ${this.kills}   Monsters ${this.monsters.countActive()}`);
  }

  private activeMonsters(): Monster[] {
    return (this.monsters.getChildren() as Monster[]).filter((m) => m.active);
  }
}

function formatTime(seconds: number): string {
  const s = Math.floor(seconds);
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
}
