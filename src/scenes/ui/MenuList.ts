import Phaser from 'phaser';
import { COLOR, FILL, textStyle } from './theme';

export interface MenuItem {
  /** Called on every refresh, so it can show current values. */
  label: () => string;
  onSelect?: () => void;
  /** Makes the row adjustable with ←/→ (and clickable ◀ ▶ arrows). */
  onAdjust?: (delta: -1 | 1) => void;
  /** A small tag at the right end of the row (e.g. "Map 1"). */
  tag?: () => string;
}

/**
 * How far the ◀ ▶ arrows sit from the middle of the row, as a share of its width. Fixed, so they
 * stay under the mouse while the text between them changes; outside the longest map name.
 */
const ARROW_OFFSET = 0.31;

/**
 * A vertical keyboard-and-mouse menu: ↑/↓ or W/S to move, Enter/Space to pick, ←/→ or A/D
 * to adjust, hover and click with the mouse. The selected row gets a filled bar and a ▶.
 */
export class MenuList {
  private rows: { text: Phaser.GameObjects.Text; left?: Phaser.GameObjects.Text; right?: Phaser.GameObjects.Text; tag?: Phaser.GameObjects.Text }[] = [];
  private selected = 0;
  private bar: Phaser.GameObjects.Graphics;
  private marker: Phaser.GameObjects.Text;
  private readonly width: number;
  private readonly rowHeight: number;

  constructor(
    scene: Phaser.Scene,
    private items: MenuItem[],
    private opts: { x: number; y: number; spacing?: number; fontSize?: number; width?: number; depth?: number; selected?: number },
  ) {
    const spacing = opts.spacing ?? 52;
    const fontSize = opts.fontSize ?? 28;
    this.width = opts.width ?? 440;
    this.rowHeight = fontSize + 16;
    const depth = opts.depth ?? 0;

    this.bar = scene.add.graphics().setDepth(depth);
    this.marker = scene.add.text(0, 0, '▶', textStyle(fontSize - 6, COLOR.accent)).setOrigin(0.5).setDepth(depth + 1);

    items.forEach((item, i) => {
      const y = opts.y + i * spacing;
      const text = scene.add.text(opts.x, y, '', textStyle(fontSize, COLOR.dim)).setOrigin(0.5).setDepth(depth + 1);
      // The whole row takes the mouse, not only the text. It sits below the ◀ ▶ arrows, which keep their own clicks.
      const hit = scene.add
        .zone(opts.x, y, this.width, Math.min(this.rowHeight, spacing))
        .setDepth(depth)
        .setInteractive({ useHandCursor: true });
      hit.on('pointerover', () => this.select(i));
      hit.on('pointerdown', () => this.activate(i));
      const row: (typeof this.rows)[number] = { text };

      if (item.onAdjust) {
        const arrow = (glyph: string, delta: -1 | 1) =>
          scene.add
            .text(opts.x + delta * this.width * ARROW_OFFSET, y, glyph, textStyle(fontSize - 4, COLOR.accent))
            .setOrigin(0.5)
            .setDepth(depth + 1)
            .setInteractive({ useHandCursor: true })
            .on('pointerdown', () => {
              this.select(i);
              item.onAdjust!(delta);
              this.refresh();
            });
        row.left = arrow('◀', -1);
        row.right = arrow('▶', 1);
      }
      if (item.tag) {
        row.tag = scene.add.text(opts.x + this.width / 2 - 16, y, '', textStyle(fontSize - 8, COLOR.gold)).setOrigin(1, 0.5).setDepth(depth + 1);
      }
      this.rows.push(row);
    });

    const kb = scene.input.keyboard!;
    kb.on('keydown-UP', () => this.move(-1));
    kb.on('keydown-W', () => this.move(-1));
    kb.on('keydown-DOWN', () => this.move(1));
    kb.on('keydown-S', () => this.move(1));
    kb.on('keydown-LEFT', () => this.adjust(-1));
    kb.on('keydown-A', () => this.adjust(-1));
    kb.on('keydown-RIGHT', () => this.adjust(1));
    kb.on('keydown-D', () => this.adjust(1));
    kb.on('keydown-ENTER', () => this.activate(this.selected));
    kb.on('keydown-SPACE', () => this.activate(this.selected));

    if (opts.selected !== undefined && opts.selected < items.length) this.selected = opts.selected;
    this.refresh();
  }

  refresh(): void {
    this.rows.forEach((row, i) => {
      const active = i === this.selected;
      row.text.setText(this.items[i]!.label()).setColor(active ? COLOR.text : COLOR.dim);
      row.left?.setAlpha(active ? 1 : 0.35);
      row.right?.setAlpha(active ? 1 : 0.35);
      row.tag?.setText(this.items[i]!.tag!()).setAlpha(active ? 1 : 0.6);
    });

    // The highlight bar behind the selected row.
    const row = this.rows[this.selected]!;
    const x = this.opts.x - this.width / 2;
    const y = row.text.y - this.rowHeight / 2;
    this.bar.clear();
    this.bar.fillStyle(FILL.outline, 0.9).fillRect(x - 2, y - 2, this.width + 4, this.rowHeight + 4);
    this.bar.fillStyle(FILL.select, 0.95).fillRect(x, y, this.width, this.rowHeight);
    this.bar.fillStyle(FILL.selectEdge).fillRect(x, y, 4, this.rowHeight);
    this.bar.fillStyle(0xffffff, 0.08).fillRect(x, y, this.width, Math.floor(this.rowHeight / 3));
    this.marker.setPosition(x + 22, row.text.y);
  }

  private select(i: number): void {
    this.selected = i;
    this.refresh();
  }

  private move(delta: number): void {
    this.select((this.selected + delta + this.items.length) % this.items.length);
  }

  private adjust(delta: -1 | 1): void {
    const item = this.items[this.selected]!;
    if (!item.onAdjust) return;
    item.onAdjust(delta);
    this.refresh();
  }

  private activate(i: number): void {
    this.select(i);
    this.items[i]!.onSelect?.();
  }
}
