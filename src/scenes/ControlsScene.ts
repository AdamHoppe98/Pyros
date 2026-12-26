import Phaser from 'phaser';
import { TEST_MODE } from '../config/testMode';
import { ACTIONS, DEFAULT_BINDINGS, isBindableKey, keyLabel, rebind, type Action } from '../logic/keybinds';
import { loadSave, loadTestMap, writeSave, type SaveData } from '../logic/save';
import { browserStore } from './storage';
import { addBackdrop } from './ui/Backdrop';
import { drawPanel } from './ui/Panel';
import { COLOR, FILL, textStyle } from './ui/theme';

const NAMES: Record<Action, string> = {
  up: 'Move up', down: 'Move down', left: 'Move left', right: 'Move right',
  dash: 'Flame Dash', greatFireball: 'Great Fireball', pyroblast: 'Pyroblast', blastWave: 'Blast Wave', meteor: 'Meteor', fireTotem: 'Fire Totem', shieldPotion: 'Shield Potion (level 20)',
};
const PANEL = { x: 340, y: 120, w: 600, h: 520 };
const ROW = { top: PANEL.y + 34, h: 35, keyW: 150 };
/** The action rows, then the two buttons. */
const BUTTONS = ['Reset to defaults', 'Back'] as const;

/**
 * Controls (SPEC.md §8): one row per action with its key. Pick a row (Enter or click), press a
 * key to bind it. A key already in use swaps with the other action. Esc cancels a rebind and is
 * otherwise "back"; the arrow keys always move and can't be bound. Saved on every change.
 */
export class ControlsScene extends Phaser.Scene {
  private save!: SaveData;
  private selected = 0;
  /** True while waiting for the key to bind to the selected action. */
  private listening = false;
  /** The Enter press that started listening; it must not be bound itself. */
  private startEvent: KeyboardEvent | null = null;
  private bar!: Phaser.GameObjects.Graphics;
  private names: Phaser.GameObjects.Text[] = [];
  private keys: Phaser.GameObjects.Text[] = [];
  private note!: Phaser.GameObjects.Text;

  constructor() {
    super('Controls');
  }

  create(): void {
    const { width } = this.scale;
    const cx = width / 2;
    const store = browserStore();
    this.save = loadSave(store);
    this.selected = 0;
    this.listening = false;
    this.names = [];
    this.keys = [];

    addBackdrop(this, TEST_MODE ? loadTestMap(store) : this.save.selectedMap, { dim: 0.55 });
    this.add.text(cx, 72, 'CONTROLS', textStyle(44, COLOR.accent)).setOrigin(0.5);
    drawPanel(this.add.graphics(), PANEL.x, PANEL.y, PANEL.w, PANEL.h);
    this.bar = this.add.graphics();

    const rowCount = ACTIONS.length + BUTTONS.length;
    for (let i = 0; i < rowCount; i++) {
      const y = this.rowY(i);
      const isButton = i >= ACTIONS.length;
      const label = isButton ? BUTTONS[i - ACTIONS.length]! : NAMES[ACTIONS[i]!];
      const x = isButton ? cx : PANEL.x + 40;
      const text = this.add.text(x, y, label, textStyle(24, COLOR.dim)).setOrigin(isButton ? 0.5 : 0, 0.5);
      this.names.push(text);
      if (!isButton) this.keys.push(this.add.text(PANEL.x + PANEL.w - 40 - ROW.keyW / 2, y, '', textStyle(24, COLOR.text)).setOrigin(0.5));
      const hit = this.add.zone(PANEL.x + 16, y - ROW.h / 2, PANEL.w - 32, ROW.h).setOrigin(0).setInteractive({ useHandCursor: true });
      hit.on('pointerover', () => !this.listening && this.select(i));
      hit.on('pointerdown', () => !this.listening && this.activate(i));
    }
    this.note = this.add.text(cx, PANEL.y + PANEL.h + 30, '', textStyle(18, COLOR.dim)).setOrigin(0.5);

    const kb = this.input.keyboard!;
    kb.on('keydown', (event: KeyboardEvent) => this.onKey(event));
    kb.on('keydown-UP', () => !this.listening && this.select((this.selected - 1 + rowCount) % rowCount));
    kb.on('keydown-DOWN', () => !this.listening && this.select((this.selected + 1) % rowCount));
    kb.on('keydown-ENTER', (event: KeyboardEvent) => {
      if (this.listening) return;
      this.startEvent = event;
      this.activate(this.selected);
    });
    this.refresh();
  }

