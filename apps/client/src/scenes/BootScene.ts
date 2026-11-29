import Phaser from 'phaser';
import { SceneKeys } from './SceneKeys';

/** First scene: engine-level setup only, then hands over to the preloader. */
export class BootScene extends Phaser.Scene {
  constructor() {
    super(SceneKeys.Boot);
  }

  create(): void {
    this.input.mouse?.disableContextMenu();
    this.scene.start(SceneKeys.Preload);
  }
}
