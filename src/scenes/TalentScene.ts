import Phaser from 'phaser';
import { TALENTS, TALENT_ROWS, type TalentDef } from '../config/talentTree';
import { TEST_MODE } from '../config/testMode';
import { TUNING } from '../config/tuning';
import { levelInfo } from '../logic/progression';
import { loadSave, loadTestMap, loadTestTalents, maxAllTalents, TEST_BUILD_LEVEL, writeSave, writeTestTalents, type SaveData } from '../logic/save';
import { canRefund, canSpend, isRowUnlocked, pointsAvailable, refund, spend } from '../logic/talents';
import { browserStore } from './storage';
import { addBackdrop } from './ui/Backdrop';
import { drawPanel } from './ui/Panel';
import { COLOR, FILL, textStyle } from './ui/theme';

const CARD = { w: 296, h: 68, gapX: 16, gapY: 10, top: 104 };
const LABEL_W = 150;
const GRID_LEFT = (1280 - (LABEL_W + 3 * CARD.w + 2 * CARD.gapX)) / 2;
const INFO = { x: 140, y: 548, w: 1000, h: 104 };

interface Card {
  g: Phaser.GameObjects.Graphics;
  name: Phaser.GameObjects.Text;
  x: number;
  y: number;
}

/**
 * Talent tree (SPEC.md §6.2, §8): talents as framed cards. Left-click/Enter spends,
 * right-click/Backspace refunds, saved on every change. In test mode it edits a separate
 * build with a level-30 character's points.
 */
export class TalentScene extends Phaser.Scene {
  private save!: SaveData;
  private level = 1;
  private selected: TalentDef = TALENTS[0]!;
  private cards = new Map<string, Card>();
  private rowLabels: Phaser.GameObjects.Text[] = [];
  private points!: Phaser.GameObjects.Text;
  private infoTitle!: Phaser.GameObjects.Text;
  private infoBody!: Phaser.GameObjects.Text;
  private infoHint!: Phaser.GameObjects.Text;

  constructor() {
    super('Talents');
  }

  create(): void {
    const { width, height } = this.scale;
    const store = browserStore();
    this.save = loadSave(store);
    this.level = levelInfo(this.save.totalXp).level;
    if (TEST_MODE) {
      this.save = { ...this.save, talents: loadTestTalents(store) };
      this.level = TEST_BUILD_LEVEL;
    }
    this.selected = TALENTS[0]!;
    this.cards.clear();
    this.rowLabels = [];
    this.input.mouse?.disableContextMenu();

    addBackdrop(this, TEST_MODE ? loadTestMap(store) : this.save.selectedMap, { dim: 0.6 });
    this.add.text(GRID_LEFT, 34, 'TALENTS', textStyle(40, COLOR.accent));
    this.add
      .text(GRID_LEFT + 210, 52, TEST_MODE ? 'test build · all points' : `level ${this.level}`, textStyle(20, COLOR.dim))
      .setOrigin(0, 0.5);
    this.points = this.add.text(width - GRID_LEFT, 54, '', textStyle(26, COLOR.gold)).setOrigin(1, 0.5);
    if (TEST_MODE) this.add.text(width - 16, 12, 'TEST MODE', textStyle(18, COLOR.danger)).setOrigin(1, 0);

    for (let row = 0; row < TALENT_ROWS; row++) {
      const y = CARD.top + row * (CARD.h + CARD.gapY) + CARD.h / 2;
      this.rowLabels.push(this.add.text(GRID_LEFT, y, '', textStyle(16, COLOR.dim, { lineSpacing: 2 })).setOrigin(0, 0.5));
    }

    for (const t of TALENTS) {
      const x = GRID_LEFT + LABEL_W + t.col * (CARD.w + CARD.gapX);
      const y = CARD.top + t.row * (CARD.h + CARD.gapY);
      const g = this.add.graphics();
      const name = this.add.text(x + CARD.w / 2, y + 24, t.maxPoints === 1 ? `★ ${t.name}` : t.name, textStyle(20)).setOrigin(0.5);
      const hit = this.add.zone(x, y, CARD.w, CARD.h).setOrigin(0).setInteractive({ useHandCursor: true });
      hit.on('pointerover', () => this.select(t));
      hit.on('pointerdown', (p: Phaser.Input.Pointer) => (p.rightButtonDown() ? this.refundTalent(t) : this.spendTalent(t)));
      this.cards.set(t.id, { g, name, x, y });
    }

    const info = this.add.graphics();
    drawPanel(info, INFO.x, INFO.y, INFO.w, INFO.h);
    this.infoTitle = this.add.text(INFO.x + 24, INFO.y + 16, '', textStyle(22, COLOR.gold));
    this.infoBody = this.add.text(INFO.x + 24, INFO.y + 46, '', textStyle(18, COLOR.text, { wordWrap: { width: INFO.w - 48 } }));
    this.infoHint = this.add.text(INFO.x + INFO.w - 24, INFO.y + 18, '', textStyle(16, COLOR.dim)).setOrigin(1, 0);

    const buttons: [string, () => void][] = [
      ...(TEST_MODE ? [['Max all', () => this.change({ ...this.save, talents: maxAllTalents() })] as [string, () => void]] : []),
      ['Reset talents', () => this.change({ ...this.save, talents: {} })],
      ['Back  (ESC)', () => this.scene.start('Menu')],
    ];
    buttons.forEach(([label, action], i) => {
      const x = width / 2 + (i - (buttons.length - 1) / 2) * 260;
      const b = this.add.text(x, height - 34, label, textStyle(22, COLOR.dim)).setOrigin(0.5).setInteractive({ useHandCursor: true });
      b.on('pointerover', () => b.setColor(COLOR.text)).on('pointerout', () => b.setColor(COLOR.dim)).on('pointerdown', action);
    });

    const kb = this.input.keyboard!;
    kb.on('keydown-ESC', () => this.scene.start('Menu'));
    kb.on('keydown-LEFT', () => this.move(-1, 0));
    kb.on('keydown-RIGHT', () => this.move(1, 0));
    kb.on('keydown-UP', () => this.move(0, -1));
    kb.on('keydown-DOWN', () => this.move(0, 1));
    kb.on('keydown-ENTER', () => this.spendTalent(this.selected));
    kb.on('keydown-SPACE', () => this.spendTalent(this.selected));
    kb.on('keydown-BACKSPACE', () => this.refundTalent(this.selected));
    kb.on('keydown-DELETE', () => this.refundTalent(this.selected));

    this.refresh();
  }

