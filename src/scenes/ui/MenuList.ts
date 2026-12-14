import Phaser from 'phaser';

export interface MenuItem {
  /** Called on every refresh, so it can show current values. */
  label: () => string;
  onSelect?: () => void;
  /** Makes the row adjustable with ←/→ (and clickable ◀ ▶ arrows). */
  onAdjust?: (delta: -1 | 1) => void;
}

const COLORS = { idle: '#a8896a', active: '#ffd08a', arrow: '#ff7a1a' };

/**
 * A vertical keyboard-and-mouse menu: ↑/↓ or W/S to move, Enter/Space to pick,
 * ←/→ or A/D to adjust, hover and click with the mouse.
 */
export class MenuList {
  private rows: { text: Phaser.GameObjects.Text; left?: Phaser.GameObjects.Text; right?: Phaser.GameObjects.Text }[] = [];
  private selected = 0;

  constructor(
    scene: Phaser.Scene,
    private items: MenuItem[],
    opts: { x: number; y: number; spacing?: number; fontSize?: number; depth?: number },
  ) {
    const spacing = opts.spacing ?? 56;
    const fontSize = opts.fontSize ?? 30;
    const style = { fontFamily: 'monospace', fontSize: `${fontSize}px`, color: COLORS.idle };

    items.forEach((item, i) => {
      const y = opts.y + i * spacing;
      const text = scene.add.text(opts.x, y, '', style).setOrigin(0.5).setInteractive({ useHandCursor: true });
      text.on('pointerover', () => this.select(i));
      text.on('pointerdown', () => this.activate(i));
      const row: (typeof this.rows)[number] = { text };

      if (item.onAdjust) {
        const arrow = (glyph: string, delta: -1 | 1) =>
          scene.add
            .text(0, y, glyph, { ...style, color: COLORS.arrow })
            .setOrigin(0.5)
            .setInteractive({ useHandCursor: true })
            .on('pointerdown', () => {
              this.select(i);
              item.onAdjust!(delta);
              this.refresh();
            });
        row.left = arrow('◀', -1);
        row.right = arrow('▶', 1);
      }
      if (opts.depth !== undefined) [row.text, row.left, row.right].forEach((o) => o?.setDepth(opts.depth!).setScrollFactor(0));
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

    this.refresh();
  }

  refresh(): void {
    this.rows.forEach((row, i) => {
      const active = i === this.selected;
      row.text.setText(this.items[i]!.label()).setColor(active ? COLORS.active : COLORS.idle).setScale(active ? 1.08 : 1);
      if (row.left && row.right) {
        const half = (row.text.width * row.text.scaleX) / 2;
        row.left.setX(row.text.x - half - 28).setAlpha(active ? 1 : 0.4);
        row.right.setX(row.text.x + half + 28).setAlpha(active ? 1 : 0.4);
      }
    });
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
