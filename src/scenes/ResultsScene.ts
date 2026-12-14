import Phaser from 'phaser';
import { formatTime } from './format';

export interface RunSummary {
  outcome: 'won' | 'lost';
  lossReason: 'time' | 'killed' | null;
  elapsed: number;
  kills: number;
  bossesKilled: number;
  bossCount: number;
}

const TITLES = {
  won: { text: 'VICTORY', color: '#ffc23d' },
  time: { text: "TIME'S UP", color: '#ff3b2a' },
  killed: { text: 'YOU DIED', color: '#ff5a00' },
};

export class ResultsScene extends Phaser.Scene {
  constructor() {
    super('Results');
  }

  create(summary: RunSummary): void {
    const { width, height } = this.scale;
    const title = summary.outcome === 'won' ? TITLES.won : TITLES[summary.lossReason ?? 'killed'];

    this.add.text(width / 2, height / 2 - 140, title.text, { fontFamily: 'monospace', fontSize: '72px', color: title.color }).setOrigin(0.5);
    this.add
      .text(
        width / 2,
        height / 2 - 40,
        [
          `Time survived   ${formatTime(summary.elapsed)}`,
          `Kills           ${summary.kills}`,
          `Bosses killed   ${summary.bossesKilled}/${summary.bossCount}`,
        ].join('\n'),
        { fontFamily: 'monospace', fontSize: '26px', color: '#ffd08a', lineSpacing: 12 },
      )
      .setOrigin(0.5, 0);
    this.add
      .text(width / 2, height - 120, 'Press ENTER or R to play again', { fontFamily: 'monospace', fontSize: '22px', color: '#ffd08a' })
      .setOrigin(0.5);

    const again = () => this.scene.start('Game');
    this.input.keyboard!.once('keydown-ENTER', again);
    this.input.keyboard!.once('keydown-R', again);
  }
}
