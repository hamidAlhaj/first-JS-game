import Phaser from 'phaser';
import { DEFAULT_SEED, FixedTimestep, GAME_HEIGHT, GAME_WIDTH, SeededRng, TILE_SIZE } from '@alaa/shared';
import { TextureKeys, TileFrame } from '../assets/manifest';
import { Theme } from '../config/theme';
import { SceneKeys } from './SceneKeys';
import type { GameOverData } from './GameOverScene';

/**
 * Gameplay scene. Rendering runs every frame; game logic runs in `fixedUpdate`
 * at a fixed rate (LOGIC_HZ) regardless of frame rate.
 * Step 1: an empty test room. The hero and systems arrive in later steps.
 */
export class GameScene extends Phaser.Scene {
  private readonly loop = new FixedTimestep();
  private rng = new SeededRng(DEFAULT_SEED);

  constructor() {
    super(SceneKeys.Game);
  }

  /** Logic ticks run since the scene started (read by the HUD). */
  get logicTick(): number {
    return this.loop.tick;
  }

  create(): void {
    this.loop.reset();
    this.rng = new SeededRng(DEFAULT_SEED);
    this.buildTestRoom();

    this.add
      .text(GAME_WIDTH / 2, GAME_HEIGHT / 2, 'GameScene\n(the hero arrives in step 2)\n\nESC = back to menu', {
        fontFamily: Theme.fontFamily,
        fontSize: '10px',
        color: Theme.text,
        align: 'center',
      })
      .setOrigin(0.5)
      .setResolution(4)
      .setAlpha(0.7);

    this.scene.launch(SceneKeys.UI);
    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => this.scene.stop(SceneKeys.UI));

    this.input.keyboard?.on('keydown-ESC', () => this.scene.start(SceneKeys.Menu));
  }

  override update(_time: number, delta: number): void {
    this.loop.advance(delta, (dt, tick) => this.fixedUpdate(dt, tick));
  }

  /** Ends the run and shows the results screen. */
  endRun(data: GameOverData): void {
    this.scene.start(SceneKeys.GameOver, data);
  }

  /** Deterministic logic step. Systems (input, movement, combat, AI...) will be stepped here. */
  private fixedUpdate(_dt: number, _tick: number): void {
    // intentionally empty in step 1
  }

  /** Walls around the screen, floor inside; the seeded RNG picks floor variations. */
  private buildTestRoom(): void {
    const cols = Math.ceil(GAME_WIDTH / TILE_SIZE);
    const rows = Math.ceil(GAME_HEIGHT / TILE_SIZE);
    const data: number[][] = [];
    for (let y = 0; y < rows; y++) {
      const row: number[] = [];
      for (let x = 0; x < cols; x++) {
        const isEdge = x === 0 || y === 0 || x === cols - 1 || y === rows - 1;
        if (isEdge) row.push(TileFrame.Wall);
        else if (y === 1) row.push(TileFrame.WallTop);
        else row.push(this.rng.chance(0.15) ? TileFrame.FloorAlt : TileFrame.Floor);
      }
      data.push(row);
    }
    const map = this.make.tilemap({ data, tileWidth: TILE_SIZE, tileHeight: TILE_SIZE });
    const tiles = map.addTilesetImage(TextureKeys.TilesLevel1, TextureKeys.TilesLevel1, TILE_SIZE, TILE_SIZE, 0, 0);
    if (!tiles) throw new Error(`Tileset missing: ${TextureKeys.TilesLevel1}`);
    map.createLayer(0, tiles, 0, 0);
  }
}
