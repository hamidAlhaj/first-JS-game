import Phaser from 'phaser';
import { GAME_HEIGHT, GAME_WIDTH, LOGIC_HZ } from '@alaa/shared';
import { Theme } from '../config/theme';
import { TouchControls } from '../input/TouchControls';
import type { VirtualInputState } from '../input/VirtualInputState';
import { Hud } from '../ui/Hud';
import { SceneKeys } from './SceneKeys';
import { DEBUG_TOAST_EVENT } from './GameScene';
import type { GameScene } from './GameScene';

const TOAST_MS = 1600;

export interface UISceneData {
  virtualInput: VirtualInputState;
  touchMode: boolean;
}

/**
 * HUD overlay, runs in parallel with GameScene (not affected by the game camera).
 * Bars, coins, weapon slot, touch controls, and a debug readout (F3).
 */
export class UIScene extends Phaser.Scene {
  private debugText!: Phaser.GameObjects.Text;
  private toast!: Phaser.GameObjects.Text;
  private hud!: Hud;
  private touchControls: TouchControls | null = null;
  private uiData!: UISceneData;

  constructor() {
    super(SceneKeys.UI);
  }

  init(data: UISceneData): void {
    this.uiData = data;
  }

  create(): void {
    this.hud = new Hud(this, !this.uiData.touchMode);
    this.touchControls = this.uiData.touchMode ? new TouchControls(this, this.uiData.virtualInput) : null;

    this.debugText = this.add
      .text(6, GAME_HEIGHT - 6, '', { fontFamily: Theme.fontFamily, fontSize: '7px', color: Theme.text })
      .setOrigin(0, 1)
      .setResolution(4)
      .setAlpha(0.8)
      .setVisible(false);
    this.toast = this.add
      .text(GAME_WIDTH / 2, 30, '', {
        fontFamily: Theme.fontFamily,
        fontSize: '8px',
        color: Theme.accent,
        stroke: '#000000',
        strokeThickness: 2,
      })
      .setOrigin(0.5, 0)
      .setResolution(4)
      .setVisible(false);
    const showToast = (msg: string): void => {
      this.tweens.killTweensOf(this.toast);
      this.toast.setText(msg).setAlpha(1).setVisible(true);
      this.tweens.add({ targets: this.toast, alpha: 0, delay: TOAST_MS, duration: 300 });
    };
    this.game.events.on(DEBUG_TOAST_EVENT, showToast);
    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => this.game.events.off(DEBUG_TOAST_EVENT, showToast));

    this.input.keyboard?.on('keydown-F3', (e: KeyboardEvent) => {
      e.preventDefault();
      this.debugText.setVisible(!this.debugText.visible);
    });
  }

  override update(): void {
    const game = this.scene.get(SceneKeys.Game) as GameScene;
    const player = game.localPlayer;
    this.hud.update(player);
    this.touchControls?.update();
    if (player) this.touchControls?.swap.setIcon(Hud.weaponIconFor(player));

    if (this.debugText.visible) {
      const pos = player ? `${player.x.toFixed(0)},${player.y.toFixed(0)}` : '-';
      this.debugText.setText(
        `fps ${Math.round(this.game.loop.actualFps)}  tick ${game.logicTick} @${LOGIC_HZ}Hz  pos ${pos}  bullets ${game.activeBullets}  enemies ${game.enemyCount}`,
      );
    }
  }
}
