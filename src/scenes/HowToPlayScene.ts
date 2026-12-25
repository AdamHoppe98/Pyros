import Phaser from 'phaser';
import { textureKeys } from '../config/art';
import { howToPlayPages, type HowToDemo } from '../config/howToPlay';
import { TEST_MODE } from '../config/testMode';
import { TUNING } from '../config/tuning';
import { loadSave, loadTestMap } from '../logic/save';
import { playArt } from './body';
import { formatTime } from './format';
import { browserStore } from './storage';
import { addBackdrop } from './ui/Backdrop';
import { MenuList } from './ui/MenuList';
import { drawBar, drawPanel } from './ui/Panel';
import { COLOR, FILL, textStyle } from './ui/theme';

const PANEL = { x: 140, y: 120, w: 1000, h: 420 };
/** The little scene on the left. Its middle is where the demos are built around. */
const STAGE = { x: PANEL.x + 24, y: PANEL.y + 24, w: 380, h: PANEL.h - 48 };
const TEXT = { x: STAGE.x + STAGE.w + 36, y: PANEL.y + 30, w: PANEL.w - STAGE.w - 96 };
const MID = { x: STAGE.x + STAGE.w / 2, y: STAGE.y + STAGE.h / 2 };

/**
 * How to Play (SPEC.md §8): five pages about how the game works, each with a small looping scene
 * made of the game's own sprites. Boss mechanics are left out on purpose (user, 2026-12-23).
 */
export class HowToPlayScene extends Phaser.Scene {
  constructor() {
    super('HowToPlay');
  }

  create(data: { page?: number } = {}): void {
    const cx = this.scale.width / 2;
    const store = browserStore();
    const save = loadSave(store);
    const pages = howToPlayPages(save.keys);
    const index = Phaser.Math.Clamp(data.page ?? 0, 0, pages.length - 1);
    const page = pages[index]!;
    const last = index === pages.length - 1;

    addBackdrop(this, TEST_MODE ? loadTestMap(store) : save.selectedMap, { dim: 0.55 });
    this.add.text(cx, 72, 'HOW TO PLAY', textStyle(44, COLOR.accent)).setOrigin(0.5);
    const g = this.add.graphics();
    drawPanel(g, PANEL.x, PANEL.y, PANEL.w, PANEL.h);
    drawPanel(g, STAGE.x, STAGE.y, STAGE.w, STAGE.h, { fill: 0x241a14 });

    this.add.text(TEXT.x, TEXT.y, page.title, textStyle(34, COLOR.gold));
    let y = TEXT.y + 62;
    for (const line of page.lines) {
      g.fillStyle(FILL.selectEdge).fillRect(TEXT.x, y + 9, 6, 6);
      const text = this.add.text(TEXT.x + 20, y, line, textStyle(20, COLOR.text, { wordWrap: { width: TEXT.w - 20 }, lineSpacing: 2 }));
      y += text.height + 16;
    }

    // One dot per page, this one filled.
    pages.forEach((_, i) => {
      const dx = cx + (i - (pages.length - 1) / 2) * 26;
      g.fillStyle(FILL.outline).fillRect(dx - 8, 560, 16, 16);
      g.fillStyle(i === index ? FILL.selectEdge : FILL.panelEdge).fillRect(dx - 5, 563, 10, 10);
    });

    const show = (to: number) => {
      if (to >= 0 && to < pages.length) this.scene.restart({ page: to });
    };
    const back = () => this.scene.start('Menu');
    new MenuList(
      this,
      [
        { label: () => (last ? 'Got it' : 'Next'), onSelect: () => (last ? back() : show(index + 1)), onAdjust: (delta) => show(index + delta) },
        { label: () => 'Back to menu', onSelect: back },
      ],
      { x: cx, y: 612, spacing: 48, fontSize: 26, width: 340 },
    );
    this.input.keyboard!.on('keydown-ESC', back);

    this.playDemo(page.demo);
  }

  private playDemo(demo: HowToDemo): void {
    const demos: Record<HowToDemo, () => void> = {
      goal: () => this.demoGoal(),
      move: () => this.demoMove(),
      fight: () => this.demoFight(),
      alive: () => this.demoAlive(),
      stronger: () => this.demoStronger(),
    };
    demos[demo]();
  }

  private sprite(key: string, x: number, y: number, anim: string, scale = 1): Phaser.GameObjects.Sprite {
    const s = this.add.sprite(x, y, key).setScale(scale);
    playArt(s, anim);
    return s;
  }

