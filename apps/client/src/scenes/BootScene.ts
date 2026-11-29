import Phaser from 'phaser';
import { AudioSystem } from '../audio/AudioSystem';
import { SceneKeys } from './SceneKeys';

/** First scene: engine-level setup only, then hands over to the preloader. */
export class BootScene extends Phaser.Scene {
  constructor() {
    super(SceneKeys.Boot);
  }

  create(): void {
    this.input.mouse?.disableContextMenu();
    AudioSystem.init(); // renders all placeholder sounds; plays after the first click/tap/key
    this.scene.start(SceneKeys.Preload);
  }
}
