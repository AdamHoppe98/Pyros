import Phaser from 'phaser';
import { textureKeys } from '../config/art';
import { MAPS } from '../config/maps';
import { TEST_MODE } from '../config/testMode';
import { milestoneEffects } from '../logic/milestones';
import { keyLabel, moveKeysLabel, type KeyBindings } from '../logic/keybinds';
import { isMapUnlocked } from '../logic/maps';
import { levelInfo } from '../logic/progression';
import { loadSave, loadTestMap, loadTestTalents, resetProgress, TEST_BUILD_LEVEL, writeSave, writeTestMap } from '../logic/save';
import { pointsAvailable } from '../logic/talents';
import { TUNING } from '../config/tuning';
import { handPoint } from '../logic/hand';
import { playArt } from './body';
import { browserStore } from './storage';
import { addBackdrop } from './ui/Backdrop';
import { MenuList } from './ui/MenuList';
import { drawBar, drawPanel } from './ui/Panel';
import { COLOR, FILL, textStyle } from './ui/theme';

const PANEL = { x: 560, y: 164, w: 560, h: 474 };
/** The mage on the title screen at 3× his game size (144 px tall, with or without room around him in the art). */
const MAGE = { x: 300, y: 430, scale: 3 };
/**
 * Every few seconds he shows off an ability (SPEC.md §8), with the game's animations and
 * effects, sized for the title screen. Just for show: nothing to hit.
 */
const SHOWCASE = {
  everySeconds: [4, 7] as const,
  /** The thrown Great Fireball flies this far to the right, then fizzles out before the menu. */
  throwPx: 170,
  throwSeconds: 0.55,
  /** The Blast Wave ring grows to this radius, then fades. */
  ringRadiusPx: 150,
  ringSeconds: 0.5,
};

/** The keys line at the bottom, from the player's bindings. */
function controlsHint(k: KeyBindings, hasPotion: boolean): string {
  const potion = hasPotion ? ` · ${keyLabel(k.shieldPotion)} Shield Potion` : '';
  return `${moveKeysLabel(k)} move · ${keyLabel(k.dash)} dash · ${keyLabel(k.greatFireball)} Great Fireball · ${keyLabel(k.pyroblast)} Pyroblast · ${keyLabel(k.blastWave)} Blast Wave · ${keyLabel(k.meteor)} Meteor · ${keyLabel(k.fireTotem)} Fire Totem${potion} · ESC pause`;
}

/** The living title screen (SPEC.md §8): start a run, pick a map, talents, difficulty, reset. */
export class MenuScene extends Phaser.Scene {
  constructor() {
    super('Menu');
  }

