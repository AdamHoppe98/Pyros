import Phaser from 'phaser';
import { MAPS } from '../config/maps';
import { TEST_MODE } from '../config/testMode';
import { TUNING } from '../config/tuning';
import { loadSave, loadTestTalents, TEST_BUILD_LEVEL, writeSave, writeTestMap } from '../logic/save';
import { levelInfo, levelSegments, talentPointsGained, type LevelSegment } from '../logic/progression';
import { milestonesGained } from '../logic/milestones';
import { pointsAvailable } from '../logic/talents';
import { formatTime } from './format';
import { browserStore } from './storage';
import { addBackdrop } from './ui/Backdrop';
import { MenuList } from './ui/MenuList';
import { drawBar, drawPanel } from './ui/Panel';
import { COLOR, FILL, textStyle } from './ui/theme';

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
  mapIndex: number;
  mapName: string;
  /** The map this win opened, if any. */
  newMapName: string | null;
  /** Where "Next map" leads, or null when there's no such button (a loss, or the last map). */
  nextMapIndex: number | null;
  /** After difficulty, before the loss penalty. */
  xpEarned: number;
  xpKept: number;
  /** Lifetime XP before and after this run (for the animated bar). */
  totalXpBefore: number;
  totalXpAfter: number;
}

const TITLES = {
  won: { text: 'VICTORY', color: COLOR.gold },
  time: { text: "TIME'S UP", color: COLOR.danger },
  killed: { text: 'YOU DIED', color: COLOR.accent },
  quit: { text: 'RUN ABANDONED', color: COLOR.dim },
};

const XP_PANEL = { x: 260, y: 290, w: 760, h: 220 };
const BAR = { x: XP_PANEL.x + 40, y: XP_PANEL.y + 146, w: XP_PANEL.w - 80, h: 18 };

/**
 * End of a run (SPEC.md §4.5, §8): title, three stat chips, the XP gained in large type,
 * and an XP bar that fills from where you were, popping each level-up on the way.
 */
export class ResultsScene extends Phaser.Scene {
  private bar!: Phaser.GameObjects.Graphics;
  private levelText!: Phaser.GameObjects.Text;
  private progressText!: Phaser.GameObjects.Text;

  constructor() {
    super('Results');
  }

  create(summary: RunSummary): void {
    const { width } = this.scale;
    const cx = width / 2;
    addBackdrop(this, summary.mapIndex, { dim: 0.6 });

    const title = summary.outcome === 'won' ? TITLES.won : TITLES[summary.lossReason ?? 'killed'];
    this.add.text(cx, 66, title.text, textStyle(64, title.color)).setOrigin(0.5);
    this.add.text(cx, 118, summary.mapName, textStyle(22, COLOR.dim)).setOrigin(0.5);

    this.statChips(cx, 170, [
      ['TIME', formatTime(summary.elapsed)],
      ['KILLS', `${summary.kills}`],
      ['BOSSES', `${summary.bossesKilled}/${summary.bossCount}`],
    ]);

    // XP
    const panel = this.add.graphics();
    drawPanel(panel, XP_PANEL.x, XP_PANEL.y, XP_PANEL.w, XP_PANEL.h);
    const gained = this.add.text(cx, XP_PANEL.y + 44, '+0 XP', textStyle(44, COLOR.gold)).setOrigin(0.5);
    this.add.text(cx, XP_PANEL.y + 86, this.xpDetails(summary), textStyle(17, COLOR.dim)).setOrigin(0.5);
    this.levelText = this.add.text(BAR.x, BAR.y - 34, '', textStyle(24, COLOR.gold));
    this.progressText = this.add.text(BAR.x + BAR.w, BAR.y - 30, '', textStyle(18, COLOR.dim)).setOrigin(1, 0);
    this.bar = this.add.graphics();

    // Only after a win, so it takes the panel line the loss note uses.
    if (summary.newMapName) {
      const banner = this.add.text(cx, XP_PANEL.y + 90, `NEW MAP UNLOCKED: ${summary.newMapName.toUpperCase()}`, textStyle(26, COLOR.gold)).setOrigin(0.5);
      this.tweens.add({ targets: banner, scale: 1.06, duration: 600, yoyo: true, repeat: -1, ease: 'Sine.InOut' });
    }

    this.tweens.addCounter({
      from: 0,
      to: summary.xpKept,
      duration: Math.min(1200, 300 + summary.xpKept * 4),
      onUpdate: (t) => gained.setText(`+${Math.round(t.getValue() ?? 0)} XP`),
    });
    this.animateBar(levelSegments(summary.totalXpBefore, summary.totalXpAfter), summary.totalXpAfter, () => this.showTalentPoints(summary));

    // The run already chose the next map after a win, so go back to the one just played.
    const again = () => this.startMap(summary.mapIndex);
    const menu = () => this.scene.start('Menu');
    const next = summary.nextMapIndex;
    const free = this.freePoints(summary);
    const items = [
      ...(next !== null ? [{ label: () => `Next map: ${MAPS[next]!.name}`, onSelect: () => this.startMap(next) }] : []),
      { label: () => 'Play again', onSelect: again },
      // Back from there leads to the start screen, where the right map is already chosen.
      ...(free > 0 ? [{ label: () => `Talents  (${free} to spend)`, onSelect: () => this.scene.start('Talents') }] : []),
      { label: () => 'Menu', onSelect: menu },
    ];
    // More buttons start higher so they stay on screen; four also sit closer together.
    const layout = items.length > 3 ? { y: 556, spacing: 43, fontSize: 24 } : { y: items.length > 2 ? 588 : 618, spacing: 48, fontSize: 26 };
    new MenuList(this, items, { x: cx, ...layout, width: 420 });
    this.input.keyboard!.once('keydown-R', again);
    this.input.keyboard!.once('keydown-ESC', menu);
  }

