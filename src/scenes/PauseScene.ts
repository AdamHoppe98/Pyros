import Phaser from 'phaser';
import { MenuList } from './ui/MenuList';

/** Overlay on top of the paused Game scene. */
export class PauseScene extends Phaser.Scene {
  constructor() {
    super('Pause');
  }

  create(): void {
    const { width, height } = this.scale;
    const cx = width / 2;
    this.add.rectangle(0, 0, width, height, 0x000000, 0.8).setOrigin(0);
    this.add.text(cx, 200, 'PAUSED', { fontFamily: 'monospace', fontSize: '64px', color: '#ff7a1a' }).setOrigin(0.5);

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
      { x: cx, y: 460 },
    );
    this.input.keyboard!.on('keydown-ESC', resume);
  }
}