  create(data: { confirmReset?: boolean } = {}): void {
    const { width, height } = this.scale;
    const store = browserStore();
    let save = loadSave(store);
    let mapIndex = TEST_MODE ? loadTestMap(store) : save.selectedMap;

    addBackdrop(this, mapIndex);
    this.add.image(width / 2, 92, textureKeys.logo).setScale(1.5);
    if (TEST_MODE) this.add.text(width - 16, 12, 'TEST MODE', textStyle(18, COLOR.danger)).setOrigin(1, 0);
    this.addMage();

    const panel = this.add.graphics();
    drawPanel(panel, PANEL.x, PANEL.y, PANEL.w, PANEL.h);
    const cx = PANEL.x + PANEL.w / 2;

    this.add
      .text(width / 2, height - 22, controlsHint(save.keys, TEST_MODE || milestoneEffects(levelInfo(save.totalXp).level).shieldPotion), textStyle(16, COLOR.dim))
      .setOrigin(0.5);

    if (data.confirmReset) {
      this.showResetConfirm(cx);
      return;
    }

    const info = levelInfo(save.totalXp);
    const freePoints = TEST_MODE
      ? pointsAvailable(TEST_BUILD_LEVEL, loadTestTalents(store))
      : pointsAvailable(info.level, save.talents);

    // Map choice: ◀ ▶ through the unlocked maps (every map in test mode).
    const open = MAPS.map((_, i) => i).filter((i) => isMapUnlocked(i, save.unlockedMap, TEST_MODE));
    const nextLocked = MAPS.findIndex((_, i) => !isMapUnlocked(i, save.unlockedMap, TEST_MODE));
    const pickMap = (delta: -1 | 1) => {
      const at = open.indexOf(mapIndex);
      mapIndex = open[(at + delta + open.length) % open.length]!;
      if (TEST_MODE) writeTestMap(store, mapIndex);
      else {
        save = { ...save, selectedMap: mapIndex };
        writeSave(store, save);
      }
      // Restart so the backdrop shows the chosen map; keep the map row selected.
      this.scene.restart({ selectedRow: 1 });
    };
    // Map and difficulty XP bonuses work under the hood; the menu doesn't advertise them.
    const mapName = () => MAPS[mapIndex]!.name;

    new MenuList(
      this,
      [
        { label: () => 'Start Run', onSelect: () => this.scene.start('Game') },
        { label: mapName, tag: () => `Map ${mapIndex + 1}`, onAdjust: open.length > 1 ? pickMap : undefined },
        { label: () => 'How to Play', onSelect: () => this.scene.start('HowToPlay') },
        { label: () => (freePoints > 0 ? `Talents  (${freePoints} to spend)` : 'Talents'), onSelect: () => this.scene.start('Talents') },
        { label: () => 'Character', onSelect: () => this.scene.start('Character') },
        { label: () => 'Difficulty', onSelect: () => this.scene.start('Difficulty') },
        { label: () => 'Controls', onSelect: () => this.scene.start('Controls') },
        { label: () => 'Reset Progress', onSelect: () => this.scene.restart({ confirmReset: true }) },
      ],
      { x: cx, y: PANEL.y + 46, spacing: 42, fontSize: 24, width: PANEL.w - 40, selected: (data as { selectedRow?: number }).selectedRow },
    );

    // Level and XP in the panel's footer.
    const footerY = PANEL.y + PANEL.h - 96;
    panel.fillStyle(FILL.panelEdge, 0.7).fillRect(PANEL.x + 20, footerY - 14, PANEL.w - 40, 2);
    this.add.text(PANEL.x + 34, footerY, `Level ${info.level}`, textStyle(26, COLOR.gold));
    const progress = info.xpForNext === null ? 'MAX LEVEL' : `${info.xpIntoLevel} / ${info.xpForNext} XP`;
    this.add.text(PANEL.x + PANEL.w - 34, footerY + 6, progress, textStyle(18, COLOR.dim)).setOrigin(1, 0);
    drawBar(this.add.graphics(), PANEL.x + 34, footerY + 44, PANEL.w - 68, 14, info.xpForNext === null ? 1 : info.xpIntoLevel / info.xpForNext, FILL.xp);

    // A brand-new save: point to the explanation.
    if (save.totalXp === 0 && !TEST_MODE) {
      this.add.text(MAGE.x, MAGE.y + 130, 'New here?\nRead How to Play first', textStyle(20, COLOR.gold, { align: 'center' })).setOrigin(0.5).setDepth(2);
    }

    if (nextLocked >= 0) {
      this.add
        .text(cx, PANEL.y + PANEL.h + 24, `Win ${MAPS[nextLocked - 1]!.name} to unlock ${MAPS[nextLocked]!.name}`, textStyle(17, COLOR.dim))
        .setOrigin(0.5);
    }
  }

  /** The mage stands on the left in his glow, as in the game. */
  private addMage(): void {
    const glow = this.add.container(MAGE.x, MAGE.y, [
      this.add.circle(0, 0, 150, 0xff7a1a, 0.06),
      this.add.circle(0, 0, 100, 0xff7a1a, 0.08),
      this.add.circle(0, 0, 60, 0xffa040, 0.12),
    ]);
    glow.setBlendMode(Phaser.BlendModes.ADD);
    this.tweens.add({ targets: glow, scale: 1.08, duration: 1400, yoyo: true, repeat: -1, ease: 'Sine.InOut' });
    const mage = this.add.sprite(MAGE.x, MAGE.y, textureKeys.player).setScale(MAGE.scale).setDepth(2);
    playArt(mage, 'idle');
    this.scheduleShowcase(mage);
  }

