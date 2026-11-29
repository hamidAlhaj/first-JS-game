import Phaser from 'phaser';
import {
  CAMERA_LERP,
  DEFAULT_SEED,
  FixedTimestep,
  HERO_ALAA,
  IdGenerator,
  SeededRng,
  applyPlayerMovement,
  createPlayerState,
  createTestRoom,
} from '@alaa/shared';
import type { PlayerState, TileGrid } from '@alaa/shared';
import { TextureKeys } from '../assets/manifest';
import { VirtualInputState } from '../input/VirtualInputState';
import { isTouchMode } from '../input/touchMode';
import { InputSystem } from '../systems/InputSystem';
import { PlayerView } from '../views/PlayerView';
import { renderTileGrid } from '../views/RoomRenderer';
import { SceneKeys } from './SceneKeys';
import type { GameOverData } from './GameOverScene';
import type { UISceneData } from './UIScene';

/**
 * Gameplay scene. Logic runs in `fixedUpdate` at LOGIC_HZ on plain state objects;
 * Phaser objects (views) only display that state, interpolated every render frame.
 */
export class GameScene extends Phaser.Scene {
  private readonly loop = new FixedTimestep();
  private readonly ids = new IdGenerator();
  private readonly virtualInput = new VirtualInputState();

  /** All players by id — one in Phase 1, up to 4 in Phase 2. */
  readonly players = new Map<string, PlayerState>();
  private readonly playerViews = new Map<string, PlayerView>();
  private localPlayerId = '';

  private grid!: TileGrid;
  private inputSystem!: InputSystem;
  private alpha = 0;

  constructor() {
    super(SceneKeys.Game);
  }

  /** Logic ticks run since the scene started (read by the HUD). */
  get logicTick(): number {
    return this.loop.tick;
  }

  get localPlayer(): PlayerState | undefined {
    return this.players.get(this.localPlayerId);
  }

  create(): void {
    this.loop.reset();
    this.ids.reset();
    this.players.clear();
    this.playerViews.clear();
    this.virtualInput.reset();

    const rng = new SeededRng(DEFAULT_SEED);
    const room = createTestRoom();
    this.grid = room.grid;
    renderTileGrid(this, this.grid, TextureKeys.TilesLevel1, rng.fork('tiles'));

    const player = createPlayerState(this.ids.next('player'), HERO_ALAA, room.spawnX, room.spawnY);
    this.players.set(player.id, player);
    this.localPlayerId = player.id;
    const view = new PlayerView(this, player, HERO_ALAA, TextureKeys.Alaa);
    this.playerViews.set(player.id, view);

    const worldW = this.grid.cols * this.grid.tileSize;
    const worldH = this.grid.rows * this.grid.tileSize;
    const cam = this.cameras.main;
    cam.setBounds(0, 0, worldW, worldH);
    cam.startFollow(view.sprite, true, CAMERA_LERP, CAMERA_LERP, 0, 8);
    cam.centerOn(player.x, player.y);

    const touchMode = isTouchMode(this.game);
    this.inputSystem = new InputSystem(this, this.virtualInput, touchMode);

    const uiData: UISceneData = { virtualInput: this.virtualInput, touchMode };
    this.scene.launch(SceneKeys.UI, uiData);
    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => this.scene.stop(SceneKeys.UI));

    this.input.keyboard?.on('keydown-ESC', () => this.scene.start(SceneKeys.Menu));
  }

  override update(time: number, delta: number): void {
    this.alpha = this.loop.advance(delta, (dt, tick) => this.fixedUpdate(dt, tick));
    for (const view of this.playerViews.values()) view.render(this.alpha, time);
  }

  /** Ends the run and shows the results screen. */
  endRun(data: GameOverData): void {
    this.scene.start(SceneKeys.GameOver, data);
  }

  /** Deterministic logic step: commands in, state out. */
  private fixedUpdate(dt: number, tick: number): void {
    for (const view of this.playerViews.values()) view.capturePrevious();

    const local = this.localPlayer;
    if (!local) return;
    const cmd = this.inputSystem.sample(tick, local.x, local.y);
    // Phase 2: commands for remote players arrive from the server instead.
    applyPlayerMovement(local, cmd, HERO_ALAA, this.grid, dt);
  }
}
