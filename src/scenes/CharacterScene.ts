import Phaser from 'phaser';
import { textureKeys } from '../config/art';
import { characterCards } from '../config/character';
import { TEST_MODE } from '../config/testMode';
import { shieldCap } from '../logic/health';
import { keyLabel } from '../logic/keybinds';
import { levelInfo } from '../logic/progression';
import { loadSave, loadTestMap, loadTestTalents } from '../logic/save';
import { talentEffects } from '../logic/talents';
import { playArt } from './body';
import { browserStore } from './storage';
import { addBackdrop } from './ui/Backdrop';
import { MenuList } from './ui/MenuList';
import { drawPanel } from './ui/Panel';
import { COLOR, textStyle } from './ui/theme';

const MAGE_PANEL = { x: 70, y: 124, w: 270, h: 498 };
const CARD = { x: 360, y: 124, w: 850, h: 158, gap: 12 };
const TEXT_X = CARD.x + 92;

/** Who you play (SPEC.md §8): the mage, his HP and shield, and how his built-in powers work. */
export class CharacterScene extends Phaser.Scene {
  constructor() {
    super('Character');
  }

  create(): void {
    const cx = this.scale.width / 2;
    const store = browserStore();
    const save = loadSave(store);
    const effects = talentEffects(TEST_MODE ? loadTestTalents(store) : save.talents);

    addBackdrop(this, TEST_MODE ? loadTestMap(store) : save.selectedMap, { dim: 0.55 });
    this.add.text(cx, 72, 'CHARACTER', textStyle(44, COLOR.accent)).setOrigin(0.5);
    const g = this.add.graphics();

    // The mage and his vitals.
    const { x, y, w, h } = MAGE_PANEL;
    const mx = x + w / 2;
    drawPanel(g, x, y, w, h);
    this.add.circle(mx, y + 150, 90, 0xff7a1a, 0.1).setBlendMode(Phaser.BlendModes.ADD);
    playArt(this.add.sprite(mx, y + 150, textureKeys.player).setScale(3), 'idle');
    this.add.text(mx, y + 280, 'Fire Mage', textStyle(28, COLOR.text)).setOrigin(0.5);
    this.add.text(mx, y + 318, `Level ${levelInfo(save.totalXp).level}`, textStyle(22, COLOR.gold)).setOrigin(0.5);
    const cap = shieldCap({ hp: effects.maxHp, maxHp: effects.maxHp, shield: 0 });
    this.add.text(mx, y + 380, `${effects.maxHp} max HP`, textStyle(22, COLOR.good)).setOrigin(0.5);
    this.add.text(mx, y + 414, `${cap} max shield`, textStyle(22, COLOR.shield)).setOrigin(0.5);

    characterCards(effects).forEach((card, i) => {
      const top = CARD.y + i * (CARD.h + CARD.gap);
      drawPanel(g, CARD.x, top, CARD.w, CARD.h);
      this.add.image(CARD.x + 50, top + 46, textureKeys.icon(card.icon));
      const name = this.add.text(TEXT_X, top + 14, card.name, textStyle(26, COLOR.gold));
      if (card.showsKey) this.add.text(name.x + name.width + 12, top + 19, `[${keyLabel(save.keys.greatFireball)}]`, textStyle(20, COLOR.accent));
      this.add.text(TEXT_X, top + 48, card.stats, textStyle(18, COLOR.accent));
      this.add.text(TEXT_X, top + 76, card.text, textStyle(17, COLOR.text, { wordWrap: { width: CARD.w - 116 }, lineSpacing: 1 }));
    });

    const back = () => this.scene.start('Menu');
    new MenuList(this, [{ label: () => 'Back', onSelect: back }], { x: cx, y: 664, fontSize: 26, width: 300 });
    this.input.keyboard!.on('keydown-ESC', back);
  }
}
