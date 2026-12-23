import Phaser from 'phaser';
import { TEST_MODE } from '../config/testMode';
import { ChestTex } from './textures';
import { formatTime } from './format';
import { drawBar, drawPanel } from './ui/Panel';
import { COLOR, FILL, fontPx, textStyle } from './ui/theme';

const BOSS_BAR = { width: 520, height: 14, y: 106 };
const ABILITY_BOX = { size: 58, gap: 14, bottom: 30 };
/** The cast bar sits just above the ability boxes, as wide as their row. */
const CAST_BAR = { height: 10, gap: 12 };
const STATS = { x: 10, y: 10, w: 216, h: 144 };
const LOW_CLOCK_SECONDS = 30;
/** Grey box and icon for an ability with no enemy in range. */
const OUT_OF_RANGE_FILL = 0x3a3a40;
const OUT_OF_RANGE_TINT = 0x6a6a6a;
/** How dark the cooldown shade is over the part of the icon still recharging (user: darker, 2026-12-16). */
const COOLDOWN_SHADE_ALPHA = 0.82;
/** Icons are 16×16 art at 3×. */
const ICON_SIZE = 48;

export interface Ability {
  key: string;
  /** Texture key of the ability's icon. */
  icon: string;
  /** Goes from 0 (just used) to 1 (ready). */
  ready: number;
  /** False greys the box out: the ability needs a target and none is in range. */
  inRange?: boolean;
  /** Uses stored right now (Double Dash), shown in the top-left corner. */
  charges?: number;
  /** 0–1: the next charge coming back, a thin bar along the bottom while another is ready. */
  recharge?: number;
}

/** Screen-space UI: countdown, boss bar, dash cooldown, stats and banners. */
export class Hud {
  private clock: Phaser.GameObjects.Text;
  private stats: Phaser.GameObjects.Text;
  private bossName: Phaser.GameObjects.Text;
  private bossesLeft: Phaser.GameObjects.Text;
  private bars: Phaser.GameObjects.Graphics;
  private banner: Phaser.GameObjects.Text;
  private abilityLabels: Phaser.GameObjects.Text[] = [];
  private chargeLabels: Phaser.GameObjects.Text[] = [];
  private abilityIcons: Phaser.GameObjects.Image[] = [];
  /** Cooldown shades, drawn over the icons. */
  private shades!: Phaser.GameObjects.Graphics;
  private arrows: Phaser.GameObjects.Image[] = [];

  constructor(private scene: Phaser.Scene) {
    const { width } = scene.scale;
    const fixed = <T extends Phaser.GameObjects.Components.ScrollFactor & Phaser.GameObjects.Components.Depth>(o: T) =>
      o.setScrollFactor(0).setDepth(100);

    const statsPanel = fixed(scene.add.graphics());
    drawPanel(statsPanel, STATS.x, STATS.y, STATS.w, STATS.h, { alpha: 0.8 });
    this.clock = fixed(scene.add.text(width / 2, 10, '', textStyle(50, COLOR.text)).setOrigin(0.5, 0));
    this.stats = fixed(scene.add.text(STATS.x + 16, STATS.y + 12, '', textStyle(17, COLOR.text, { lineSpacing: 3 })));
    this.bossName = fixed(scene.add.text(width / 2, BOSS_BAR.y - 6, '', textStyle(18, '#ff8a7a')).setOrigin(0.5, 1));
    this.bossesLeft = fixed(scene.add.text(width / 2, BOSS_BAR.y + BOSS_BAR.height + 8, '', textStyle(18, COLOR.gold)).setOrigin(0.5, 0));
    this.bars = fixed(scene.add.graphics());
    this.shades = scene.add.graphics().setScrollFactor(0).setDepth(101);
    this.banner = fixed(scene.add.text(width / 2, 210, '', textStyle(42, COLOR.accent, { align: 'center' })).setOrigin(0.5).setAlpha(0));
    if (TEST_MODE) {
      fixed(scene.add.text(width - 16, 12, 'TEST MODE', textStyle(18, COLOR.danger)).setOrigin(1, 0));
    }
  }

  update(state: {
    clock: number;
    kills: number;
    bossesKilled: number;
    bossCount: number;
    monstersAlive: number;
    boss: { name: string; hp: number; maxHp: number } | null;
    /** Screen positions for arrows pointing at off-screen chests. */
    chestArrows: { x: number; y: number; angle: number }[];
    mapName: string;
    level: number;
    runXp: number;
    abilities: Ability[];
    /** Progress (0–1) of a spell being cast (Pyroblast), or null when not casting. */
    cast: number | null;
  }): void {
    const low = state.clock < LOW_CLOCK_SECONDS;
    this.clock.setText(formatTime(state.clock)).setColor(low ? COLOR.danger : COLOR.text);
    this.clock.setScale(low ? 1 + 0.06 * Math.abs(Math.sin(this.scene.time.now / 150)) : 1);
    this.stats.setText(
      `${state.mapName}\nLevel ${state.level}   +${state.runXp} XP\nKills ${state.kills}\nBosses ${state.bossesKilled}/${state.bossCount}\nMonsters ${state.monstersAlive}`,
    );

    this.bossesLeft.setText(`${state.bossCount - state.bossesKilled}/${state.bossCount} bosses remain`);

    this.bars.clear();
    this.shades.clear();
    this.drawBossBar(state.boss);
    this.drawAbilities(state.abilities, state.cast);
    this.drawChestArrows(state.chestArrows);
  }

