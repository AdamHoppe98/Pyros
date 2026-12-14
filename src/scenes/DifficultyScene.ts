import Phaser from 'phaser';
import { TUNING } from '../config/tuning';
import { resolveDifficulty, stepDifficulty, type DifficultyKey } from '../logic/difficulty';
import { loadSave, writeSave } from '../logic/save';
import { browserStore } from './storage';
import { MenuList } from './ui/MenuList';

const FONT = 'monospace';
const ROWS: { key: DifficultyKey; name: string }[] = [
  { key: 'monsterAmount', name: 'Monster amount' },
  { key: 'spawnFrequency', name: 'Spawn frequency' },
  { key: 'monsterHp', name: 'Monster HP' },
];

/** Difficulty settings (SPEC.md §9). Saved as soon as they change. */
export class DifficultyScene extends Phaser.Scene {
  constructor() {
    super('Difficulty');
  }

  create(): void {
    const { width } = this.scale;
    const cx = width / 2;
    const store = browserStore();
    let save = loadSave(store);

    this.add.text(cx, 110, 'DIFFICULTY', { fontFamily: FONT, fontSize: '56px', color: '#ff7a1a' }).setOrigin(0.5);
    const xpText = this.add.text(cx, 520, '', { fontFamily: FONT, fontSize: '24px', color: '#ffc23d', align: 'center' }).setOrigin(0.5);
    const showXp = () => {
      const m = resolveDifficulty(save.difficulty).xpMultiplier;
      const note = m > 1 ? 'Harder: more XP' : m < 1 ? 'Easier: less XP' : 'Normal';
      xpText.setText(`XP ×${m.toFixed(2)}\n${note}`);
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
      { x: cx, y: 230, spacing: 64, fontSize: 28 },
    );
    showXp();

    this.add
      .text(cx, 640, '←/→ change · ESC back', { fontFamily: FONT, fontSize: '16px', color: '#a8896a' })
      .setOrigin(0.5);
    this.input.keyboard!.on('keydown-ESC', back);
  }
}
