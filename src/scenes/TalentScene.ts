import Phaser from 'phaser';
import { textureKeys } from '../config/art';
import { TALENTS, TALENT_ROWS, type TalentDef } from '../config/talentTree';
import { TEST_MODE } from '../config/testMode';
import { levelInfo } from '../logic/progression';
import { loadSave, loadTestMap, loadTestTalents, maxAllTalents, TEST_BUILD_LEVEL, writeSave, writeTestTalents, type SaveData } from '../logic/save';
import { canRefund, canSpend, isRowUnlocked, isTalentOpen, pointsAvailable, pointsToUnlockRow, refund, spend } from '../logic/talents';
import { browserStore } from './storage';
import { addBackdrop } from './ui/Backdrop';
import { drawPanel } from './ui/Panel';
import { COLOR, FILL, textStyle } from './ui/theme';

// Compact enough for 8 rows above the buttons (SPEC.md §6.2).
const CARD = { w: 296, h: 56, gapX: 16, gapY: 6, top: 92 };
const LABEL_W = 150;
const GRID_LEFT = (1280 - (LABEL_W + 3 * CARD.w + 2 * CARD.gapX)) / 2;
/** Middle of the card area; each row's cards are centred on it (SPEC.md §6.2). */
const GRID_CENTER_X = GRID_LEFT + LABEL_W + (3 * CARD.w + 2 * CARD.gapX) / 2;
const TIP = { w: 400, pad: 16, gap: 8, margin: 12 };

/** The icon sits at the left of a card (48 px); name and pips are centred in the rest. */
const ICON_PAD = 10;
const textCenterX = (cardX: number) => cardX + ICON_PAD + 48 + (CARD.w - ICON_PAD - 48) / 2;

/** Left edge of card `index` in a row of `count` cards, centred on the grid. */
function cardX(index: number, count: number): number {
  const rowW = count * CARD.w + (count - 1) * CARD.gapX;
  return GRID_CENTER_X - rowW / 2 + index * (CARD.w + CARD.gapX);
}

interface Card {
  g: Phaser.GameObjects.Graphics;
  name: Phaser.GameObjects.Text;
  icon: Phaser.GameObjects.Image;
  x: number;
  y: number;
}

/**
 * Talent tree (SPEC.md §6.2, §8): talents as framed cards, each row centred. Left-click/Enter
 * spends, right-click/Backspace refunds, saved on every change. A tooltip by the hovered (or
 * keyboard-selected) card says what it does. In test mode it edits a separate build with
 * enough points for the whole tree.
 */
