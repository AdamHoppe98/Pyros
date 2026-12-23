import Phaser from 'phaser';
import '@fontsource/nunito/700.css';
import { ArtGallery } from './scenes/ArtGallery';
import { BootScene } from './scenes/BootScene';
import { CharacterScene } from './scenes/CharacterScene';
import { ControlsScene } from './scenes/ControlsScene';
import { DifficultyScene } from './scenes/DifficultyScene';
import { GameScene } from './scenes/GameScene';
import { HowToPlayScene } from './scenes/HowToPlayScene';
import { MenuScene } from './scenes/MenuScene';
import { PauseScene } from './scenes/PauseScene';
import { ResultsScene } from './scenes/ResultsScene';
import { TalentScene } from './scenes/TalentScene';

// Phaser draws text onto canvases, so the font must be loaded before the first screen.
await document.fonts.load('bold 16px "Nunito"').catch(() => {});

const game = new Phaser.Game({
  type: Phaser.AUTO,
  parent: 'game',
  width: 1280,
  height: 720,
  backgroundColor: '#1a1310',
  pixelArt: true,
  physics: {
    default: 'arcade',
    arcade: { debug: false },
  },
  scale: {
    mode: Phaser.Scale.FIT,
    autoCenter: Phaser.Scale.CENTER_BOTH,
  },
  scene: [BootScene, ArtGallery, MenuScene, HowToPlayScene, TalentScene, CharacterScene, DifficultyScene, ControlsScene, GameScene, PauseScene, ResultsScene],
});

// Dev only: lets browser scripts and the console reach the running game.
if (import.meta.env.DEV) {
  (window as unknown as { __pyros: Phaser.Game }).__pyros = game;
}
