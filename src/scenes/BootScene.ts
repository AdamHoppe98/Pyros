import Phaser from 'phaser';
import { createArt, loadArtFiles } from '../art/bake';
import { createUiTextures } from './textures';

/** `?art` (dev only) opens the art gallery instead of the menu. */
const ART_GALLERY = import.meta.env.DEV && new URLSearchParams(window.location.search).has('art');

export class BootScene extends Phaser.Scene {
  constructor() {
    super('Boot');
  }

  preload(): void {
    loadArtFiles(this);
  }

  create(): void {
    createArt(this);
    createUiTextures(this);
    this.scene.start(ART_GALLERY ? 'ArtGallery' : 'Menu');
  }
}
