import Phaser from 'phaser';
import { TEST_MODE } from '../config/testMode';
import { TUNING } from '../config/tuning';
import { resolveDifficulty, stepDifficulty, type DifficultyKey } from '../logic/difficulty';
import { loadSave, loadTestMap, writeSave } from '../logic/save';
import { browserStore } from './storage';
import { addBackdrop } from './ui/Backdrop';
import { MenuList } from './ui/MenuList';
import { drawPanel } from './ui/Panel';
import { COLOR, FILL, textStyle } from './ui/theme';

const ROWS: { key: DifficultyKey; name: string }[] = [
  { key: 'monsterAmount', name: 'Monster amount' },
  { key: 'spawnFrequency', name: 'Spawn frequency' },
  { key: 'monsterHp', name: 'Monster HP' },
];
const PANEL = { x: 340, y: 130, w: 600, h: 470 };
const ROW_Y = PANEL.y + 70;
const SPACING = 76;

/** Difficulty settings (SPEC.md §9, §8). Saved as soon as they change. */
export class DifficultyScene extends Phaser.Scene {
  constructor() {
    super('Difficulty');
  }

  create(): void {
    const { width } = this.scale;
    const cx = width / 2;
    const store = browserStore();
    let save = loadSave(store);

    addBackdrop(this, TEST_MODE ? loadTestMap(store) : save.selectedMap, { dim: 0.55 });
    this.add.text(cx, 72, 'DIFFICULTY', textStyle(44, COLOR.accent)).setOrigin(0.5);
    const panel = this.add.graphics();
    drawPanel(panel, PANEL.x, PANEL.y, PANEL.w, PANEL.h);

    // Step pips under each setting, redrawn on change.
    const pips = this.add.graphics().setDepth(2);
    const steps = TUNING.difficulty.steps.length;
    const drawPips = () => {
      pips.clear();
      ROWS.forEach((row, i) => {
        const level = save.difficulty[row.key];
        const size = 14;
        const gap = 8;
        const total = steps * size + (steps - 1) * gap;
        for (let s = 0; s < steps; s++) {
          const x = cx - total / 2 + s * (size + gap);
          const y = ROW_Y + i * SPACING + 26;
          pips.fillStyle(FILL.outline).fillRect(x - 2, y - 2, size + 4, size + 4);
          pips.fillStyle(s <= level ? (s > 2 ? 0xff4a2a : s === 2 ? 0xff8a1a : 0x7fa040) : 0x2a1e18).fillRect(x, y, size, size);
        }
      });
    };

    const xpBig = this.add.text(cx, PANEL.y + PANEL.h - 120, '', textStyle(48, COLOR.gold)).setOrigin(0.5);
    const xpNote = this.add.text(cx, PANEL.y + PANEL.h - 72, '', textStyle(20, COLOR.dim)).setOrigin(0.5);
    const showXp = () => {
      const m = resolveDifficulty(save.difficulty).xpMultiplier;
      xpBig.setText(`XP ×${m.toFixed(2)}`).setColor(m > 1 ? COLOR.gold : m < 1 ? COLOR.dim : COLOR.text);
      xpNote.setText(m > 1 ? 'Harder: more XP' : m < 1 ? 'Easier: less XP' : 'Normal');
      drawPips();
    };

    const back = () => this.scene.start('Menu');
    new MenuList(
      this,
      [
        ...ROWS.map((row) => ({
          label: () => `${row.name}: ${TUNING.difficulty.steps[save.difficulty[row.key]]}`,
          onAdjust: (delta: -1 | 1) => {
            save = { ...save, difficulty: stepDifficulty(save.difficulty, row.key, delta) };
            writeSave(store, save);
            showXp();
          },
        })),
        { label: () => 'Back', onSelect: back },
      ],
      { x: cx, y: ROW_Y, spacing: SPACING, fontSize: 26, width: PANEL.w - 40 },
    );
    showXp();

    this.add.text(cx, PANEL.y + PANEL.h + 30, '←/→ change · ESC back', textStyle(18, COLOR.dim)).setOrigin(0.5);
    this.input.keyboard!.on('keydown-ESC', back);
  }
}