  /** A flame that flies from a to b, then bursts. */
  private shoot(key: string, from: { x: number; y: number }, to: { x: number; y: number }, ms: number, onHit: () => void): void {
    const shot = this.sprite(key, from.x, from.y, 'fx').setRotation(Math.atan2(to.y - from.y, to.x - from.x));
    this.tweens.add({ targets: shot, x: to.x, y: to.y, duration: ms, onComplete: () => { shot.destroy(); onHit(); } });
  }

  private burst(key: string, x: number, y: number, scale = 1): void {
    const fx = this.add.sprite(x, y, key).setScale(scale).setDepth(3);
    fx.once(Phaser.Animations.Events.ANIMATION_COMPLETE, () => fx.destroy());
    if (playArt(fx, 'fx') === 0) fx.destroy();
  }

  private pop(x: number, y: number, message: string, color: string, size = 26): void {
    const text = this.add.text(x, y, message, textStyle(size, color)).setOrigin(0.5).setDepth(5);
    this.tweens.add({ targets: text, y: y - 34, alpha: 0, delay: 500, duration: 700, onComplete: () => text.destroy() });
  }

  /** The clock runs down while a boss loses HP; its death adds time. */
  private demoGoal(): void {
    const { bossCount, bossKillBonusSeconds } = TUNING.run;
    const clock = this.add.text(MID.x, STAGE.y + 60, '', textStyle(50, COLOR.text)).setOrigin(0.5);
    const bar = this.add.graphics();
    let kills = 0;
    let seconds = 70;
    let boss: Phaser.GameObjects.Sprite | null = null;
    const fight = () => {
      if (kills === bossCount) {
        kills = 0;
        seconds = 70;
      }
      const sprite = (boss = this.sprite(textureKeys.boss(0, kills), MID.x, MID.y + 50, 'idle', 1.3));
      this.tweens.addCounter({
        from: 1, to: 0, duration: 2600,
        onUpdate: (t) => {
          bar.clear();
          drawBar(bar, MID.x - 110, STAGE.y + 104, 220, 12, t.getValue() ?? 0, 0xc0261c);
        },
        onComplete: () => {
          kills++;
          this.burst(textureKeys.greatExplosion, sprite.x, sprite.y, 1.2);
          sprite.destroy();
          boss = null;
          if (kills === bossCount) this.pop(MID.x, MID.y + 50, 'VICTORY', COLOR.gold, 44);
          else {
            seconds += bossKillBonusSeconds;
            this.pop(MID.x + 110, STAGE.y + 60, `+${formatTime(bossKillBonusSeconds)}`, COLOR.gold);
          }
          this.time.delayedCall(1500, fight);
        },
      });
    };
    this.time.addEvent({ delay: 250, loop: true, startAt: 250, callback: () => { if (boss) seconds--; clock.setText(formatTime(Math.max(0, seconds))); } });
    fight();
  }

  /** A pack of ghouls closes in behind him, then he dashes away from it. */
  private demoMove(): void {
    const mage = this.sprite(textureKeys.player, STAGE.x + 60, MID.y, 'walk', 1.3).setDepth(2);
    const ghouls = [-46, 0, 46].map((dy) => this.sprite(textureKeys.monster('ghoul'), STAGE.x + 20, MID.y + dy, 'walk', 1.3));
    const loop = () => {
      mage.setPosition(STAGE.x + 100, MID.y);
      playArt(mage, 'walk');
      for (const g of ghouls) g.setX(STAGE.x + 20);
      this.tweens.add({ targets: ghouls, x: MID.x - 90, duration: 1300 });
      this.tweens.add({
        targets: mage, x: MID.x - 40, duration: 1300,
        onComplete: () => {
          playArt(mage, 'dash', true);
          const ghost = this.add.image(mage.x, mage.y, textureKeys.player).setScale(1.3).setTint(0xff3b00).setAlpha(0.6);
          this.tweens.add({ targets: ghost, alpha: 0, scale: 1.8, duration: 350, onComplete: () => ghost.destroy() });
          this.tweens.add({
            targets: mage, x: MID.x + 130, duration: 200,
            onComplete: () => {
              playArt(mage, 'idle');
              this.time.delayedCall(1100, loop);
            },
          });
        },
      });
    };
    loop();
  }