  showBanner(text: string, color: string = COLOR.accent): void {
    this.scene.tweens.killTweensOf(this.banner);
    this.banner.setText(text).setColor(color).setAlpha(1).setScale(1.2);
    this.scene.tweens.add({ targets: this.banner, scale: 1, duration: 200, ease: 'Back.Out' });
    this.scene.tweens.add({ targets: this.banner, alpha: 0, delay: 1800, duration: 600 });
  }

  private drawBossBar(boss: { name: string; hp: number; maxHp: number } | null): void {
    this.bossName.setText(boss ? boss.name.toUpperCase() : '');
    if (!boss) return;
    const x = (this.scene.scale.width - BOSS_BAR.width) / 2;
    drawBar(this.bars, x, BOSS_BAR.y, BOSS_BAR.width, BOSS_BAR.height, boss.hp / boss.maxHp, 0xc0261c);
  }

  /** A row of cooldown boxes, centred at the bottom, with the cast bar above it while casting. */
  private drawAbilities(abilities: Ability[], cast: number | null): void {
    const { size, gap, bottom } = ABILITY_BOX;
    const { width, height } = this.scene.scale;
    const rowWidth = abilities.length * size + (abilities.length - 1) * gap;
    const y = height - bottom - size;
    if (cast !== null) {
      drawBar(this.bars, (width - rowWidth) / 2, y - CAST_BAR.gap - CAST_BAR.height, rowWidth, CAST_BAR.height, cast, 0xff8a1a);
    }

    abilities.forEach((ability, i) => {
      const x = (width - rowWidth) / 2 + i * (size + gap);
      // Greyed out: no enemy in range, so pressing it does nothing (SPEC.md §5).
      const outOfRange = ability.inRange === false;
      const ready = ability.ready >= 1 && !outOfRange;
      const fill = outOfRange ? OUT_OF_RANGE_FILL : ready ? 0xc0581a : 0x3a1e10;
      drawPanel(this.bars, x, y, size, size, { fill, edge: ready ? FILL.selectEdge : FILL.panelEdge });
      this.abilityIcon(i)
        .setTexture(ability.icon)
        .setPosition(x + size / 2, y + size / 2)
        .setVisible(true)
        .setTint(outOfRange ? OUT_OF_RANGE_TINT : 0xffffff);
      // Cooldown: a dark shade over the icon that shrinks from the top as the ability recharges.
      const inner = ICON_SIZE;
      const ix = x + (size - inner) / 2;
      const iy = y + (size - inner) / 2;
      if (ability.ready < 1) this.shades.fillStyle(0x000000, COOLDOWN_SHADE_ALPHA).fillRect(ix, iy, inner, inner * (1 - ability.ready));
      if (ability.recharge !== undefined && ability.recharge < 1 && ability.ready >= 1) {
        this.shades.fillStyle(0x000000, 0.7).fillRect(ix, iy + inner - 5, inner, 5);
        this.shades.fillStyle(FILL.gold).fillRect(ix, iy + inner - 4, inner * ability.recharge, 3);
      }
      this.chargeLabel(i)
        .setText(ability.charges === undefined ? '' : String(ability.charges))
        .setPosition(x + 6, y + 1);
      // The key sits in the bottom-right corner.
      this.abilityLabel(i)
        .setText(ability.key)
        .setFontSize(fontPx(ability.key.length > 1 ? 11 : 16))
        .setPosition(x + size - 4, y + size - 2)
        .setColor(ready ? COLOR.text : COLOR.dim);
    });
    for (let i = abilities.length; i < this.abilityIcons.length; i++) this.abilityIcons[i]!.setVisible(false);
  }

  private abilityIcon(i: number): Phaser.GameObjects.Image {
    this.abilityIcons[i] ??= this.scene.add.image(0, 0, '__DEFAULT').setScrollFactor(0).setDepth(100);
    return this.abilityIcons[i];
  }

  private drawChestArrows(arrows: { x: number; y: number; angle: number }[]): void {
    const pulse = 0.75 + 0.25 * Math.sin(this.scene.time.now / 200);
    arrows.forEach((a, i) => {
      this.arrows[i] ??= this.scene.add.image(0, 0, ChestTex.Arrow).setScrollFactor(0).setDepth(100).setScale(1.5);
      this.arrows[i].setVisible(true).setPosition(a.x, a.y).setRotation(a.angle).setAlpha(pulse);
    });
    for (let i = arrows.length; i < this.arrows.length; i++) this.arrows[i]!.setVisible(false);
  }

  private chargeLabel(i: number): Phaser.GameObjects.Text {
    this.chargeLabels[i] ??= this.scene.add.text(0, 0, '', textStyle(18, COLOR.gold)).setScrollFactor(0).setDepth(102);
    return this.chargeLabels[i];
  }

  private abilityLabel(i: number): Phaser.GameObjects.Text {
    this.abilityLabels[i] ??= this.scene.add
      .text(0, 0, '', textStyle(18, COLOR.text))
      .setOrigin(1, 1)
      .setScrollFactor(0)
      .setDepth(102);
    return this.abilityLabels[i];
  }
}
