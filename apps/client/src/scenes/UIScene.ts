import Phaser from 'phaser';
import { GAME_WIDTH, LOGIC_HZ } from '@alaa/shared';
import { Theme } from '../config/theme';
import { SceneKeys } from './SceneKeys';
import type { GameScene } from './GameScene';

/**
 * HUD overlay, runs in parallel with GameScene.
 * Step 1: a debug readout (render FPS vs fixed logic ticks). Bars come in step 3.
 */
export class UIScene extends Phaser.Scene {
  private debugText!: Phaser.GameObjects.Text;

  constructor() {
    super(SceneKeys.UI);
  }

  create(): void {
    this.debugText = this.add
      .text(GAME_WIDTH - 20, 20, '', {
        fontFamily: Theme.fontFamily,
        fontSize: '8px',
        color: Theme.text,
        align: 'right',
      })
      .setOrigin(1, 0)
      .setResolution(4);
  }

  override update(): void {
    const game = this.scene.get(SceneKeys.Game) as GameScene;
    const seconds = game.logicTick / LOGIC_HZ;
    this.debugText.setText(
      `fps ${Math.round(this.game.loop.actualFps)}\ntick ${game.logicTick} (${seconds.toFixed(1)}s @ ${LOGIC_HZ} Hz)`,
    );
  }
}
