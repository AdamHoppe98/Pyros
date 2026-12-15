import Phaser from 'phaser';
import { ART, animKey } from '../config/art';

/** Dev-only overview of every sprite with its animation (open with `?art`). Shown at 2× extra zoom. */
export class ArtGallery extends Phaser.Scene {
  constructor() {
    super('ArtGallery');
  }

  create(): void {
    const { width, height } = this.scale;
    this.cameras.main.setBackgroundColor('#2a2a2a');
    const sprites = ART.filter((e) => !e.key.startsWith('ground-'));
    const cols = 9;
    const cellW = width / cols;
    const cellH = 118;

    sprites.forEach((entry, i) => {
      const x = (i % cols) * cellW + cellW / 2;
      const y = Math.floor(i / cols) * cellH + 60;
      const s = this.add.sprite(x, y, entry.key);
      const fit = Math.min(1.6, 84 / Math.max(s.width, s.height));
      s.setScale(fit);
      const first = entry.anims?.[0];
      if (first) s.play(animKey(entry.key, first.name));
      this.add.text(x, y + 48, entry.key, { fontFamily: 'monospace', fontSize: '11px', color: '#dddddd' }).setOrigin(0.5);
    });

    // Grounds along the bottom.
    ART.filter((e) => e.key.startsWith('ground-')).forEach((entry, i) => {
      const x = 20 + i * 420;
      this.add.tileSprite(x, height - 150, 400, 140, entry.key).setOrigin(0);
      this.add.text(x, height - 168, entry.key, { fontFamily: 'monospace', fontSize: '12px', color: '#dddddd' });
    });
  }
}