  private scheduleShowcase(mage: Phaser.GameObjects.Sprite): void {
    const [min, max] = SHOWCASE.everySeconds;
    this.time.delayedCall(Phaser.Math.FloatBetween(min, max) * 1000, () => {
      const show = Phaser.Utils.Array.GetRandom([this.showThrow, this.showBlastWave]);
      show.call(this, mage);
      this.scheduleShowcase(mage);
    });
  }

  /** Play an action animation, then go back to idle. */
  private act(mage: Phaser.GameObjects.Sprite, name: string): void {
    const ms = playArt(mage, name, true);
    this.time.delayedCall(ms, () => playArt(mage, 'idle'));
  }

  /** Great Fireball: wind up, sweep, throw; the orb flies off and puffs out in smoke. */
  private showThrow(mage: Phaser.GameObjects.Sprite): void {
    this.act(mage, 'cast');
    this.time.delayedCall(TUNING.casting.greatFireballReleaseSeconds * 1000, () => {
      const offset = { x: TUNING.player.throwHandOffset.x * MAGE.scale, y: TUNING.player.throwHandOffset.y * MAGE.scale };
      const hand = handPoint(mage, mage.flipX, offset);
      this.fx(textureKeys.castFlash, hand.x, hand.y, MAGE.scale);
      const orb = this.add.sprite(hand.x, hand.y, textureKeys.greatFireball).setScale(2).setDepth(3);
      playArt(orb, 'fx');
      this.tweens.add({
        targets: orb,
        x: hand.x + SHOWCASE.throwPx,
        duration: SHOWCASE.throwSeconds * 1000,
        onComplete: () => {
          this.fx(textureKeys.fizzle, orb.x, orb.y, 2.5);
          orb.destroy();
        },
      });
    });
  }

  /** Blast Wave: hands down, fire at his feet, then a ring of fire grows out and fades. */
  private showBlastWave(mage: Phaser.GameObjects.Sprite): void {
    this.act(mage, 'blast');
    this.time.delayedCall(TUNING.casting.blastWaveReleaseSeconds * 1000, () => {
      const ring = this.add.sprite(mage.x, mage.y, textureKeys.blastWave).setScale(0.02).setDepth(1);
      playArt(ring, 'fx');
      this.tweens.add({
        targets: ring,
        scale: SHOWCASE.ringRadiusPx / (ring.width / 2),
        duration: SHOWCASE.ringSeconds * 1000,
        onComplete: () => this.tweens.add({ targets: ring, alpha: 0, duration: 200, onComplete: () => ring.destroy() }),
      });
    });
  }

  /** An effect that plays once and removes itself. */
  private fx(key: string, x: number, y: number, scale: number): void {
    const fx = this.add.sprite(x, y, key).setScale(scale).setDepth(3);
    fx.once(Phaser.Animations.Events.ANIMATION_COMPLETE, () => fx.destroy());
    if (playArt(fx, 'fx') === 0) fx.destroy();
  }

  private showResetConfirm(cx: number): void {
    this.add.text(cx, PANEL.y + 70, 'Reset all progress?', textStyle(32, COLOR.danger)).setOrigin(0.5);
    this.add
      .text(cx, PANEL.y + 160, 'Your level, XP, talents and maps\nwill be lost for good.\nDifficulty settings are kept.', textStyle(20, COLOR.text, { align: 'center', lineSpacing: 6 }))
      .setOrigin(0.5);
    new MenuList(
      this,
      [
        { label: () => 'No, keep it', onSelect: () => this.scene.restart({}) },
        {
          label: () => 'Yes, reset',
          onSelect: () => {
            const store = browserStore();
            writeSave(store, resetProgress(loadSave(store)));
            this.scene.restart({});
          },
        },
      ],
      { x: cx, y: PANEL.y + 280, spacing: 60, width: PANEL.w - 80 },
    );
  }
}
