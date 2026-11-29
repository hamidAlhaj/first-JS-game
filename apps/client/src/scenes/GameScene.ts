import Phaser from 'phaser';
import {
  BulletSystem,
  CAMERA_LERP,
  CombatSystem,
  DEFAULT_SEED,
  ENEMY_BULLET,
  FixedTimestep,
  HERO_ALAA,
  LOGIC_HZ,
  STARTING_LOADOUT,
  SeededRng,
  TRAINING_DUMMY,
  applyPlayerMovement,
  createEnemyState,
  createPlayerState,
  createTestRoom,
  createWorld,
  hasLineOfSight,
  pointInWall,
  spawnBullet,
} from '@alaa/shared';
import type { CombatEvent, EnemyState, PlayerState, World } from '@alaa/shared';
import { TextureKeys } from '../assets/manifest';
import { VirtualInputState } from '../input/VirtualInputState';
import { isTouchMode } from '../input/touchMode';
import { InputSystem } from '../systems/InputSystem';
import { TickScheduler } from '../systems/TickScheduler';
import { BulletViews } from '../views/BulletViews';
import { CombatEffects } from '../views/CombatEffects';
import { EnemyView } from '../views/EnemyView';
import { PlayerView } from '../views/PlayerView';
import { renderTileGrid } from '../views/RoomRenderer';
import { SceneKeys } from './SceneKeys';
import type { GameOverData } from './GameOverScene';
import type { UISceneData } from './UIScene';

/** Logic seconds between the player's death and the Game Over screen. */
const DEATH_SCREEN_DELAY = 1.2;
/** Debug: training dummy respawn delay (logic seconds). */
const DUMMY_RESPAWN_DELAY = 1.5;
/** Debug (F4): enemy bullets fired at the player from this distance. */
const DEBUG_VOLLEY = { distance: 110, count: 5, spreadDeg: 24 } as const;

/**
 * Gameplay scene. Logic runs in `fixedUpdate` at LOGIC_HZ on the plain `World`;
 * Phaser objects (views) only display that state, interpolated every render frame.
 */
export class GameScene extends Phaser.Scene {
  private readonly loop = new FixedTimestep();
  private readonly virtualInput = new VirtualInputState();
  private readonly combat = new CombatSystem();
  private readonly bulletSystem = new BulletSystem();
  private readonly scheduler = new TickScheduler();

  private world!: World;
  private localPlayerId = '';
  private readonly playerViews = new Map<string, PlayerView>();
  private readonly enemyViews = new Map<string, EnemyView>();
  private bulletViews!: BulletViews;
  private effects!: CombatEffects;
  private inputSystem!: InputSystem;
  private kills = 0;
  private ending = false;

  constructor() {
    super(SceneKeys.Game);
  }

  /** Logic ticks run since the scene started (read by the HUD). */
  get logicTick(): number {
    return this.loop.tick;
  }

  get localPlayer(): PlayerState | undefined {
    return this.world.players.get(this.localPlayerId);
  }

  get activeBullets(): number {
    return this.world.bullets.activeCount;
  }

  create(): void {
    this.loop.reset();
    this.scheduler.clear();
    this.virtualInput.reset();
    this.playerViews.clear();
    this.enemyViews.clear();
    this.kills = 0;
    this.ending = false;

    const levelRng = new SeededRng(DEFAULT_SEED);
    const room = createTestRoom();
    this.world = createWorld(room.grid, levelRng.int(0, 0xffffffff));
    renderTileGrid(this, room.grid, TextureKeys.TilesLevel1, levelRng.fork('tiles'));

    const player = createPlayerState(this.world.ids.next('player'), HERO_ALAA, room.spawnX, room.spawnY, STARTING_LOADOUT);
    this.world.players.set(player.id, player);
    this.localPlayerId = player.id;
    const view = new PlayerView(this, player, HERO_ALAA, TextureKeys.Alaa);
    this.playerViews.set(player.id, view);

    this.spawnTrainingDummy(room.spawnX + 96, room.spawnY + 24);

    this.bulletViews = new BulletViews(this, this.world.bullets);
    this.effects = new CombatEffects(this);

    const cam = this.cameras.main;
    cam.setBounds(0, 0, room.grid.cols * room.grid.tileSize, room.grid.rows * room.grid.tileSize);
    cam.startFollow(view.sprite, true, CAMERA_LERP, CAMERA_LERP, 0, 8);
    cam.centerOn(player.x, player.y);

    const touchMode = isTouchMode(this.game);
    this.inputSystem = new InputSystem(this, this.virtualInput, touchMode);

    const uiData: UISceneData = { virtualInput: this.virtualInput, touchMode };
    this.scene.launch(SceneKeys.UI, uiData);
    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => this.scene.stop(SceneKeys.UI));

