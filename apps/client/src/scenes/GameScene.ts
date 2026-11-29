import Phaser from 'phaser';
import {
  BOSS,
  BulletSystem,
  CAMERA_LERP,
  DungeonGenerator,
  ENEMY_BULLET,
  ENEMY_ROSTER,
  EnemyAISystem,
  FixedTimestep,
  HERO_ALAA,
  LEVEL_COUNT,
  LOGIC_HZ,
  JUICE,
  LootSystem,
  PlayerController,
  SURGE_FX,
  RoomController,
  STARTING_LOADOUT,
  SeededRng,
  boxHitsWall,
  createDungeonWorld,
  createPlayerState,
  getEnemy,
  getSkill,
  getLevel,
  hasLineOfSight,
  pointInWall,
  roomCenterPx,
  spawnBullet,
  spawnEnemy,
  TileType,
  tileAtPx,
} from '@alaa/shared';
import type { CombatEvent, Dungeon, LevelConfig, PlayerState, RoomData, RoomState, World } from '@alaa/shared';
import { TextureKeys } from '../assets/manifest';
import { AudioSystem } from '../audio/AudioSystem';
import { SoundDirector } from '../audio/SoundDirector';
import { GameEvents } from '../config/gameEvents';
import { LEVEL_BACKGROUNDS, LEVEL_TILESETS } from '../config/levelArt';
import { randomSeed, readRunParams } from '../config/runParams';
import { VirtualInputState } from '../input/VirtualInputState';
import { SaveManager } from '../save/SaveManager';
import { formatTime } from '../ui/format';
import { isTouchMode } from '../input/touchMode';
import { InputSystem } from '../systems/InputSystem';
import { TickScheduler } from '../systems/TickScheduler';
import { BulletViews } from '../views/BulletViews';
import { CombatEffects } from '../views/CombatEffects';
import { BossView } from '../views/BossView';
import { EnemyView } from '../views/EnemyView';
import type { EnemyLikeView } from '../views/EnemyLikeView';
import { Particles } from '../views/Particles';
import { PickupViews } from '../views/PickupViews';
import { PlayerView } from '../views/PlayerView';
import { PropViews } from '../views/PropViews';
import { SkillEffects } from '../views/SkillEffects';
import { TileGridRenderer } from '../views/RoomRenderer';
import { SceneKeys } from './SceneKeys';
import type { GameOverData } from './GameOverScene';
import type { UISceneData } from './UIScene';
import type { PauseSceneData } from './PauseScene';

/** Logic seconds between the player's death and the Game Over screen. */
const DEATH_SCREEN_DELAY = 1.2;
/** Logic seconds of fade-out after stepping into the portal. */
const PORTAL_DELAY = 0.6;
/** Debug (F4): enemy bullets fired at the player from this distance. */
const DEBUG_VOLLEY = { distance: 110, count: 5, spreadDeg: 24 } as const;
/** Debug (F1): spawn distances tried around the player, px. */
const DEBUG_SPAWN_DISTANCES = [80, 64, 100, 48] as const;

/** Player progress carried from one level to the next within a run. */
export interface RunCarry {
  hp: number;
  shield: number;
  energy: number;
  coins: number;
  weapons: string[];
  activeSlot: number;
  kills: number;
  timeSeconds: number;
}

export interface GameSceneData {
  level?: number;
  /** Level this run started on (Restart/Retry go back here). */
  startLevel?: number;
  runSeed?: string;
  carry?: RunCarry;
  /** Levels cleared with a new best time so far in this run. */
  newBests?: number[];
  /** Shown under the level banner (e.g. "Level 1 best 2:31"). */
  notice?: string;
  /** Debug (F2): jump to the boss room right after the level is built. */
  debugToBoss?: boolean;
}

/** What the HUD needs to draw the minimap. */
export interface MinimapSource {
  dungeon: Dungeon;
  rooms: ReadonlyMap<string, RoomState>;
  currentRoomId: string | null;
}

/**
 * Gameplay scene. Logic runs in `fixedUpdate` at LOGIC_HZ on the plain `World`;
 * Phaser objects (views) only display that state, interpolated every render frame.
 */
export class GameScene extends Phaser.Scene {
  private readonly loop = new FixedTimestep();
  private readonly virtualInput = new VirtualInputState();
  private readonly playerController = new PlayerController();
  private readonly bulletSystem = new BulletSystem();
  private readonly enemyAI = new EnemyAISystem();
  private readonly loot = new LootSystem();
  private readonly roomController = new RoomController();
  private readonly scheduler = new TickScheduler();

