import Phaser from 'phaser';
import { TEST_MODE } from '../config/testMode';
import { resolveDifficulty } from '../logic/difficulty';
import { levelInfo } from '../logic/progression';
import { pointsAvailable } from '../logic/talents';
import { loadSave, loadTestTalents, resetProgress, writeSave } from '../logic/save';
import { TUNING } from '../config/tuning';
import { browserStore } from './storage';
import { MenuList } from './ui/MenuList';

const FONT = 'monospace';
const XP_BAR = { width: 360, height: 12 };

/** Start screen: start a run, change difficulty, reset progress. */
export class MenuScene extends Phaser.Scene {
  constructor() {
    super('Menu');
  }

  create(data: { confirmReset?: boolean } = {}): void {
    const { width, height } = this.scale;
    const cx = width / 2;
    const save = loadSave(browserStore());
    const info = levelInfo(save.totalXp);
    const xpMult = resolveDifficulty(save.difficulty).xpMultiplier;
    const freePoints = TEST_MODE
      ? pointsAvailable(TUNING.progression.maxLevel, loadTestTalents(browserStore()))
      : pointsAvailable(info.level, save.talents);

    this.add.text(cx, 130, 'PYROS', { fontFamily: FONT, fontSize: '96px', color: '#ff7a1a' }).setOrigin(0.5);
    if (TEST_MODE) this.add.text(width - 16, 16, 'TEST MODE', { fontFamily: FONT, fontSize: '18px', color: '#ff3b2a' }).setOrigin(1, 0);

    // Level and progress
    this.add.text(cx, 230, `Level ${info.level}`, { fontFamily: FONT, fontSize: '26px', color: '#ffd08a' }).setOrigin(0.5);
    const g = this.add.graphics();
    const x = cx - XP_BAR.width / 2;
    const ratio = info.xpForNext === null ? 1 : info.xpIntoLevel / info.xpForNext;
    g.fillStyle(0x000000, 0.7).fillRect(x - 2, 260, XP_BAR.width + 4, XP_BAR.height + 4);
    g.fillStyle(0xffc23d).fillRect(x, 262, XP_BAR.width * ratio, XP_BAR.height);
    const progress = info.xpForNext === null ? 'MAX LEVEL' : `${info.xpIntoLevel} / ${info.xpForNext} XP`;
    this.add.text(cx, 284, progress, { fontFamily: FONT, fontSize: '14px', color: '#a8896a' }).setOrigin(0.5, 0);

    if (data.confirmReset) {
      this.showResetConfirm(cx);
      return;
    }

    new MenuList(
      this,
      [
        { label: () => 'Start Run', onSelect: () => this.scene.start('Game') },
        { label: () => `Talents  (${freePoints} to spend)`, onSelect: () => this.scene.start('Talents') },
        { label: () => `Difficulty  (XP ×${xpMult.toFixed(2)})`, onSelect: () => this.scene.start('Difficulty') },
        { label: () => 'Reset Progress', onSelect: () => this.scene.restart({ confirmReset: true }) },
      ],
      { x: cx, y: 370 },
    );

    this.add
      .text(cx, height - 40, 'WASD move · SPACE Flame Dash · Q Great Fireball · E Fireblast · F Blast Wave · ESC pause', { fontFamily: FONT, fontSize: '16px', color: '#a8896a' })
      .setOrigin(0.5);
  }

  private showResetConfirm(cx: number): void {
    this.add
      .text(cx, 360, 'Reset all progress?\nYour level and XP will be lost for good.\n(Difficulty settings are kept.)', {
        fontFamily: FONT, fontSize: '24px', color: '#ff3b2a', align: 'center',
      })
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
      { x: cx, y: 460 },
    );
  }
}