    this.input.keyboard?.on('keydown-ESC', () => this.scene.start(SceneKeys.Menu));
    if (import.meta.env.DEV) {
      this.input.keyboard?.on('keydown-F4', (e: KeyboardEvent) => {
        e.preventDefault();
        this.debugEnemyVolley();
      });
    }
  }

  override update(time: number, delta: number): void {
    const alpha = this.loop.advance(delta, (dt, tick) => this.fixedUpdate(dt, tick));
    for (const v of this.playerViews.values()) v.render(alpha, time);
    for (const v of this.enemyViews.values()) v.render(alpha, time);
    this.bulletViews.render(alpha);
  }

  /** Ends the run and shows the results screen. */
  endRun(data: GameOverData): void {
    this.scene.start(SceneKeys.GameOver, data);
  }

  /** Deterministic logic step: commands in, state + events out. */
  private fixedUpdate(dt: number, tick: number): void {
    for (const v of this.playerViews.values()) v.capturePrevious();
    for (const v of this.enemyViews.values()) v.capturePrevious();
    this.bulletViews.capturePrevious();

    const local = this.localPlayer;
    if (local) {
      const cmd = this.inputSystem.sample(tick, local.x, local.y);
      // Phase 2: commands for remote players arrive from the server instead.
      applyPlayerMovement(local, cmd, HERO_ALAA, this.world.grid, dt);
      this.combat.updatePlayer(this.world, local, cmd, dt);
    }
    this.bulletSystem.update(this.world, dt);
    this.scheduler.run(tick);

    for (const e of this.world.events) this.onEvent(e);
    this.world.events.length = 0;
  }

  private onEvent(e: CombatEvent): void {
    this.effects.handle(e);
    switch (e.type) {
      case 'shot':
        this.playerViews.get(e.ownerId)?.playRecoil();
        break;
      case 'melee':
        this.playerViews.get(e.ownerId)?.playSwing(e.angle, e.arcDeg);
        break;
      case 'enemyHit':
        this.enemyViews.get(e.targetId)?.flash();
        break;
      case 'enemyKilled':
        this.kills++;
        if (e.typeId === TRAINING_DUMMY.id) this.respawnDummyLater(e.targetId);
        break;
      case 'playerHit':
        this.cameras.main.shake(80, 0.004);
        break;
      case 'playerDied':
        if (e.targetId === this.localPlayerId) this.onLocalPlayerDied();
        break;
      default:
        break;
    }
  }

  private onLocalPlayerDied(): void {
    if (this.ending) return;
    this.ending = true;
    const coins = this.localPlayer?.coins ?? 0;
    this.scheduler.after(this.loop.tick, DEATH_SCREEN_DELAY, () => {
      this.endRun({ victory: false, timeSeconds: this.loop.tick / LOGIC_HZ, kills: this.kills, coins });
    });
  }

  // ---- test-room helpers (replaced by real rooms/enemies in steps 4–5) ----

  private spawnTrainingDummy(x: number, y: number): EnemyState {
    const dummy = createEnemyState(this.world.ids.next('enemy'), TRAINING_DUMMY, x, y);
    this.world.enemies.set(dummy.id, dummy);
    this.enemyViews.set(dummy.id, new EnemyView(this, dummy));
    return dummy;
  }

  private respawnDummyLater(id: string): void {
    this.scheduler.after(this.loop.tick, DUMMY_RESPAWN_DELAY, () => {
      const old = this.world.enemies.get(id);
      if (!old) return;
      this.world.enemies.delete(id);
      this.enemyViews.get(id)?.destroy();
      this.enemyViews.delete(id);
      this.spawnTrainingDummy(old.x, old.y);
    });
  }

  /** Debug (F4): fan of enemy bullets aimed at the player, to test shield, blink and sword cuts. */
  private debugEnemyVolley(): void {
    const p = this.localPlayer;
    if (!p || p.state !== 'alive') return;
    // first of 8 directions (starting at the aim) with open floor and a clear line to the player
    let sx = p.x;
    let sy = p.y;
    for (let i = 0; i < 8; i++) {
      const a = p.aimAngle + (i * Math.PI) / 4;
      const x = p.x + Math.cos(a) * DEBUG_VOLLEY.distance;
      const y = p.y + Math.sin(a) * DEBUG_VOLLEY.distance;
      if (!pointInWall(this.world.grid, x, y) && hasLineOfSight(this.world.grid, x, y, p.x, p.y)) {
        sx = x;
        sy = y;
        break;
      }
    }
    if (sx === p.x && sy === p.y) return;
    const toPlayer = Math.atan2(p.y - sy, p.x - sx);
    const step = (DEBUG_VOLLEY.spreadDeg * Math.PI) / 180 / (DEBUG_VOLLEY.count - 1);
    for (let i = 0; i < DEBUG_VOLLEY.count; i++) {
      spawnBullet(this.world, {
        team: 'enemy',
        ownerId: 'debug',
        x: sx,
        y: sy,
        angle: toPlayer - (step * (DEBUG_VOLLEY.count - 1)) / 2 + step * i,
        speed: ENEMY_BULLET.speed,
        damage: ENEMY_BULLET.damage,
        radius: ENEMY_BULLET.radius,
        lifetime: ENEMY_BULLET.lifetime,
      });
    }
  }
}