  private rowY(i: number): number {
    // A little gap between the actions and the buttons.
    return ROW.top + ROW.h / 2 + i * ROW.h + (i >= ACTIONS.length ? 18 : 0);
  }

  private select(i: number): void {
    this.selected = i;
    this.refresh();
  }

  private activate(i: number): void {
    this.selected = i;
    if (i < ACTIONS.length) this.listening = true;
    else if (BUTTONS[i - ACTIONS.length] === 'Reset to defaults') this.change({ ...this.save, keys: { ...DEFAULT_BINDINGS } });
    else this.scene.start('Menu');
    this.refresh();
  }

  private onKey(event: KeyboardEvent): void {
    if (event === this.startEvent) return;
    const name = keyName(event.keyCode);
    if (!this.listening) {
      if (name === 'ESC') this.scene.start('Menu');
      return;
    }
    if (name === 'ESC') {
      this.listening = false;
      this.refresh();
      return;
    }
    if (!name || !isBindableKey(name)) {
      const arrows = ['UP', 'DOWN', 'LEFT', 'RIGHT'].includes(name ?? '');
      this.note.setText(arrows ? 'The arrow keys always move, so they can’t be bound.' : 'That key can’t be bound. Try another.').setColor(COLOR.danger);
      return;
    }
    this.listening = false;
    this.change({ ...this.save, keys: rebind(this.save.keys, ACTIONS[this.selected]!, name) });
  }

  private change(next: SaveData): void {
    this.save = next;
    // Key bindings are a setting: they live in the real save, also in test mode.
    writeSave(browserStore(), next);
    this.refresh();
  }

  private refresh(): void {
    this.bar.clear();
    const y = this.rowY(this.selected);
    this.bar.fillStyle(FILL.select, 0.9).fillRect(PANEL.x + 16, y - ROW.h / 2 + 3, PANEL.w - 32, ROW.h - 6);
    this.bar.fillStyle(FILL.selectEdge).fillRect(PANEL.x + 16, y - ROW.h / 2 + 3, 4, ROW.h - 6);

    this.names.forEach((t, i) => t.setColor(i === this.selected ? COLOR.text : COLOR.dim));
    ACTIONS.forEach((action, i) => {
      const waiting = this.listening && i === this.selected;
      const key = this.keys[i]!;
      key.setText(waiting ? 'press a key…' : keyLabel(this.save.keys[action])).setColor(waiting ? COLOR.gold : COLOR.text);
      // A framed chip behind each key.
      const chipY = this.rowY(i);
      const chipX = PANEL.x + PANEL.w - 40 - ROW.keyW;
      this.bar.fillStyle(FILL.outline).fillRect(chipX - 2, chipY - 15, ROW.keyW + 4, 30);
      this.bar.fillStyle(waiting ? 0x5a2a10 : FILL.panel).fillRect(chipX, chipY - 13, ROW.keyW, 26);
    });

    if (this.listening) this.note.setText(`Press a key for ${NAMES[ACTIONS[this.selected]!]}  ·  ESC cancels`).setColor(COLOR.gold);
    else this.note.setText('Enter or click: change a key  ·  arrow keys always move  ·  ESC back').setColor(COLOR.dim);
  }
}

/** Phaser's name for a key code ('W', 'SPACE', 'ONE', 'ESC'…), or null for keys it doesn't name. */
function keyName(code: number): string | null {
  const entry = Object.entries(Phaser.Input.Keyboard.KeyCodes).find(([, value]) => value === code);
  return entry ? entry[0] : null;
}