  private world!: World;
  private level!: LevelConfig;
  private runSeed = '';
  private localPlayerId = '';
  private readonly playerViews = new Map<string, PlayerView>();
  private readonly enemyViews = new Map<string, EnemyLikeView>();
  private readonly freeEnemyViews: EnemyView[] = [];
  private tiles!: TileGridRenderer;
  private bulletViews!: BulletViews;
  private pickupViews!: PickupViews;
  private propViews!: PropViews;
  private effects!: CombatEffects;
  private skillEffects!: SkillEffects;
  private particles!: Particles;
  private sounds!: SoundDirector;
  /** Game feel: real time (ms) until which the action is frozen (sword hit-stop). */
  private hitStopUntil = 0;
  private meleeThisTick = false;
  /** Last frame's simulation time, for the F3 overlay. */
  readonly perf = { logicMs: 0 };
  private footDistance = 0;
  private lastFoot = { x: 0, y: 0 };
  private inputSystem!: InputSystem;
  private kills = 0;
  /** Run time carried from earlier levels, s. */
  private timeOffset = 0;
  private ending = false;
  private debugSpawnIndex = 0;
  private currentRoomId: string | null = null;
  private initData: GameSceneData = {};
  private startLevel = 1;
  private newBests: number[] = [];
  private paused = false;

  constructor() {
    super(SceneKeys.Game);
  }

