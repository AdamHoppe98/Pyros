import Phaser from 'phaser';
import { TEST_MODE } from '../config/testMode';
import { formatTime } from './format';

const FONT = 'monospace';
const BOSS_BAR = { width: 520, height: 14, y: 78 };
const DASH_BOX = { size: 56 };
const LOW_CLOCK_SECONDS = 30;

/** Screen-space UI: countdown, boss bar, dash cooldown, stats and banners. */
export class Hud {
  private clock: Phaser.GameObjects.Text;
  private stats: Phaser.GameObjects.Text;
  private bossName: Phaser.GameObjects.Text;
  private bars: Phaser.GameObjects.Graphics;
  private banner: Phaser.GameObjects.Text;

  constructor(private scene: Phaser.Scene) {
    const { width } = scene.scale;
    const fixed = <T extends Phaser.GameObjects.Components.ScrollFactor & Phaser.GameObjects.Components.Depth>(o: T) =>
      o.setScrollFactor(0).setDepth(100);

    this.clock = fixed(scene.add.text(width / 2, 14, '', { fontFamily: FONT, fontSize: '44px', color: '#ffd08a' }).setOrigin(0.5, 0));
    this.stats = fixed(scene.add.text(16, 16, '', { fontFamily: FONT, fontSize: '18px', color: '#ffd08a' }));
    this.bossName = fixed(scene.add.text(width / 2, BOSS_BAR.y - 4, '', { fontFamily: FONT, fontSize: '16px', color: '#ff8a7a' }).setOrigin(0.5, 1));
    this.bars = fixed(scene.add.graphics());
    this.banner = fixed(scene.add.text(width / 2, 200, '', { fontFamily: FONT, fontSize: '36px', color: '#ff5a00', align: 'center' }).setOrigin(0.5).setAlpha(0));
    if (TEST_MODE) {
      fixed(scene.add.text(width - 16, 16, 'TEST MODE', { fontFamily: FONT, fontSize: '18px', color: '#ff3b2a' }).setOrigin(1, 0));
    }
    fixed(scene.add.text(width / 2, scene.scale.height - 8, 'SPACE', { fontFamily: FONT, fontSize: '12px', color: '#ffd08a' }).setOrigin(0.5, 1));
  }

  update(state: {
    clock: number;
    kills: number;
    bossesKilled: number;
    bossCount: number;
    monstersAlive: number;
    boss: { name: string; hp: number; maxHp: number } | null;
    dashReady: number;
  }): void {
    const low = state.clock < LOW_CLOCK_SECONDS;
    this.clock.setText(formatTime(state.clock)).setColor(low ? '#ff3b2a' : '#ffd08a');
    this.clock.setScale(low ? 1 + 0.06 * Math.abs(Math.sin(this.scene.time.now / 150)) : 1);
    this.stats.setText(`Kills ${state.kills}\nBosses ${state.bossesKilled}/${state.bossCount}\nMonsters ${state.monstersAlive}`);

    this.bars.clear();
    this.drawBossBar(state.boss);
    this.drawDashBox(state.dashReady);
  }

  showBanner(text: string, color = '#ff5a00'): void {
    this.scene.tweens.killTweensOf(this.banner);
    this.banner.setText(text).setColor(color).setAlpha(1).setScale(1.2);
    this.scene.tweens.add({ targets: this.banner, scale: 1, duration: 200, ease: 'Back.Out' });
    this.scene.tweens.add({ targets: this.banner, alpha: 0, delay: 1800, duration: 600 });
  }

  private drawBossBar(boss: { name: string; hp: number; maxHp: number } | null): void {
    this.bossName.setText(boss ? boss.name.toUpperCase() : '');
    if (!boss) return;
    const x = (this.scene.scale.width - BOSS_BAR.width) / 2;
    const ratio = Math.max(0, boss.hp / boss.maxHp);
    this.bars.fillStyle(0x000000, 0.7).fillRect(x - 2, BOSS_BAR.y - 2, BOSS_BAR.width + 4, BOSS_BAR.height + 4);
    this.bars.fillStyle(0xc0261c).fillRect(x, BOSS_BAR.y, BOSS_BAR.width * ratio, BOSS_BAR.height);
  }

  /** `ready` goes from 0 (just used) to 1 (ready). */
  private drawDashBox(ready: number): void {
    const { size } = DASH_BOX;
    const x = (this.scene.scale.width - size) / 2;
    const y = this.scene.scale.height - 28 - size;
    this.bars.fillStyle(ready >= 1 ? 0xff7a1a : 0x6b3a1a).fillRect(x, y, size, size);
    if (ready < 1) this.bars.fillStyle(0x000000, 0.6).fillRect(x, y, size, size * (1 - ready));
    this.bars.lineStyle(2, 0xffd08a).strokeRect(x, y, size, size);
  }
}
