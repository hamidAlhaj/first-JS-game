import Phaser from 'phaser';
import { GAME_WIDTH, LOGIC_HZ } from '@alaa/shared';
import { Theme } from '../config/theme';
import { TouchControls } from '../input/TouchControls';
import type { VirtualInputState } from '../input/VirtualInputState';
import { SceneKeys } from './SceneKeys';
import type { GameScene } from './GameScene';

export interface UISceneData {
  virtualInput: VirtualInputState;
  touchMode: boolean;
}

/**
 * HUD overlay, runs in parallel with GameScene (not affected by the game camera).
 * Step 2: on-screen touch controls + a debug readout. Bars come in step 3.
 */
export class UIScene extends Phaser.Scene {
  private debugText!: Phaser.GameObjects.Text;
  private touchControls: TouchControls | null = null;
  private uiData!: UISceneData;

  constructor() {
    super(SceneKeys.UI);
  }

  init(data: UISceneData): void {
    this.uiData = data;
  }

  create(): void {
    this.touchControls = this.uiData.touchMode ? new TouchControls(this, this.uiData.virtualInput) : null;

    this.debugText = this.add
      .text(GAME_WIDTH - 6, 6, '', {
        fontFamily: Theme.fontFamily,
        fontSize: '8px',
        color: Theme.text,
        align: 'right',
      })
      .setOrigin(1, 0)
      .setResolution(4)
      .setAlpha(0.8);
  }

  override update(): void {
    this.touchControls?.update();

    const game = this.scene.get(SceneKeys.Game) as GameScene;
    const p = game.localPlayer;
    const pos = p ? `${p.x.toFixed(0)},${p.y.toFixed(0)}` : '-';
    this.debugText.setText(
      `fps ${Math.round(this.game.loop.actualFps)}  tick ${game.logicTick} @${LOGIC_HZ}Hz\npos ${pos}`,
    );
  }
}