  init(data: GameSceneData): void {
    this.initData = data ?? {};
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

  get enemyCount(): number {
    return this.world.enemies.size;
  }

  get levelConfig(): LevelConfig {
    return this.level;
  }

  get minimapSource(): MinimapSource | null {
    const d = this.world.dungeon;
    return d ? { dungeon: d, rooms: this.world.rooms, currentRoomId: this.currentRoomId } : null;
  }

  create(): void {
    this.loop.reset();
    this.scheduler.clear();
    this.virtualInput.reset();
    this.playerViews.clear();
    this.enemyViews.clear();
    this.freeEnemyViews.length = 0;
    this.ending = false;
    this.debugSpawnIndex = 0;
    this.currentRoomId = null;

    const params = readRunParams();
    const carry = this.initData.carry;
    this.level = getLevel(this.initData.level ?? params.level ?? 1);
    this.startLevel = this.initData.startLevel ?? this.level.number;
    this.newBests = [...(this.initData.newBests ?? [])];
    this.paused = false;
    this.cameras.main.setBackgroundColor(LEVEL_BACKGROUNDS[this.level.number]);
    this.runSeed = this.initData.runSeed ?? params.seed ?? randomSeed();
    this.kills = carry?.kills ?? 0;
    this.timeOffset = carry?.timeSeconds ?? 0;

    // --- world: same seed + level → same dungeon everywhere
    const dungeon = new DungeonGenerator().generate(this.runSeed, this.level.number);
    this.world = createDungeonWorld(dungeon, `${this.runSeed}#play${this.level.number}`);
    this.tiles = new TileGridRenderer(this, dungeon.grid, LEVEL_TILESETS[this.level.number], new SeededRng(`${this.runSeed}#tiles`));

    const start = dungeon.rooms.find((r) => r.id === dungeon.startRoomId);
    const spawn = start ? roomCenterPx(start, dungeon.grid.tileSize) : { x: 0, y: 0 };
    const player = createPlayerState(this.world.ids.next('player'), HERO_ALAA, spawn.x, spawn.y, carry?.weapons ?? STARTING_LOADOUT);
    if (carry) {
      player.hp = carry.hp;
      player.shield = carry.shield;
      player.energy = carry.energy;
      player.coins = carry.coins;
      player.activeSlot = carry.activeSlot;
    }
    this.world.players.set(player.id, player);
    this.localPlayerId = player.id;
    const view = new PlayerView(this, player, HERO_ALAA, TextureKeys.Alaa);
    this.playerViews.set(player.id, view);

    this.propViews = new PropViews(this, this.world.chests, () => this.world.portal);
    this.bulletViews = new BulletViews(this, this.world.bullets);
    this.pickupViews = new PickupViews(this, this.world.pickups);
    this.effects = new CombatEffects(this);
    this.particles = new Particles(this);
    this.sounds = new SoundDirector(() => this.localPlayer);
    this.hitStopUntil = 0;
    this.lastFoot = { x: player.x, y: player.y };
    AudioSystem.playMusic(`level${this.level.number}` as 'level1' | 'level2' | 'level3');
    this.skillEffects = new SkillEffects(this);

    const cam = this.cameras.main;
    const ts = dungeon.grid.tileSize;
    cam.setBounds(0, 0, dungeon.grid.cols * ts, dungeon.grid.rows * ts);
    cam.startFollow(view.sprite, true, CAMERA_LERP, CAMERA_LERP, 0, 8);
    cam.centerOn(player.x, player.y);
    cam.fadeIn(300);

    const touchMode = isTouchMode(this.game);
    this.inputSystem = new InputSystem(this, this.virtualInput, touchMode);

    const uiData: UISceneData = { virtualInput: this.virtualInput, touchMode };
    this.scene.launch(SceneKeys.UI, uiData);
    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => this.scene.stop(SceneKeys.UI));
    // UIScene listens once it has been created (next frame)
    this.time.delayedCall(50, () =>
      this.game.events.emit(
        GameEvents.Banner,
        `Level ${this.level.number}: ${this.level.name}`,
        this.initData.notice ?? this.level.difficulty,
      ),
    );

    if (this.initData.debugToBoss) this.debugToBoss();
    this.input.keyboard?.on('keydown-ESC', () => this.pauseGame());
    this.input.keyboard?.on('keydown-P', () => this.pauseGame());
    this.game.events.on(GameEvents.PauseRequest, this.pauseGame, this);
    // pause automatically when the tab/app loses focus (phone call, app switch)
    this.game.events.on(Phaser.Core.Events.BLUR, this.pauseGame, this);
    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => {
      this.game.events.off(GameEvents.PauseRequest, this.pauseGame, this);
      this.game.events.off(Phaser.Core.Events.BLUR, this.pauseGame, this);
    });
    if (import.meta.env.DEV) this.bindDebugKeys();
  }

  override update(time: number, delta: number): void {
    // hit-stop: the action freezes for a few frames (rendering keeps going)
    const frozen = performance.now() < this.hitStopUntil;
    const step = frozen ? 0 : delta;
    const t0 = performance.now();
    const alpha = this.loop.advance(step, (dt, tick) => this.fixedUpdate(dt, tick));
    this.perf.logicMs = performance.now() - t0;
    this.particles.update(step / 1000);
    this.footsteps();
    for (const v of this.playerViews.values()) v.render(alpha, time);
    for (const v of this.enemyViews.values()) v.render(alpha, time);
    this.bulletViews.render(alpha);
    this.pickupViews.render(time);
    this.propViews.render(time);
    this.skillEffects.render(time);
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
      const x0 = local.x;
      const y0 = local.y;
      const wasDashing = local.skillTimer > 0;
      // Phase 2: commands for remote players arrive from the server instead.
      this.playerController.step(this.world, local, cmd, dt);
      if (wasDashing || local.skillTimer > 0) this.dashTrail(local, x0, y0, tick);
    }
    this.roomController.update(this.world, dt);
    this.enemyAI.update(this.world, dt);
    this.bulletSystem.update(this.world, dt);
    this.loot.update(this.world, dt);
    this.scheduler.run(tick);
    if (local) this.currentRoomId = this.roomController.roomAt(this.world, local.x, local.y)?.id ?? null;

    this.meleeThisTick = false;
    this.sounds.swordHitThisTick = false;
    for (const e of this.world.events) {
      this.onEvent(e);
      this.sounds.handle(e);
    }
    this.world.events.length = 0;
    this.syncEnemyViews();
  }

  private onEvent(e: CombatEvent): void {
    this.effects.handle(e);
    switch (e.type) {
      case 'shot':
        this.playerViews.get(e.ownerId)?.playRecoil();
        break;
      case 'melee':
        this.playerViews.get(e.ownerId)?.playSwing(e.angle, e.arcDeg);
        this.meleeThisTick = e.ownerId === this.localPlayerId;
        break;
      case 'enemyHit':
        this.enemyViews.get(e.targetId)?.flash();
        this.particles.burst(e.x, e.y, { count: 4, color: 0xffffff, speed: [40, 90], life: [0.12, 0.25], angle: e.angle, spread: 1.4, z: 8 });
        if (this.meleeThisTick) {
          // sword connected: freeze a moment + tiny shake (sold as weight)
          this.sounds.swordHitThisTick = true;
          this.hitStop(JUICE.hitStopMs);
          this.cameras.main.shake(JUICE.shakeSwordHit[0], JUICE.shakeSwordHit[1]);
        }
        break;
      case 'bulletWall':
        this.particles.burst(e.x, e.y, { count: 3, color: 0xd9d0c0, speed: [20, 50], life: [0.15, 0.3], z: 6, lift: [20, 50], fade: false });
        break;
      case 'bulletCut':
        this.particles.burst(e.x, e.y, { count: 5, color: 0xffd54a, speed: [40, 100], life: [0.15, 0.3], z: 7 });
        break;
      case 'enemyAttack':
        this.enemyViews.get(e.enemyId)?.squash();
        break;
      case 'enemyEnraged':
        this.enemyViews.get(e.enemyId)?.enrage();
        this.cameras.main.shake(120, 0.003);
        break;
      case 'enemyKilled': {
        this.kills++;
        const view = this.enemyViews.get(e.targetId);
        if (view) this.effects.deathPop({ ...view.snapshot, elite: e.elite });
        this.particles.burst(e.x, e.y, { count: 10, color: e.elite ? 0xff9c9c : 0x8a8f98, speed: [30, 90], life: [0.3, 0.6], z: 6, lift: [40, 90], fade: false, size: 2 });
        if (this.meleeThisTick) this.hitStop(JUICE.hitStopKillMs);
        if (e.elite) this.cameras.main.shake(JUICE.shakeEliteKill[0], JUICE.shakeEliteKill[1]);
        break;
      }
      case 'playerHit':
        if (e.hpDamage > 0) this.cameras.main.shake(JUICE.shakeHurt[0], JUICE.shakeHurt[1]);
        else this.cameras.main.shake(JUICE.shakeShield[0], JUICE.shakeShield[1]);
        this.particles.burst(e.x, e.y, { count: 6, color: e.hpDamage > 0 ? 0xe63946 : 0xc8d0dc, speed: [40, 80], life: [0.2, 0.4], z: 10 });
        break;
      case 'playerDied':
        if (e.targetId === this.localPlayerId) this.onLocalPlayerDied();
        break;
      case 'roomLocked':
        this.refreshDoors(e.roomId);
        this.cameras.main.shake(100, 0.003);
        break;
      case 'waveStarted':
        this.game.events.emit(GameEvents.Banner, `Wave ${e.wave}/${e.waves}`);
        break;
      case 'roomCleared':
        this.refreshDoors(e.roomId);
        this.game.events.emit(GameEvents.Banner, 'Room cleared', '', '#9be37b');
        break;
      case 'chestOpened':
        this.game.events.emit(GameEvents.Banner, 'Chest opened', chestText(e.content));
        break;
      case 'portalEntered':
        this.onPortal();
        break;
      case 'bossIntro':
        this.bossIntro(e.x, e.y);
        break;
      case 'bossPhase':
        this.enemyViews.get(e.enemyId)?.enrage();
        this.cameras.main.shake(300, 0.006);
        this.game.events.emit(GameEvents.Banner, `${BOSS.name} is enraged!`, 'it moves faster and fights harder', '#ff5a5a');
        break;
      case 'bossAttack':
        if (e.stage === 'release' && e.attack === 'slam') {
          this.enemyViews.get(e.enemyId)?.squash();
          const b = this.world.enemies.get(e.enemyId)?.boss;
          if (b) this.effects.slamDust(b.targetX, b.targetY, BOSS.chainSlam.radius);
          this.cameras.main.shake(160, 0.008);
        } else if (e.stage === 'wall') {
          this.cameras.main.shake(220, 0.01);
        }
        break;
      case 'bossDefeated':
        this.effects.explosion(e.x, e.y - 16);
        this.cameras.main.shake(500, 0.012);
        this.cameras.main.flash(250, 255, 255, 255);
        this.game.events.emit(GameEvents.Banner, `${BOSS.name} defeated!`, 'step into the portal', '#ffd54a');
        break;
      case 'skillStarted':
        this.cameras.main.shake(60, 0.002);
        break;
      case 'chainLightning':
        this.skillEffects.addChain(e.points);
        if (e.targetIds.length > 0) this.cameras.main.shake(120, 0.004);
        break;
      default:
        break;
    }
  }

  /** Freeze the action for `ms` (keeps the longest pending freeze). */
  private hitStop(ms: number): void {
    this.hitStopUntil = Math.max(this.hitStopUntil, performance.now() + ms);
  }

  /** Dust puffs under the feet while walking (white snow on ice, embers on lava). */
  private footsteps(): void {
    const p = this.localPlayer;
    if (!p || p.state !== 'alive') return;
    this.footDistance += Math.hypot(p.x - this.lastFoot.x, p.y - this.lastFoot.y);
    this.lastFoot = { x: p.x, y: p.y };
    if (this.footDistance < JUICE.footstepEveryPx || p.skillTimer > 0) return;
    this.footDistance = 0;
    const tile = tileAtPx(this.world.grid, p.x, p.y);
    const color = tile === TileType.Ice ? 0xeaf6ff : tile === TileType.Lava ? 0xff8a2a : 0x9a958a;
    this.particles.burst(p.x, p.y + 4, { count: 2, color, speed: [8, 20], life: [0.25, 0.4], lift: [8, 16], fade: true });
  }

  get pickupCount(): number {
    return this.world.pickups.size;
  }

  get bulletPoolSize(): number {
    return this.world.bullets.items.length;
  }

  /** Objects in the game scene's display list (performance overlay). */
  get displayObjectCount(): number {
    return this.children.length;
  }

  /** Particles in use / capacity (performance overlay). */
  get particleStats(): { active: number; capacity: number } {
    return { active: this.particles.activeCount, capacity: this.particles.capacity };
  }

  /** Boss health for the HUD bar (null when no boss is in the world). */
  get bossInfo(): { hp: number; maxHp: number; phase: 1 | 2; appear: number } | null {
    for (const e of this.world.enemies.values()) {
      if (!e.boss || e.state === 'dead') continue;
      const appear = e.state === 'spawning' ? 1 - e.spawnTimer / BOSS.introTime : 1;
      return { hp: e.hp, maxHp: e.maxHp, phase: e.boss.phase, appear };
    }
    return null;
  }

  /** Boss intro: pan the camera to Gravemaw, show the name, pan back to the player. */
  private bossIntro(x: number, y: number): void {
    const cam = this.cameras.main;
    const view = this.playerViews.get(this.localPlayerId);
    cam.stopFollow();
    cam.pan(x, y - 10, 500, 'Sine.easeInOut');
    this.game.events.emit(GameEvents.Banner, BOSS.name.toUpperCase(), BOSS.title, '#ff5a5a');
    this.time.delayedCall(1400, () => {
      const p = this.localPlayer;
      if (!p || !view) return;
      cam.pan(p.x, p.y - 8, 450, 'Sine.easeInOut', false, (_c: Phaser.Cameras.Scene2D.Camera, progress: number) => {
        if (progress >= 1) cam.startFollow(view.sprite, true, CAMERA_LERP, CAMERA_LERP, 0, 8);
      });
    });
  }

  /** Skill cooldown for the HUD: seconds left and the full cooldown. */
  get skillCooldown(): { left: number; total: number } {
    const p = this.localPlayer;
    const total = getSkill(p?.skillId)?.cooldown ?? 1;
    return { left: p?.skillCooldown ?? 0, total };
  }

  /** Golden Surge trail for one logic step of the dash, plus an afterimage every few ticks. */
  private dashTrail(p: PlayerState, x0: number, y0: number, tick: number): void {
    this.skillEffects.addTrail(x0, y0, p.x, p.y);
    const view = this.playerViews.get(p.id);
    if (view && tick % SURGE_FX.ghostEveryTicks === 0) this.skillEffects.addGhost(view.sprite);
  }

  private refreshDoors(roomId: string): void {
    const room: RoomData | undefined = this.world.dungeon?.rooms.find((r) => r.id === roomId);
    if (!room) return;
    this.tiles.refresh(room.doors.flatMap((d) => d.tiles));
  }

  /** Create views for new enemies, release views of removed ones (normal enemy views are pooled). */
  private syncEnemyViews(): void {
    for (const [id, view] of this.enemyViews) {
      if (this.world.enemies.has(id)) continue;
      if (view instanceof EnemyView) {
        view.release();
        this.freeEnemyViews.push(view);
      } else {
        view.destroy();
      }
      this.enemyViews.delete(id);
    }
    for (const enemy of this.world.enemies.values()) {
      if (this.enemyViews.has(enemy.id)) continue;
      let view: EnemyLikeView;
      if (enemy.typeId === BOSS.id) view = new BossView(this, enemy, this.world.grid);
      else view = this.freeEnemyViews.pop()?.bind(enemy) ?? new EnemyView(this, enemy, this.world.grid);
      this.enemyViews.set(enemy.id, view);
    }
  }

  private get runTime(): number {
    return this.timeOffset + this.loop.tick / LOGIC_HZ;
  }

  /** Views alive / pooled (performance overlay). */
  get enemyViewStats(): { active: number; pooled: number } {
    return { active: this.enemyViews.size, pooled: this.freeEnemyViews.length };
  }

  private onLocalPlayerDied(): void {
    if (this.ending) return;
    this.ending = true;
    const coins = this.localPlayer?.coins ?? 0;
    SaveManager.addCoins(coins);
    this.scheduler.after(this.loop.tick, DEATH_SCREEN_DELAY, () => {
      this.endRun(this.result(false, coins));
    });
  }

  /** Portal: next level of the run (carrying the player's state), or victory after the last level. */
  private onPortal(): void {
    if (this.ending) return;
    this.ending = true;
    this.cameras.main.fadeOut(PORTAL_DELAY * 1000, 20, 10, 40);
    const levelTime = this.loop.tick / LOGIC_HZ;
    const isBest = SaveManager.completeLevel(this.level.number, levelTime);
    if (isBest) this.newBests.push(this.level.number);
    this.scheduler.after(this.loop.tick, PORTAL_DELAY, () => {
      const p = this.localPlayer;
      if (!p) return;
      if (this.level.number >= LEVEL_COUNT) {
        SaveManager.addCoins(p.coins);
        this.endRun(this.result(true, p.coins));
        return;
      }
      const next: GameSceneData = {
        level: this.level.number + 1,
        startLevel: this.startLevel,
        newBests: this.newBests,
        notice: `Level ${this.level.number} cleared in ${formatTime(levelTime)}${isBest ? ' (new best!)' : ''}`,
        runSeed: this.runSeed,
        carry: {
          hp: p.hp,
          shield: p.maxShield, // shield refills between levels
          energy: p.energy,
          coins: p.coins,
          weapons: [...p.weapons],
          activeSlot: p.activeSlot,
          kills: this.kills,
          timeSeconds: this.runTime,
        },
      };
      this.scene.restart(next);
    });
  }

  private result(victory: boolean, coins: number): GameOverData {
    return {
      victory,
      timeSeconds: this.runTime,
      kills: this.kills,
      coins,
      levelReached: this.level.number,
      startLevel: this.startLevel,
      newBests: this.newBests,
    };
  }

  // ---- pause ----

  /** Freeze the game and show Resume / Restart / Quit. */
  pauseGame(): void {
    if (this.paused || this.ending || !this.scene.isActive()) return;
    this.paused = true;
    this.scene.pause();
    this.scene.pause(SceneKeys.UI);
    const data: PauseSceneData = {
      onResume: () => this.resumeGame(),
      onRestart: () => {
        AudioSystem.duck(false);
        this.scene.stop(SceneKeys.Pause);
        const fresh: GameSceneData = { level: this.startLevel, startLevel: this.startLevel };
        this.scene.start(SceneKeys.Game, fresh);
      },
      onQuit: () => {
        AudioSystem.duck(false);
        SaveManager.addCoins(this.localPlayer?.coins ?? 0);
        this.scene.stop(SceneKeys.Pause);
        this.scene.stop(SceneKeys.UI);
        this.scene.start(SceneKeys.Menu);
      },
    };
    AudioSystem.duck(true);
    this.scene.launch(SceneKeys.Pause, data);
    this.scene.bringToTop(SceneKeys.Pause);
  }

  private resumeGame(): void {
    AudioSystem.duck(false);
    this.scene.stop(SceneKeys.Pause);
    this.scene.resume(SceneKeys.UI);
    this.scene.resume();
    this.virtualInput.reset(); // no stuck joystick / buttons from before the pause
    this.input.keyboard?.resetKeys();
    this.paused = false;
  }

  // ---- debug tools (dev builds only) ----

  private bindDebugKeys(): void {
    this.input.keyboard?.on('keydown-F1', (e: KeyboardEvent) => {
      e.preventDefault();
      if (e.shiftKey) this.debugSpawnAll();
      else this.debugSpawnNext(e.altKey);
    });
    this.input.keyboard?.on('keydown-F2', (e: KeyboardEvent) => {
      e.preventDefault();
      this.debugToBoss();
    });
    this.input.keyboard?.on('keydown-F4', (e: KeyboardEvent) => {
      e.preventDefault();
      this.debugEnemyVolley();
    });
  }

  /** F2: go to the boss room (switching to level 3 first if needed). */
  debugToBoss(): void {
    const p = this.localPlayer;
    if (!p) return;
    if (this.level.number !== 3) {
      const data: GameSceneData = {
        level: 3,
        startLevel: this.startLevel,
        runSeed: this.runSeed,
        newBests: this.newBests,
        debugToBoss: true,
        carry: {
          hp: p.hp,
          shield: p.shield,
          energy: p.energy,
          coins: p.coins,
          weapons: [...p.weapons],
          activeSlot: p.activeSlot,
          kills: this.kills,
          timeSeconds: this.runTime,
        },
      };
      this.scene.restart(data);
      return;
    }
    const d = this.world.dungeon;
    const room = d?.rooms.find((r) => r.type === 'boss');
    if (!d || !room) return;
    for (const st of this.world.rooms.values()) st.visited = true;
    // stand just inside the boss room's door, so walking one step triggers the fight
    const door = room.doors[0];
    const tile = door?.tiles[Math.floor(door.tiles.length / 2)];
    const ts = d.grid.tileSize;
    if (!door || !tile) return;
    const inward: Record<typeof door.dir, readonly [number, number]> = { n: [0, 1], s: [0, -1], e: [-1, 0], w: [1, 0] };
    const [ix, iy] = inward[door.dir];
    p.x = (tile[0] + ix * 2 + 0.5) * ts;
    p.y = (tile[1] + iy * 2 + 0.5) * ts;
    this.game.events.emit(GameEvents.DebugToast, 'F2: boss room');
  }

  /** F1: spawn the next of the 7 enemy types near the player (Alt+F1: as an elite). */
  debugSpawnNext(elite = false): void {
    const slot = this.debugSpawnIndex % ENEMY_ROSTER.length;
    const typeId = ENEMY_ROSTER[slot];
    this.debugSpawnIndex++;
    if (!typeId) return;
    const spot = this.findSpawnSpot(typeId, this.debugSpawnIndex);
    if (!spot) return;
    spawnEnemy(this.world, typeId, spot.x, spot.y, { elite });
    const name = getEnemy(typeId)?.name ?? typeId;
    this.game.events.emit(GameEvents.DebugToast, `F1: ${elite ? 'Elite ' : ''}${name} (${slot + 1}/${ENEMY_ROSTER.length})`);
  }

  /** Shift+F1: one of each of the 7 types in a ring around the player. */
  debugSpawnAll(): void {
    ENEMY_ROSTER.forEach((typeId, i) => {
      const spot = this.findSpawnSpot(typeId, i);
      if (spot) spawnEnemy(this.world, typeId, spot.x, spot.y);
    });
    this.game.events.emit(GameEvents.DebugToast, `F1: all ${ENEMY_ROSTER.length} enemy types`);
  }

  /** A floor spot near the player with room for the enemy and a clear line to the player. */
  private findSpawnSpot(typeId: string, seedIndex: number): { x: number; y: number } | null {
    const p = this.localPlayer;
    const r = getEnemy(typeId)?.radius ?? 6;
    if (!p) return null;
    for (const dist of DEBUG_SPAWN_DISTANCES) {
      for (let k = 0; k < 8; k++) {
        const a = ((seedIndex * 3 + k) % 8) * (Math.PI / 4);
        const x = p.x + Math.cos(a) * dist;
        const y = p.y + Math.sin(a) * dist;
        if (!boxHitsWall(this.world.grid, x, y, r, r) && hasLineOfSight(this.world.grid, x, y, p.x, p.y)) return { x, y };
      }
    }
    return null;
  }

  /** F4: fan of enemy bullets aimed at the player, to test shield, blink and sword cuts. */
  debugEnemyVolley(): void {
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
        kind: 'enemy',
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

function chestText(content: string): string {
  if (content === 'potion') return 'a potion';
  if (content === 'coins') return 'a pile of coins';
  return 'energy orbs';
}