  private spendTalent(t: TalentDef): void {
    this.selected = t;
    this.change({ ...this.save, talents: spend(this.level, this.save.talents, t.id) });
  }

  private refundTalent(t: TalentDef): void {
    this.selected = t;
    this.change({ ...this.save, talents: refund(this.save.talents, t.id) });
  }

  private change(next: SaveData): void {
    this.save = next;
    // Test mode keeps its build apart from the real save.
    if (TEST_MODE) writeTestTalents(browserStore(), next.talents);
    else writeSave(browserStore(), next);
    this.refresh();
  }

  private select(t: TalentDef): void {
    this.selected = t;
    this.refresh();
  }

  /** Arrow keys: the nearest talent in that direction, skipping empty slots. */
  private move(dx: number, dy: number): void {
    const { row, col } = this.selected;
    const candidates = TALENTS.filter((t) => (dx ? t.row === row && Math.sign(t.col - col) === dx : Math.sign(t.row - row) === dy));
    const dist = (t: TalentDef) => Math.abs(t.row - row) + Math.abs(t.col - col);
    const next = candidates.sort((a, b) => dist(a) - dist(b))[0];
    if (next) this.select(next);
  }

  private refresh(): void {
    const talents = this.save.talents;
    const free = pointsAvailable(this.level, talents);
    this.points.setText(`${free} point${free === 1 ? '' : 's'} to spend`).setColor(free > 0 ? COLOR.gold : COLOR.dim);

    this.rowLabels.forEach((label, row) => {
      const open = isRowUnlocked(talents, row);
      label.setText(open ? `Row ${row + 1}` : `Row ${row + 1}\nneeds ${TUNING.talents.rowUnlockPoints} in row ${row}`);
      label.setColor(open ? COLOR.text : COLOR.dim);
    });

    for (const t of TALENTS) this.drawCard(t, talents[t.id] ?? 0, isRowUnlocked(talents, t.row));
    this.drawInfo(free);
  }

  private drawCard(t: TalentDef, pts: number, open: boolean): void {
    const card = this.cards.get(t.id)!;
    const { g, x, y } = card;
    const isSelected = t === this.selected;
    const ability = t.maxPoints === 1;
    const fill = !open ? FILL.locked : pts === t.maxPoints ? 0x5a2a10 : pts > 0 ? 0x3a1e10 : FILL.panel;
    // Locked cards are dull: no gold, no shine. Open abilities get a gold frame.
    const edge = isSelected ? FILL.selectEdge : !open ? FILL.lockedEdge : ability ? FILL.gold : FILL.panelEdge;

    g.clear();
    drawPanel(g, x, y, CARD.w, CARD.h, { fill, edge, alpha: 0.95, shine: open ? undefined : null });

    // Points as pips: filled for spent, hollow for free.
    const pip = 12;
    const pipsW = t.maxPoints * pip + (t.maxPoints - 1) * 8;
    for (let i = 0; i < t.maxPoints; i++) {
      const px = x + CARD.w / 2 - pipsW / 2 + i * (pip + 8);
      const py = y + 44;
      g.fillStyle(FILL.outline).fillRect(px - 2, py - 2, pip + 4, pip + 4);
      g.fillStyle(i < pts ? (ability ? FILL.gold : 0xff8a1a) : 0x2a1e18).fillRect(px, py, pip, pip);
    }

    card.name.setColor(!open ? COLOR.dim : isSelected ? COLOR.text : ability ? COLOR.gold : COLOR.text).setAlpha(open ? 1 : 0.5);
  }

  private drawInfo(free: number): void {
    const t = this.selected;
    const talents = this.save.talents;
    const pts = talents[t.id] ?? 0;
    this.infoTitle.setText(`${t.maxPoints === 1 ? '★ ' : ''}${t.name}   ${pts} / ${t.maxPoints}`);
    this.infoBody.setText(t.description);

    let hint: string;
    if (!isRowUnlocked(talents, t.row)) hint = `Locked: needs ${TUNING.talents.rowUnlockPoints} points in row ${t.row}`;
    else if (canSpend(this.level, talents, t.id)) hint = canRefund(talents, t.id) ? 'Click: add   Right-click: remove' : 'Click / Enter: add a point';
    else if (pts >= t.maxPoints) hint = canRefund(talents, t.id) ? 'Maxed   Right-click: remove' : 'Maxed   (rows below need it)';
    else if (free === 0) hint = canRefund(talents, t.id) ? 'No points left   Right-click: remove' : 'No points left: level up for more';
    else hint = 'Rows below need these points';
    this.infoHint.setText(hint);
  }
}
