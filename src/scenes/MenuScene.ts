import Phaser from 'phaser';
import { textureKeys } from '../config/art';
import { MAPS } from '../config/maps';
import { TEST_MODE } from '../config/testMode';
import { TUNING } from '../config/tuning';
import { resolveDifficulty } from '../logic/difficulty';
import { isMapUnlocked } from '../logic/maps';
import { levelInfo } from '../logic/progression';
import { loadSave, loadTestMap, loadTestTalents, resetProgress, writeSave, writeTestMap } from '../logic/save';
import { pointsAvailable } from '../logic/talents';
import { playArt } from './body';
import { browserStore } from './storage';
import { addBackdrop } from './ui/Backdrop';
import { MenuList } from './ui/MenuList';
import { drawBar, drawPanel } from './ui/Panel';
import { COLOR, FILL, textStyle } from './ui/theme';

const PANEL = { x: 560, y: 190, w: 560, h: 430 };
const MAGE = { x: 300, y: 430, scale: 4 };

/** The living title screen (SPEC.md §8): start a run, pick a map, talents, difficulty, reset. */
export class MenuScene extends Phaser.Scene {
  constructor() {
    super('Menu');
  }

  create(data: { confirmReset?: boolean } = {}): void {
    const { width, height } = this.scale;
    const store = browserStore();
    let save = loadSave(store);
    let mapIndex = TEST_MODE ? loadTestMap(store) : save.selectedMap;

    addBackdrop(this, mapIndex);
    this.add.image(width / 2, 92, textureKeys.logo).setScale(1.5);
    if (TEST_MODE) this.add.text(width - 16, 12, 'TEST MODE', textStyle(18, COLOR.danger)).setOrigin(1, 0);
    this.addMage();

    const panel = this.add.graphics();
    drawPanel(panel, PANEL.x, PANEL.y, PANEL.w, PANEL.h);
    const cx = PANEL.x + PANEL.w / 2;

    this.add
      .text(width / 2, height - 22, 'WASD move · SPACE dash · Q Great Fireball · E Fireblast · F Blast Wave · ESC pause', textStyle(16, COLOR.dim))
      .setOrigin(0.5);

    if (data.confirmReset) {
      this.showResetConfirm(cx);
      return;
    }

    const info = levelInfo(save.totalXp);
    const xpMult = resolveDifficulty(save.difficulty).xpMultiplier;
    const freePoints = TEST_MODE
      ? pointsAvailable(TUNING.progression.maxLevel, loadTestTalents(store))
      : pointsAvailable(info.level, save.talents);

    // Map choice: ◀ ▶ through the unlocked maps (every map in test mode).
    const open = MAPS.map((_, i) => i).filter((i) => isMapUnlocked(i, save.unlockedMap, TEST_MODE));
    const nextLocked = MAPS.findIndex((_, i) => !isMapUnlocked(i, save.unlockedMap, TEST_MODE));
    const pickMap = (delta: -1 | 1) => {
      const at = open.indexOf(mapIndex);
      mapIndex = open[(at + delta + open.length) % open.length]!;
      if (TEST_MODE) writeTestMap(store, mapIndex);
      else {
        save = { ...save, selectedMap: mapIndex };
        writeSave(store, save);
      }
      // Restart so the backdrop shows the chosen map; keep the map row selected.
      this.scene.restart({ selectedRow: 1 });
    };
    const mapName = () => {
      const map = MAPS[mapIndex]!;
      return `${map.name}${map.xp !== 1 ? `  ×${map.xp} XP` : ''}`;
    };

    new MenuList(
      this,
      [
        { label: () => 'Start Run', onSelect: () => this.scene.start('Game') },
        { label: mapName, onAdjust: open.length > 1 ? pickMap : undefined },
        { label: () => (freePoints > 0 ? `Talents  (${freePoints} to spend)` : 'Talents'), onSelect: () => this.scene.start('Talents') },
        { label: () => `Difficulty  ×${xpMult.toFixed(2)} XP`, onSelect: () => this.scene.start('Difficulty') },
        { label: () => 'Reset Progress', onSelect: () => this.scene.restart({ confirmReset: true }) },
      ],
      { x: cx, y: PANEL.y + 58, spacing: 56, fontSize: 28, width: PANEL.w - 40, selected: (data as { selectedRow?: number }).selectedRow },
    );

    // Level and XP in the panel's footer.
    const footerY = PANEL.y + PANEL.h - 96;
    panel.fillStyle(FILL.panelEdge, 0.7).fillRect(PANEL.x + 20, footerY - 14, PANEL.w - 40, 2);
    this.add.text(PANEL.x + 34, footerY, `Level ${info.level}`, textStyle(26, COLOR.gold));
    const progress = info.xpForNext === null ? 'MAX LEVEL' : `${info.xpIntoLevel} / ${info.xpForNext} XP`;
    this.add.text(PANEL.x + PANEL.w - 34, footerY + 6, progress, textStyle(18, COLOR.dim)).setOrigin(1, 0);
    drawBar(this.add.graphics(), PANEL.x + 34, footerY + 44, PANEL.w - 68, 14, info.xpForNext === null ? 1 : info.xpIntoLevel / info.xpForNext, FILL.xp);

    if (nextLocked >= 0) {
      this.add
        .text(cx, PANEL.y + PANEL.h + 24, `Win ${MAPS[nextLocked - 1]!.name} to unlock ${MAPS[nextLocked]!.name}`, textStyle(17, COLOR.dim))
        .setOrigin(0.5);
    }
  }

  /** The mage stands on the left in his glow, as in the game. */
  private addMage(): void {
    const glow = this.add.container(MAGE.x, MAGE.y, [
      this.add.circle(0, 0, 150, 0xff7a1a, 0.06),
      this.add.circle(0, 0, 100, 0xff7a1a, 0.08),
      this.add.circle(0, 0, 60, 0xffa040, 0.12),
    ]);
    glow.setBlendMode(Phaser.BlendModes.ADD);
    this.tweens.add({ targets: glow, scale: 1.08, duration: 1400, yoyo: true, repeat: -1, ease: 'Sine.InOut' });
    const mage = this.add.sprite(MAGE.x, MAGE.y, textureKeys.player).setScale(MAGE.scale);
    playArt(mage, 'idle');
  }

  private showResetConfirm(cx: number): void {
    this.add.text(cx, PANEL.y + 70, 'Reset all progress?', textStyle(32, COLOR.danger)).setOrigin(0.5);
    this.add
      .text(cx, PANEL.y + 160, 'Your level, XP, talents and maps\nwill be lost for good.\nDifficulty settings are kept.', textStyle(20, COLOR.text, { align: 'center', lineSpacing: 6 }))
      .setOrigin(0.5);
    new MenuList(
      this,
      [
        { label: () => 'No, keep it', onSelect: () => this.scene.restart({}) },
        {
          label: () => 'Yes, reset',
          onSelect: () => {
            const store = browserStore();
            writeSave(store, resetProgress(loadSave(store)));
            this.scene.restart({});
          },
        },
      ],
      { x: cx, y: PANEL.y + 280, spacing: 60, width: PANEL.w - 80 },
    );
  }
}