  /** Start a run on a map, which also becomes the chosen map on the start screen. */
  private startMap(mapIndex: number): void {
    const store = browserStore();
    if (TEST_MODE) writeTestMap(store, mapIndex);
    else writeSave(store, { ...loadSave(store), selectedMap: mapIndex });
    this.scene.start('Game');
  }

  private statChips(cx: number, y: number, chips: [string, string][]): void {
    const w = 200;
    const gap = 24;
    const g = this.add.graphics();
    chips.forEach(([label, value], i) => {
      const x = cx - (chips.length * w + (chips.length - 1) * gap) / 2 + i * (w + gap);
      drawPanel(g, x, y, w, 92);
      this.add.text(x + w / 2, y + 26, label, textStyle(16, COLOR.dim)).setOrigin(0.5);
      this.add.text(x + w / 2, y + 58, value, textStyle(32, COLOR.text)).setOrigin(0.5);
    });
  }

  /** Map and difficulty bonuses stay under the hood; only the loss penalty is explained. */
  private xpDetails(s: RunSummary): string {
    return s.outcome === 'lost' ? `${Math.round(TUNING.progression.xpKeptOnLoss * 100)}% kept on a loss` : '';
  }

  /** Points to spend on the talent screen: the real build's after this run, or the test build's. */
  private freePoints(s: RunSummary): number {
    const store = browserStore();
    return TEST_MODE
      ? pointsAvailable(TEST_BUILD_LEVEL, loadTestTalents(store))
      : pointsAvailable(levelInfo(s.totalXpAfter).level, loadSave(store).talents);
  }

  /** After a level-up: the new talent points, and all that are free if some were saved up before. */
  private showTalentPoints(s: RunSummary): void {
    const gained = talentPointsGained(s.totalXpBefore, s.totalXpAfter);
    // Test mode plays its own talent build, so the real save's points can't be spent there.
    if (gained === 0 || TEST_MODE) return;
    const free = this.freePoints(s);
    const points = `${gained} new talent point${gained === 1 ? '' : 's'}`;
    const milestones = milestonesGained(levelInfo(s.totalXpBefore).level, levelInfo(s.totalXpAfter).level);
    const text = [
      free > gained ? `${points}  ·  ${free} to spend` : `${points} to spend`,
      ...milestones.map((m) => `Milestone: ${m.name}`),
    ].join('  ·  ');
    const label = this.add.text(this.scale.width / 2, BAR.y + 42, text, textStyle(22, COLOR.gold)).setOrigin(0.5).setAlpha(0);
    this.tweens.add({ targets: label, alpha: 1, duration: 250 });
  }

  /** Fill the bar piece by piece; each full piece is a level-up that pops in. */
  private animateBar(segments: LevelSegment[], totalAfter: number, onDone: () => void): void {
    const draw = (seg: LevelSegment, fill: number) => {
      this.bar.clear();
      drawBar(this.bar, BAR.x, BAR.y, BAR.w, BAR.h, fill, FILL.xp);
      this.levelText.setText(`Level ${seg.level}`);
    };
    const finalInfo = levelInfo(totalAfter);
    const finish = () => {
      this.progressText.setText(finalInfo.xpForNext === null ? 'MAX LEVEL' : `${finalInfo.xpIntoLevel} / ${finalInfo.xpForNext} XP`);
      onDone();
    };

    const play = (i: number) => {
      const seg = segments[i];
      if (!seg) return finish();
      draw(seg, seg.from);
      this.tweens.addCounter({
        from: seg.from,
        to: seg.to,
        delay: i === 0 ? 400 : 150,
        duration: Math.max(250, 1100 * (seg.to - seg.from)),
        ease: 'Sine.Out',
        onUpdate: (t) => draw(seg, t.getValue() ?? seg.to),
        onComplete: () => {
          if (seg.levelUp) this.levelUpPop(seg.level + 1);
          play(i + 1);
        },
      });
    };
    play(0);
  }

  private levelUpPop(level: number): void {
    const pop = this.add.text(this.scale.width / 2, BAR.y - 4, `LEVEL UP!  ${level}`, textStyle(34, COLOR.gold)).setOrigin(0.5).setDepth(5);
    pop.setScale(0.4);
    this.tweens.add({ targets: pop, scale: 1.2, duration: 220, ease: 'Back.Out' });
    this.tweens.add({ targets: pop, y: pop.y - 46, alpha: 0, delay: 650, duration: 500, onComplete: () => pop.destroy() });
    this.cameras.main.flash(120, 255, 200, 120, false);
  }
}
