import Phaser from 'phaser';
import { MenuList } from './ui/MenuList';
import { drawPanel } from './ui/Panel';
import { COLOR, textStyle } from './ui/theme';

const PANEL = { w: 520, h: 300 };

/** Overlay on top of the paused Game scene. */
export class PauseScene extends Phaser.Scene {
  constructor() {
    super('Pause');
  }

  create(): void {
    const { width, height } = this.scale;
    const cx = width / 2;
    this.add.rectangle(0, 0, width, height, 0x000000, 0.7).setOrigin(0);
    const px = cx - PANEL.w / 2;
    const py = (height - PANEL.h) / 2;
    drawPanel(this.add.graphics(), px, py, PANEL.w, PANEL.h);
    this.add.text(cx, py + 58, 'PAUSED', textStyle(52, COLOR.accent)).setOrigin(0.5);

    const resume = () => {
      this.scene.resume('Game');
      this.scene.stop();
    };
    new MenuList(
      this,
      [
        { label: () => 'Resume', onSelect: resume },
        {
          label: () => 'Quit run (counts as a loss)',
          onSelect: () => {
            this.scene.resume('Game');
            this.scene.get('Game').events.emit('quit-run');
            this.scene.stop();
          },
        },
      ],
      { x: cx, y: py + 150, spacing: 60, width: PANEL.w - 40 },
    );
    this.input.keyboard!.on('keydown-ESC', resume);
  }
}