export class TalentScene extends Phaser.Scene {
  private save!: SaveData;
  private level = 1;
  private selected: TalentDef = TALENTS[0]!;
  private cards = new Map<string, Card>();
  private rowLabels: Phaser.GameObjects.Text[] = [];
  private points!: Phaser.GameObjects.Text;
  private tip!: Phaser.GameObjects.Container;
  private tipBg!: Phaser.GameObjects.Graphics;
  private tipTitle!: Phaser.GameObjects.Text;
  private tipBody!: Phaser.GameObjects.Text;
  private tipHint!: Phaser.GameObjects.Text;
  /** The tooltip shows for the hovered or keyboard-selected card; hidden until then. */
  private tipVisible = false;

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
    this.tipVisible = false;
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
      const row = TALENTS.filter((o) => o.row === t.row).sort((a, b) => a.col - b.col);
      const x = cardX(row.indexOf(t), row.length);
      const y = CARD.top + t.row * (CARD.h + CARD.gapY);
      const g = this.add.graphics();
      const icon = this.add.image(x + ICON_PAD + 24, y + CARD.h / 2, textureKeys.icon(t.icon));
      const name = this.add.text(textCenterX(x), y + 19, t.maxPoints === 1 ? `★ ${t.name}` : t.name, textStyle(20)).setOrigin(0.5);
      const hit = this.add.zone(x, y, CARD.w, CARD.h).setOrigin(0).setInteractive({ useHandCursor: true });
      hit.on('pointerover', () => this.select(t));
      hit.on('pointerout', () => this.hideTip(t));
      hit.on('pointerdown', (p: Phaser.Input.Pointer) => (p.rightButtonDown() ? this.refundTalent(t) : this.spendTalent(t)));
      this.cards.set(t.id, { g, name, icon, x, y });
    }

    this.tipBg = this.add.graphics();
    this.tipTitle = this.add.text(TIP.pad, TIP.pad, '', textStyle(22, COLOR.gold));
    this.tipBody = this.add.text(TIP.pad, 0, '', textStyle(18, COLOR.text, { wordWrap: { width: TIP.w - 2 * TIP.pad }, lineSpacing: 2 }));
    this.tipHint = this.add.text(TIP.pad, 0, '', textStyle(16, COLOR.dim, { wordWrap: { width: TIP.w - 2 * TIP.pad } }));
    this.tip = this.add.container(0, 0, [this.tipBg, this.tipTitle, this.tipBody, this.tipHint]).setDepth(10).setVisible(false);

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
    this.tipVisible = true;
    this.refresh();
  }

  /** The mouse left a card: hide its tooltip (unless another card already took over). */
  private hideTip(t: TalentDef): void {
    if (t !== this.selected) return;
    this.tipVisible = false;
    this.tip.setVisible(false);
  }

  /** Arrow keys: the next card that way, by where the cards sit on screen (rows are centred). */
  private move(dx: number, dy: number): void {
    const { row } = this.selected;
    const x = this.cards.get(this.selected.id)!.x;
    const cardAt = (t: TalentDef) => this.cards.get(t.id)!.x;
    const candidates = dx
      ? TALENTS.filter((t) => t.row === row && Math.sign(cardAt(t) - x) === dx)
      : TALENTS.filter((t) => Math.sign(t.row - row) === dy);
    const dist = (t: TalentDef) => Math.abs(t.row - row) * 10_000 + Math.abs(cardAt(t) - x);
    const next = candidates.sort((a, b) => dist(a) - dist(b))[0];
    if (next) this.select(next);
  }

  private refresh(): void {
    const talents = this.save.talents;
    const free = pointsAvailable(this.level, talents);
    this.points.setText(`${free} point${free === 1 ? '' : 's'} to spend`).setColor(free > 0 ? COLOR.gold : COLOR.dim);

    this.rowLabels.forEach((label, row) => {
      const open = isRowUnlocked(talents, row);
      label.setText(open ? `Row ${row + 1}` : `Row ${row + 1}\nneeds ${pointsToUnlockRow(row)} above`);
      label.setColor(open ? COLOR.text : COLOR.dim);
    });

    for (const t of TALENTS) this.drawCard(t, talents[t.id] ?? 0, isTalentOpen(talents, t.id));
    this.drawTip(free);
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
      const px = textCenterX(x) - pipsW / 2 + i * (pip + 8);
      const py = y + 36;
      g.fillStyle(FILL.outline).fillRect(px - 2, py - 2, pip + 4, pip + 4);
      g.fillStyle(i < pts ? (ability ? FILL.gold : 0xff8a1a) : 0x2a1e18).fillRect(px, py, pip, pip);
    }

    // Locked talents show a dull grey icon.
    card.icon.setAlpha(open ? 1 : 0.4).setTint(open ? 0xffffff : 0x808080);
    card.name.setColor(!open ? COLOR.dim : isSelected ? COLOR.text : ability ? COLOR.gold : COLOR.text).setAlpha(open ? 1 : 0.5);
  }

  /** Tooltip under the selected card (above it if there's no room), kept on screen. */
  private drawTip(free: number): void {
    this.tip.setVisible(this.tipVisible);
    if (!this.tipVisible) return;
    const t = this.selected;
    const talents = this.save.talents;
    const pts = talents[t.id] ?? 0;
    this.tipTitle.setText(`${t.maxPoints === 1 ? '★ ' : ''}${t.name}   ${pts} / ${t.maxPoints}`);
    this.tipBody.setText(t.description);

    let hint: string;
    // A talent below that needs this one (Fire Ward needs Pyroblast) keeps its point.
    const neededBy = TALENTS.find((d) => d.requires === t.id && (talents[d.id] ?? 0) > 0);
    const keptBy = neededBy ? `${neededBy.name} needs it` : 'rows below need it';
    if (!isRowUnlocked(talents, t.row)) hint = `Locked: needs ${pointsToUnlockRow(t.row)} points in the rows above`;
    else if (!isTalentOpen(talents, t.id)) hint = `Locked: needs ${TALENTS.find((d) => d.id === t.requires)?.name ?? t.requires}`;
    else if (canSpend(this.level, talents, t.id)) hint = canRefund(talents, t.id) ? 'Click: add   Right-click: remove' : 'Click / Enter: add a point';
    else if (pts >= t.maxPoints) hint = canRefund(talents, t.id) ? 'Maxed   Right-click: remove' : `Maxed   (${keptBy})`;
    else if (free === 0) hint = canRefund(talents, t.id) ? 'No points left   Right-click: remove' : 'No points left: level up for more';
    else hint = 'Rows below need these points';
    this.tipHint.setText(hint);

    this.tipBody.setY(this.tipTitle.y + this.tipTitle.height + 6);
    this.tipHint.setY(this.tipBody.y + this.tipBody.height + 10);
    const h = this.tipHint.y + this.tipHint.height + TIP.pad;
    this.tipBg.clear();
    drawPanel(this.tipBg, 0, 0, TIP.w, h, { alpha: 0.97 });

    const card = this.cards.get(t.id)!;
    const { width, height } = this.scale;
    const below = card.y + CARD.h + TIP.gap;
    const y = below + h <= height - TIP.margin ? below : card.y - TIP.gap - h;
    const x = Phaser.Math.Clamp(card.x + CARD.w / 2 - TIP.w / 2, TIP.margin, width - TIP.w - TIP.margin);
    this.tip.setPosition(x, y);
  }
}
