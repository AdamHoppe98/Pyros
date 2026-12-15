import Phaser from 'phaser';
import { MAPS } from '../config/maps';
import { TEST_MODE } from '../config/testMode';
import { resolveDifficulty } from '../logic/difficulty';
import { levelInfo } from '../logic/progression';
import { pointsAvailable } from '../logic/talents';
import { isMapUnlocked } from '../logic/maps';
import { loadSave, loadTestMap, loadTestTalents, resetProgress, writeSave, writeTestMap } from '../logic/save';
import { TUNING } from '../config/tuning';
import { browserStore } from './storage';
import { MenuList } from './ui/MenuList';

const FONT = 'monospace';
const XP_BAR = { width: 360, height: 12 };

/** Start screen: start a run, pick a map, talents, difficulty, reset progress. */
export class MenuScene extends Phaser.Scene {
  constructor() {
    super('Menu');
  }

  create(data: { confirmReset?: boolean } = {}): void {
    const { width, height } = this.scale;
    const cx = width / 2;
    const store = browserStore();
    let save = loadSave(store);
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

    // Map choice: ◀ ▶ through the unlocked maps (every map in test mode).
    let mapIndex = TEST_MODE ? loadTestMap(store) : save.selectedMap;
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
    };
    const mapLabel = () => {
      const map = MAPS[mapIndex]!;
      return `Map: ${map.name}${map.xp !== 1 ? `  (XP ×${map.xp})` : ''}`;
    };

    new MenuList(
      this,
      [
        { label: () => 'Start Run', onSelect: () => this.scene.start('Game') },
        { label: mapLabel, onAdjust: open.length > 1 ? pickMap : undefined },
        { label: () => `Talents  (${freePoints} to spend)`, onSelect: () => this.scene.start('Talents') },
        { label: () => `Difficulty  (XP ×${xpMult.toFixed(2)})`, onSelect: () => this.scene.start('Difficulty') },
        { label: () => 'Reset Progress', onSelect: () => this.scene.restart({ confirmReset: true }) },
      ],
      { x: cx, y: 350, spacing: 52 },
    );

    if (nextLocked >= 0) {
      this.add
        .text(cx, 625, `Win ${MAPS[nextLocked - 1]!.name} to unlock ${MAPS[nextLocked]!.name}`, { fontFamily: FONT, fontSize: '16px', color: '#a8896a' })
        .setOrigin(0.5);
    }

    this.add
      .text(cx, height - 40, 'WASD move · SPACE Flame Dash · Q Great Fireball · E Fireblast · F Blast Wave · ESC pause', { fontFamily: FONT, fontSize: '16px', color: '#a8896a' })
      .setOrigin(0.5);
  }

  private showResetConfirm(cx: number): void {
    this.add
      .text(cx, 360, 'Reset all progress?\nYour level, XP, talents and maps will be lost for good.\n(Difficulty settings are kept.)', {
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
