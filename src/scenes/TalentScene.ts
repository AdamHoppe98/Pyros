import Phaser from 'phaser';
import { TALENTS, type TalentDef } from '../config/talentTree';
import { TEST_MODE } from '../config/testMode';
import { TUNING } from '../config/tuning';
import { levelInfo } from '../logic/progression';
import { loadSave, loadTestTalents, maxAllTalents, writeSave, writeTestTalents, type SaveData } from '../logic/save';
import { canRefund, canSpend, isRowUnlocked, pointsAvailable, refund, spend } from '../logic/talents';
import { browserStore } from './storage';

const FONT = 'monospace';
const NODE = { width: 300, height: 74, gapX: 24, gapY: 18, top: 140 };
const COLORS = {
  locked: 0x1f1813,
  open: 0x3a2a1e,
  owned: 0x6b3a1a,
  maxed: 0xa8541a,
  border: 0x5a4636,
  selected: 0xffd08a,
};

/**
 * Talent tree (SPEC.md §6.2): left-click/Enter spends, right-click/Backspace refunds. Saved on every change.
 * In test mode it edits a separate build with a level-30 character's points.
 */
export class TalentScene extends Phaser.Scene {
  private save!: SaveData;
  private level = 1;
  private selected: TalentDef = TALENTS[0]!;
  private nodes = new Map<string, { box: Phaser.GameObjects.Rectangle; name: Phaser.GameObjects.Text; points: Phaser.GameObjects.Text }>();
  private header!: Phaser.GameObjects.Text;
  private info!: Phaser.GameObjects.Text;

  constructor() {
    super('Talents');
  }

  create(): void {
    const { width, height } = this.scale;
    const cx = width / 2;
    const store = browserStore();
    this.save = loadSave(store);
    this.level = levelInfo(this.save.totalXp).level;
    if (TEST_MODE) {
      this.save = { ...this.save, talents: loadTestTalents(store) };
      this.level = TUNING.progression.maxLevel;
      this.add.text(width - 16, 16, 'TEST MODE', { fontFamily: FONT, fontSize: '18px', color: '#ff3b2a' }).setOrigin(1, 0);
    }
    this.selected = TALENTS[0]!;
    this.nodes.clear();
    this.input.mouse?.disableContextMenu();

    this.add.text(cx, 40, 'TALENTS', { fontFamily: FONT, fontSize: '48px', color: '#ff7a1a' }).setOrigin(0.5);
    this.header = this.add.text(cx, 92, '', { fontFamily: FONT, fontSize: '20px', color: '#ffd08a' }).setOrigin(0.5);

    const gridWidth = 3 * NODE.width + 2 * NODE.gapX;
    const left = (width - gridWidth) / 2;
    for (const t of TALENTS) {
      const x = left + t.col * (NODE.width + NODE.gapX) + NODE.width / 2;
      const y = NODE.top + t.row * (NODE.height + NODE.gapY) + NODE.height / 2;
      const box = this.add.rectangle(x, y, NODE.width, NODE.height, COLORS.open).setInteractive({ useHandCursor: true });
      const name = this.add.text(x, y - 12, t.maxPoints === 1 ? `★ ${t.name}` : t.name, { fontFamily: FONT, fontSize: '20px', color: '#ffd08a' }).setOrigin(0.5);
      const points = this.add.text(x, y + 16, '', { fontFamily: FONT, fontSize: '16px', color: '#a8896a' }).setOrigin(0.5);
      box.on('pointerover', () => this.select(t));
      box.on('pointerdown', (p: Phaser.Input.Pointer) => (p.rightButtonDown() ? this.refundSelected(t) : this.spendSelected(t)));
      this.nodes.set(t.id, { box, name, points });
    }

    this.info = this.add
      .text(cx, height - 100, '', { fontFamily: FONT, fontSize: '18px', color: '#ffd08a', align: 'center', wordWrap: { width: 900 } })
      .setOrigin(0.5);

    if (TEST_MODE) {
      const maxAll = this.add
        .text(cx - 400, height - 40, 'Max all', { fontFamily: FONT, fontSize: '20px', color: '#a8896a' })
        .setOrigin(0.5)
        .setInteractive({ useHandCursor: true })
        .on('pointerdown', () => this.update_({ ...this.save, talents: maxAllTalents() }));
      maxAll.on('pointerover', () => maxAll.setColor('#ffd08a')).on('pointerout', () => maxAll.setColor('#a8896a'));
    }

    const resetAll = this.add
      .text(cx - 160, height - 40, 'Reset talents', { fontFamily: FONT, fontSize: '20px', color: '#a8896a' })
      .setOrigin(0.5)
      .setInteractive({ useHandCursor: true })
      .on('pointerdown', () => this.update_({ ...this.save, talents: {} }));
    resetAll.on('pointerover', () => resetAll.setColor('#ffd08a')).on('pointerout', () => resetAll.setColor('#a8896a'));
    const back = this.add
      .text(cx + 160, height - 40, 'Back (ESC)', { fontFamily: FONT, fontSize: '20px', color: '#a8896a' })
      .setOrigin(0.5)
      .setInteractive({ useHandCursor: true })
      .on('pointerdown', () => this.scene.start('Menu'));
    back.on('pointerover', () => back.setColor('#ffd08a')).on('pointerout', () => back.setColor('#a8896a'));

    const kb = this.input.keyboard!;
    kb.on('keydown-ESC', () => this.scene.start('Menu'));
    kb.on('keydown-LEFT', () => this.move(-1, 0));
    kb.on('keydown-RIGHT', () => this.move(1, 0));
    kb.on('keydown-UP', () => this.move(0, -1));
    kb.on('keydown-DOWN', () => this.move(0, 1));
    kb.on('keydown-ENTER', () => this.spendSelected(this.selected));
    kb.on('keydown-SPACE', () => this.spendSelected(this.selected));
    kb.on('keydown-BACKSPACE', () => this.refundSelected(this.selected));
    kb.on('keydown-DELETE', () => this.refundSelected(this.selected));

    this.refresh();
  }

