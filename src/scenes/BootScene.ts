import Phaser from 'phaser';

export class BootScene extends Phaser.Scene {
  constructor() {
    super('Boot');
  }

  create(): void {
    const { width, height } = this.scale;
    this.add
      .text(width / 2, height / 2, 'PYROS', {
        fontFamily: 'monospace',
        fontSize: '64px',
        color: '#ff7a1a',
      })
      .setOrigin(0.5);
  }
}