  /** Small fireballs by themselves; now and then a Great Fireball through the whole row. */
  private demoFight(): void {
    const mage = this.sprite(textureKeys.player, STAGE.x + 70, MID.y, 'idle', 1.3).setDepth(2);
    const hand = { x: mage.x + 24, y: mage.y - 6 };
    const spots = [MID.x + 10, MID.x + 70, MID.x + 130];
    let ghouls: Phaser.GameObjects.Sprite[] = [];
    const refill = () => {
      ghouls = spots.map((x) => this.sprite(textureKeys.monster('ghoul'), x, MID.y, 'walk', 1.3).setFlipX(true));
    };
    const kill = (ghoul: Phaser.GameObjects.Sprite) => {
      this.burst(textureKeys.fireImpact, ghoul.x, ghoul.y, 1.4);
      ghoul.destroy();
    };
    const loop = () => {
      refill();
      this.time.delayedCall(700, () => this.shoot(textureKeys.fireball, hand, ghouls[0]!, 300, () => kill(ghouls[0]!)));
      this.time.delayedCall(2100, () => {
        playArt(mage, 'cast', true);
        this.time.delayedCall(150, () => {
          this.shoot(textureKeys.greatFireball, hand, { x: STAGE.x + STAGE.w - 30, y: MID.y }, 650, () => playArt(mage, 'idle'));
          this.time.delayedCall(400, () => kill(ghouls[1]!));
          this.time.delayedCall(540, () => kill(ghouls[2]!));
        });
      });
      this.time.delayedCall(4200, loop);
    };
    loop();
  }

  /** He's low on HP, walks to a chest, and his bars fill. */
  private demoAlive(): void {
    const { heal, shield } = TUNING.chests;
    const mage = this.sprite(textureKeys.player, STAGE.x + 70, MID.y + 20, 'walk', 1.3).setDepth(2);
    const chest = this.sprite(textureKeys.chest, MID.x + 100, MID.y + 24, 'fx');
    const bars = this.add.graphics();
    const label = (y: number, text: string, color: string) => this.add.text(STAGE.x + 40, y, text, textStyle(18, color)).setOrigin(0, 0.5);
    label(STAGE.y + 46, 'HP', COLOR.good);
    label(STAGE.y + 78, 'Shield', COLOR.shield);
    const draw = (hp: number, sh: number) => {
      bars.clear();
      drawBar(bars, STAGE.x + 110, STAGE.y + 40, 220, 12, hp / TUNING.player.maxHp, 0x4fc04a);
      drawBar(bars, STAGE.x + 110, STAGE.y + 72, 220, 12, sh / TUNING.player.shieldBarFull, 0x4aa8e0);
    };
    const loop = () => {
      draw(40, 0);
      chest.setVisible(true);
      mage.setX(STAGE.x + 70);
      playArt(mage, 'walk');
      this.tweens.add({
        targets: mage, x: chest.x - 16, duration: 1700,
        onComplete: () => {
          chest.setVisible(false);
          playArt(mage, 'idle');
          this.pop(chest.x - 20, chest.y - 50, `+${heal} HP  +${shield} shield`, COLOR.gold, 20);
          this.tweens.addCounter({ from: 0, to: 1, duration: 500, onUpdate: (t) => draw(40 + heal * (t.getValue() ?? 1), shield * (t.getValue() ?? 1)) });
          this.time.delayedCall(2200, loop);
        },
      });
    };
    loop();
  }

  /** The XP bar fills, a level comes, and another talent lights up. */
  private demoStronger(): void {
    const icons = (['toughened', 'hotter-flames', 'blast-wave', 'meteor'] as const).map((name, i) =>
      this.add.image(MID.x + (i - 1.5) * 74, MID.y + 70, textureKeys.icon(name)).setAlpha(0.25));
    const label = this.add.text(MID.x, STAGE.y + 90, '', textStyle(34, COLOR.gold)).setOrigin(0.5);
    const bar = this.add.graphics();
    let level = 1;
    const fill = () => {
      if (level > icons.length) {
        level = 1;
        icons.forEach((i) => i.setAlpha(0.25));
      }
      label.setText(`Level ${level}`);
      this.tweens.addCounter({
        from: 0, to: 1, duration: 1300,
        onUpdate: (t) => {
          bar.clear();
          drawBar(bar, MID.x - 130, STAGE.y + 130, 260, 16, t.getValue() ?? 0, FILL.xp);
        },
        onComplete: () => {
          const icon = icons[level - 1]!;
          level++;
          label.setText(`Level ${level}`);
          icon.setAlpha(1);
          this.tweens.add({ targets: [icon, label], scale: { from: 1.35, to: 1 }, duration: 260, ease: 'Back.Out' });
          this.time.delayedCall(900, fill);
        },
      });
    };
    fill();
  }
}
