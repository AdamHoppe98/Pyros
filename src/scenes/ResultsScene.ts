import Phaser from 'phaser';
import type { LevelInfo } from '../logic/progression';
import { TUNING } from '../config/tuning';
import { formatTime } from './format';

export interface RunSummary {
  outcome: 'won' | 'lost';
  lossReason: 'time' | 'killed' | 'quit' | null;
  elapsed: number;
  kills: number;
  bossesKilled: number;
  bossCount: number;
  /** XP from kills and bosses, before difficulty. */
  xpRaw: number;
  /** Difficulty × map. */
  xpMultiplier: number;
  mapName: string;
  /** The map this win opened, if any. */
  newMapName: string | null;
  /** After difficulty, before the loss penalty. */
  xpEarned: number;
  xpKept: number;
  levelBefore: LevelInfo;
  levelAfter: LevelInfo;
}

const TITLES = {
  won: { text: 'VICTORY', color: '#ffc23d' },
  time: { text: "TIME'S UP", color: '#ff3b2a' },
  killed: { text: 'YOU DIED', color: '#ff5a00' },
  quit: { text: 'RUN ABANDONED', color: '#a8896a' },
};

const FONT = 'monospace';
const XP_BAR = { width: 420, height: 14 };

export class ResultsScene extends Phaser.Scene {
  constructor() {
    super('Results');
  }

  create(summary: RunSummary): void {
    const { width, height } = this.scale;
    const cx = width / 2;
    const title = summary.outcome === 'won' ? TITLES.won : TITLES[summary.lossReason ?? 'killed'];

    this.add.text(cx, 100, title.text, { fontFamily: FONT, fontSize: '72px', color: title.color }).setOrigin(0.5);
    this.add.text(cx, 150, summary.mapName, { fontFamily: FONT, fontSize: '20px', color: '#a8896a' }).setOrigin(0.5);
    if (summary.newMapName) {
      this.add
        .text(cx, 600, `NEW MAP UNLOCKED: ${summary.newMapName.toUpperCase()}`, { fontFamily: FONT, fontSize: '26px', color: '#ffc23d' })
        .setOrigin(0.5);
    }

    const keptNote =
      summary.outcome === 'won' ? '' : `   (${Math.round(TUNING.progression.xpKeptOnLoss * 100)}% kept on a loss)`;
    this.add
      .text(
        cx,
        180,
        [
          `Time survived   ${formatTime(summary.elapsed)}`,
          `Kills           ${summary.kills}`,
          `Bosses killed   ${summary.bossesKilled}/${summary.bossCount}`,
          '',
          summary.xpMultiplier === 1
            ? `XP earned       ${summary.xpEarned}`
            : `XP earned       ${summary.xpRaw} × ${summary.xpMultiplier.toFixed(2)} (map × difficulty) = ${summary.xpEarned}`,
          `XP kept         ${summary.xpKept}${keptNote}`,
        ].join('\n'),
        { fontFamily: FONT, fontSize: '24px', color: '#ffd08a', lineSpacing: 10 },
      )
      .setOrigin(0.5, 0);

    this.drawLevel(cx, 470, summary.levelBefore, summary.levelAfter);

    this.add
      .text(cx, height - 60, 'ENTER or R play again · ESC menu', { fontFamily: FONT, fontSize: '22px', color: '#ffd08a' })
      .setOrigin(0.5);

    const again = () => this.scene.start('Game');
    this.input.keyboard!.once('keydown-ENTER', again);
    this.input.keyboard!.once('keydown-R', again);
    this.input.keyboard!.once('keydown-ESC', () => this.scene.start('Menu'));
  }

  private drawLevel(cx: number, y: number, before: LevelInfo, after: LevelInfo): void {
    const gained = after.level - before.level;
    const label = gained > 0 ? `LEVEL UP!  ${before.level} → ${after.level}` : `Level ${after.level}`;
    this.add
      .text(cx, y, label, { fontFamily: FONT, fontSize: gained > 0 ? '34px' : '26px', color: gained > 0 ? '#ffc23d' : '#ffd08a' })
      .setOrigin(0.5);

    const barY = y + 36;
    const x = cx - XP_BAR.width / 2;
    const ratio = after.xpForNext === null ? 1 : after.xpIntoLevel / after.xpForNext;
    const g = this.add.graphics();
    g.fillStyle(0x000000, 0.7).fillRect(x - 2, barY - 2, XP_BAR.width + 4, XP_BAR.height + 4);
    g.fillStyle(0xffc23d).fillRect(x, barY, XP_BAR.width * ratio, XP_BAR.height);

    const progress = after.xpForNext === null ? 'MAX LEVEL' : `${after.xpIntoLevel} / ${after.xpForNext} XP to level ${after.level + 1}`;
    this.add.text(cx, barY + 26, progress, { fontFamily: FONT, fontSize: '16px', color: '#ffd08a' }).setOrigin(0.5, 0);
  }
}