  private spendSelected(t: TalentDef): void {
    this.select(t);
    this.update_({ ...this.save, talents: spend(this.level, this.save.talents, t.id) });
  }

  private refundSelected(t: TalentDef): void {
    this.select(t);
    this.update_({ ...this.save, talents: refund(this.save.talents, t.id) });
  }

  private update_(next: SaveData): void {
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

  /** Arrow keys: move to the nearest talent in that direction, skipping empty slots. */
  private move(dx: number, dy: number): void {
    const { row, col } = this.selected;
    const candidates = TALENTS.filter((t) => (dx ? t.row === row && Math.sign(t.col - col) === dx : Math.sign(t.row - row) === dy));
    const next = candidates.sort((a, b) => Math.abs(a.row - row) + Math.abs(a.col - col) - (Math.abs(b.row - row) + Math.abs(b.col - col)))[0];
    if (next) this.select(next);
  }

  private refresh(): void {
    const free = pointsAvailable(this.level, this.save.talents);
    const who = TEST_MODE ? 'Test build (level 30)' : `Level ${this.level}`;
    this.header.setText(`${who}  ·  ${free} point${free === 1 ? '' : 's'} to spend`);

    for (const t of TALENTS) {
      const node = this.nodes.get(t.id)!;
      const pts = this.save.talents[t.id] ?? 0;
      const open = isRowUnlocked(this.save.talents, t.row);
      const color = !open ? COLORS.locked : pts === t.maxPoints ? COLORS.maxed : pts > 0 ? COLORS.owned : COLORS.open;
      const isSelected = t === this.selected;
      node.box.setFillStyle(color).setStrokeStyle(isSelected ? 3 : 1, isSelected ? COLORS.selected : COLORS.border);
      node.name.setAlpha(open ? 1 : 0.35);
      node.points.setText(open ? `${pts} / ${t.maxPoints}` : 'locked').setAlpha(open ? 1 : 0.5);
    }

    const t = this.selected;
    const pts = this.save.talents[t.id] ?? 0;
    const hints: string[] = [];
    if (!isRowUnlocked(this.save.talents, t.row)) {
      hints.push(`Locked: put ${TUNING.talents.rowUnlockPoints} points into row ${t.row} to open row ${t.row + 1}.`);
    } else {
      if (canSpend(this.level, this.save.talents, t.id)) hints.push('Click / ENTER: add a point.');
      else if (pts >= t.maxPoints) hints.push('Maxed.');
      else if (free === 0) hints.push('No points left. Level up to get more.');
      if (canRefund(this.save.talents, t.id)) hints.push('Right-click / BACKSPACE: remove a point.');
      else if (pts > 0) hints.push('Rows below need this point.');
    }
    this.info.setText(`${t.name}: ${t.description}\n${hints.join('   ')}`);
  }
}

