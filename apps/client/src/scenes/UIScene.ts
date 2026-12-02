import Phaser from 'phaser';
import { GAME_HEIGHT, GAME_WIDTH, MINIMAP } from '@alaa/shared';
import { GameEvents } from '../config/gameEvents';
import { Theme } from '../config/theme';
import { TouchControls } from '../input/TouchControls';
import type { VirtualInputState } from '../input/VirtualInputState';
import { Banner } from '../ui/Banner';
import { BossBar } from '../ui/BossBar';
import { TextButton } from '../ui/TextButton';
import { Hud } from '../ui/Hud';
import { Minimap } from '../ui/Minimap';
import { PerfOverlay } from '../ui/PerfOverlay';
import { SceneKeys } from './SceneKeys';
import type { GameScene } from './GameScene';
import { fitCamera } from '../config/display';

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
  private perfOverlay!: PerfOverlay;
  private toast!: Phaser.GameObjects.Text;
  private hud!: Hud;
  private minimap: Minimap | null = null;
  private bossBar!: BossBar;
  /** Arrow at the screen edge pointing at the fleeing Frost Acolyte. */
  private chaseArrow!: Phaser.GameObjects.Graphics;
  private touchControls: TouchControls | null = null;
  private uiData!: UISceneData;

  constructor() {
    super(SceneKeys.UI);
  }

  init(data: UISceneData): void {
    this.uiData = data;
  }

  create(): void {
    fitCamera(this);
    const game = this.scene.get(SceneKeys.Game) as GameScene;
    const source = game.minimapSource;
    this.minimap = source ? new Minimap(this, source.dungeon) : null;
    // coins sit just below the minimap
    this.hud = new Hud(this, !this.uiData.touchMode, this.minimap ? this.minimap.bottom + 7 : undefined);
    // pause button (top-centre): works with touch and mouse; Esc / P on keyboard
    this.bossBar = new BossBar(this);
    this.chaseArrow = this.add.graphics().setDepth(50);
    new TextButton(this, 96, 10, 'II', () => this.game.events.emit(GameEvents.PauseRequest), {
      width: 20,
      height: 14,
      fontSize: 8,
    });
    const banner = new Banner(this);
    const showBanner = (title: string, subtitle?: string, color?: string): void => banner.show(title, subtitle, color);
    this.game.events.on(GameEvents.Banner, showBanner);
    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => this.game.events.off(GameEvents.Banner, showBanner));
    this.touchControls = this.uiData.touchMode ? new TouchControls(this, this.uiData.virtualInput) : null;

    this.perfOverlay = new PerfOverlay(this);
    this.toast = this.add
      .text(GAME_WIDTH / 2, 84, '', {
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
    this.game.events.on(GameEvents.DebugToast, showToast);
    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => this.game.events.off(GameEvents.DebugToast, showToast));

    this.input.keyboard?.on('keydown-F3', (e: KeyboardEvent) => {
      e.preventDefault();
      this.perfOverlay.toggle();
    });
  }

  override update(_time: number, delta: number): void {
    const game = this.scene.get(SceneKeys.Game) as GameScene;
    const player = game.localPlayer;
    this.hud.update(player);
    this.bossBar.update(game.bossInfo);
    this.drawChaseArrow(game.chaseArrow);
    const source = game.minimapSource;
    if (source && this.minimap) {
      this.minimap.update(source.rooms, source.currentRoomId, Math.floor(this.time.now / MINIMAP.blinkMs) % 2 === 0);
    }
    this.touchControls?.update();
    if (player) this.touchControls?.swap.setIcon(Hud.weaponIconFor(player));
    const cd = game.skillCooldown;
    const left = cd.total > 0 ? cd.left / cd.total : 0;
    this.hud.setSkillCooldown(left);
    this.touchControls?.skill.setCooldown(left);
    this.perfOverlay.update(game, delta);

  }

  private drawChaseArrow(angle: number | null): void {
    const g = this.chaseArrow.clear();
    if (angle === null) return;
    // on an ellipse just inside the screen edge, pointing outwards
    const cx = GAME_WIDTH / 2;
    const cy = GAME_HEIGHT / 2;
    const x = cx + Math.cos(angle) * (cx - 22);
    const y = cy + Math.sin(angle) * (cy - 22);
    const pulse = 0.7 + 0.3 * Math.sin(this.time.now * 0.01);
    const tip = (a: number, r: number): Phaser.Math.Vector2 => new Phaser.Math.Vector2(x + Math.cos(a) * r, y + Math.sin(a) * r);
    g.fillStyle(0x9fdcff, pulse).fillPoints([tip(angle, 9), tip(angle + 2.5, 7), tip(angle - 2.5, 7)], true);
    g.lineStyle(1, 0x14223a, 1).strokePoints([tip(angle, 9), tip(angle + 2.5, 7), tip(angle - 2.5, 7)], true);
  }
}
