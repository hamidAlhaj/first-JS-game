import Phaser from 'phaser';
import {
  BOSS,
  getBossProfile,
  CAMERA_LERP,
  DungeonGenerator,
  FixedTimestep,
  HERO_ALAA,
  ACOLYTE,
  ASHFANG,
  CINDER_DROP,
  APE,
  BOSS_LAST_WORDS,
  applyUpgrades,
  ACHIEVEMENT_FOLLOWER,
  PYRAMID_STORY,
  STORY_UI,
  getEnemy,
  nextPlayableLevel,
  LOGIC_HZ,
  JUICE,
  RUN_FLOW,
  SURGE_FX,
  Simulation,
  STARTING_LOADOUT,
  SeededRng,
  createDungeonWorld,
  createPlayerState,
  getSkill,
  getLevel,
  roomCenterPx,
  TileType,
  tileAtPx,
} from '@alaa/shared';
import type { TiledMap, BossProfile, CombatEvent, InputCommand, Dungeon, LevelConfig, PlayerState, RoomData, RoomState, StoryLine, World } from '@alaa/shared';
import { AudioSystem } from '../audio/AudioSystem';
import { SoundDirector } from '../audio/SoundDirector';
import { GameEvents } from '../config/gameEvents';
import { RENDER_SCALE } from '../config/display';
import { levelBackground, levelMusic, levelTileset } from '../config/levelArt';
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
import { AcolyteView } from '../views/AcolyteView';
import { ApeView } from '../views/ApeView';
import { AshfangView } from '../views/AshfangView';
import { AmistabView } from '../views/AmistabView';
import { PharaohView, GOD_SIZE } from '../views/PharaohView';
import { MarksView } from '../views/MarksView';
import { Darkness } from '../views/Darkness';
import { PuppetRigView } from '../rig/PuppetRigView';
import type { CreditsSceneData } from './CreditsScene';
import { EnemyView } from '../views/EnemyView';
import type { EnemyLikeView } from '../views/EnemyLikeView';
import { Particles } from '../views/Particles';
import { PickupViews } from '../views/PickupViews';
import { PlayerView } from '../views/PlayerView';
import { PropViews } from '../views/PropViews';
import { SkillEffects } from '../views/SkillEffects';
import { TileGridRenderer } from '../views/RoomRenderer';
import { DebugTools } from '../debug/DebugTools';
import { SceneKeys } from './SceneKeys';
import type { DialogueSceneData } from './DialogueScene';
import type { GameOverData } from './GameOverScene';
import type { UISceneData } from './UIScene';
import type { PauseSceneData } from './PauseScene';


/** Player progress carried from one level to the next within a run. */
export interface RunCarry {
  hp: number;
  shield: number;
  ammo: number;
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
/** The Cinder Drop's blast effect is as big as its real damage radius. */
const CINDER_BLAST_RADIUS = CINDER_DROP.ai.behaviour === 'bomber' ? CINDER_DROP.ai.radius : 30;

export class GameScene extends Phaser.Scene {
  private readonly loop = new FixedTimestep();
  private readonly virtualInput = new VirtualInputState();
  private readonly simulation = new Simulation();
  private readonly commands = new Map<string, InputCommand>();
  /** Dev-only cheats (F1 spawner, F4 volley). */
  readonly debug = new DebugTools(
    () => this.world,
    () => this.localPlayer,
    (msg) => this.game.events.emit(GameEvents.DebugToast, msg),
  );
  private readonly scheduler = new TickScheduler();

  private world!: World;
  private level!: LevelConfig;
  private runSeed = '';
  private localPlayerId = '';
  private readonly playerViews = new Map<string, PlayerView>();
  private readonly enemyViews = new Map<string, EnemyLikeView>();
  /** Views of enemies that left the world, finishing their death clip. */
  private readonly dyingViews: EnemyLikeView[] = [];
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
  /** A story dialogue is open (the game is paused under it). */
  private inDialogue = false;
  private currentRoomId: string | null = null;
  private initData: GameSceneData = {};
  private startLevel = 1;
  private newBests: number[] = [];
  private paused = false;
  private marksView!: MarksView;
  private darkness!: Darkness;
  /** Room darkness of the room the player is in (pyramid levels 12–15). */
  private roomDark = 0;
  /** Level 11 throne cutscene: the charging crowd of warriors and gods. */
  private crowd: { puppet: PuppetRigView; pos: { x: number; y: number } }[] = [];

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
    for (const v of this.dyingViews) v.destroy();
    this.dyingViews.length = 0;
    this.ending = false;
    this.currentRoomId = null;

    const params = readRunParams();
    const carry = this.initData.carry;
    this.level = getLevel(this.initData.level ?? params.level ?? 1);
    this.startLevel = this.initData.startLevel ?? this.level.number;
    this.newBests = [...(this.initData.newBests ?? [])];
    this.paused = false;
    this.cameras.main.setBackgroundColor(levelBackground(this.level.number));
    this.runSeed = this.initData.runSeed ?? params.seed ?? randomSeed();
    this.kills = carry?.kills ?? 0;
    this.timeOffset = carry?.timeSeconds ?? 0;

    // --- world: same seed + level → same dungeon everywhere
    const dungeon = new DungeonGenerator().generate(this.runSeed, this.level.number, handMap(this.level.number), (err) => {
      console.warn(`level ${this.level.number}: hand-drawn map not usable, using a generated one —`, err.message);
      this.time.delayedCall(100, () => this.game.events.emit(GameEvents.DebugToast, `map error: ${err.message}`));
    });
    this.world = createDungeonWorld(dungeon, `${this.runSeed}#play${this.level.number}`);
    this.tiles = new TileGridRenderer(this, dungeon.grid, levelTileset(this.level.number), new SeededRng(`${this.runSeed}#tiles`), this.level.biome === 'pyramid');
    this.marksView = new MarksView(this);
    this.darkness = new Darkness(this);
    this.roomDark = this.level.darkness;
    this.crowd = [];

    const start = dungeon.rooms.find((r) => r.id === dungeon.startRoomId);
    const spawn = start ? roomCenterPx(start, dungeon.grid.tileSize) : { x: 0, y: 0 };
    const player = createPlayerState(this.world.ids.next('player'), HERO_ALAA, spawn.x, spawn.y, carry?.weapons ?? STARTING_LOADOUT);
    // shop upgrades (bigger maxima, the Scatter Gun), then what the run carried over
    applyUpgrades(player, SaveManager.get().upgrades);
    if (carry) {
      player.hp = Math.min(player.maxHp, carry.hp);
      player.shield = Math.min(player.maxShield, carry.shield);
      player.ammo = Math.min(player.maxAmmo, carry.ammo);
      player.coins = carry.coins;
      player.activeSlot = carry.activeSlot;
    }
    this.world.players.set(player.id, player);
    this.localPlayerId = player.id;
    const view = new PlayerView(this, player, HERO_ALAA);
    this.playerViews.set(player.id, view);

    this.propViews = new PropViews(this, this.world.chests, () => this.world.portal);
    this.bulletViews = new BulletViews(this, this.world.bullets);
    this.pickupViews = new PickupViews(this, this.world.pickups);
    this.effects = new CombatEffects(this);
    this.particles = new Particles(this);
    this.sounds = new SoundDirector(() => this.localPlayer, levelMusic(this.level.number));
    this.hitStopUntil = 0;
    this.lastFoot = { x: player.x, y: player.y };
    AudioSystem.playMusic(levelMusic(this.level.number));
    this.skillEffects = new SkillEffects(this);

    const cam = this.cameras.main;
    const ts = dungeon.grid.tileSize;
    cam.setBounds(0, 0, dungeon.grid.cols * ts, dungeon.grid.rows * ts);
    cam.setZoom(RENDER_SCALE);
    cam.startFollow(view.anchor, true, CAMERA_LERP, CAMERA_LERP, 0, 8);
    cam.centerOn(player.x, player.y);
    cam.fadeIn(300);

    const touchMode = isTouchMode(this.game);
    this.inputSystem = new InputSystem(this, this.virtualInput, touchMode);

    const uiData: UISceneData = { virtualInput: this.virtualInput, touchMode };
    this.scene.launch(SceneKeys.UI, uiData);
    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => {
      this.scene.stop(SceneKeys.UI);
      // a story box must never outlive its level
      this.scene.stop(SceneKeys.Dialogue);
      this.scene.stop(SceneKeys.Credits);
    });
    // UIScene listens once it has been created (next frame)
    this.time.delayedCall(50, () =>
      this.game.events.emit(
        GameEvents.Banner,
        `Level ${this.level.number}: ${this.level.name}`,
        this.initData.notice ?? this.level.difficulty,
      ),
    );

    if (this.initData.debugToBoss) this.debugToBoss();
    // Amistab's voice when the palace opens and when Alaa reaches the top
    if (this.level.number === 10) this.time.delayedCall(900, () => this.showLines([PYRAMID_STORY.l10Start]));
    if (this.level.number === 15) this.time.delayedCall(900, () => this.showLines([PYRAMID_STORY.l15Start]));
    this.input.keyboard?.on('keydown-ESC', () => this.pauseGame());
    this.input.keyboard?.on('keydown-P', () => this.pauseGame());
    this.game.events.on(GameEvents.PauseRequest, this.pauseGame, this);
    // pause automatically when the tab/app loses focus (phone call, app switch)
    this.game.events.on(Phaser.Core.Events.BLUR, this.pauseGame, this);
    this.game.events.on(Phaser.Core.Events.HIDDEN, this.pauseGame, this); // tab/app hidden
    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => {
      this.game.events.off(GameEvents.PauseRequest, this.pauseGame, this);
      this.game.events.off(Phaser.Core.Events.BLUR, this.pauseGame, this);
      this.game.events.off(Phaser.Core.Events.HIDDEN, this.pauseGame, this);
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
    for (let i = this.dyingViews.length - 1; i >= 0; i--) {
      const v = this.dyingViews[i] as EnemyLikeView;
      v.render(alpha, time);
      if (v.done) {
        v.destroy();
        this.dyingViews.splice(i, 1);
      }
    }
    this.bulletViews.render(alpha);
    this.marksView.render(this.world.marks, time);
    this.updateDarkness(delta / 1000);
    for (const c of this.crowd) {
      c.puppet.x = c.pos.x;
      c.puppet.y = c.pos.y;
      c.puppet.depth = c.pos.y;
      c.puppet.update(delta / 1000);
      c.puppet.render();
    }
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

    // Only the local player's command exists in Phase 1; online, the server feeds every player's.
    const local = this.localPlayer;
    this.commands.clear();
    const x0 = local?.x ?? 0;
    const y0 = local?.y ?? 0;
    const wasDashing = (local?.skillTimer ?? 0) > 0;
    if (local) this.commands.set(local.id, this.inputSystem.sample(tick, local.x, local.y));
    this.simulation.step(this.world, this.commands, dt, tick);
    if (local && (wasDashing || local.skillTimer > 0)) this.dashTrail(local, x0, y0, tick);
    this.scheduler.run(tick);
    if (local) this.currentRoomId = this.simulation.roomAt(this.world, local.x, local.y)?.id ?? null;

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
        this.enemyViews.get(e.enemyId)?.onAttack(e.kind);
        if (e.kind === 'burst' || e.kind === 'slash') this.cameras.main.shake(120, 0.004);
        if (e.kind === 'explode') {
          this.effects.explosion(e.x, e.y, CINDER_BLAST_RADIUS);
          this.cameras.main.shake(180, 0.008);
        }
        if (e.kind === 'slam') this.effects.slamDust(e.x, e.y, 22);
        break;
      case 'enemyEnraged':
        this.enemyViews.get(e.enemyId)?.enrage();
        this.cameras.main.shake(120, 0.003);
        break;
      case 'enemyKilled': {
        this.kills++;
        this.particles.burst(e.x, e.y, { count: 10, color: e.elite ? 0xff9c9c : 0x8a8f98, speed: [30, 90], life: [0.3, 0.6], z: 6, lift: [40, 90], fade: false, size: 2 });
        if (this.meleeThisTick) this.hitStop(JUICE.hitStopKillMs);
        if (e.elite) this.cameras.main.shake(JUICE.shakeEliteKill[0], JUICE.shakeEliteKill[1]);
        break;
      }
      case 'playerHit':
        if (e.dot) {
          // lava floor / fire stream: small embers only, no shake every tick
          this.particles.burst(e.x, e.y, { count: 2, color: 0xff8a1c, speed: [20, 50], life: [0.15, 0.3], z: 4 });
          break;
        }
        this.playerViews.get(e.targetId)?.playHit();
        if (e.hpDamage > 0) this.cameras.main.shake(JUICE.shakeHurt[0], JUICE.shakeHurt[1]);
        else this.cameras.main.shake(JUICE.shakeShield[0], JUICE.shakeShield[1]);
        this.particles.burst(e.x, e.y, { count: 6, color: e.hpDamage > 0 ? 0xe63946 : 0xc8d0dc, speed: [40, 80], life: [0.2, 0.4], z: 10 });
        break;
      case 'pickup':
        // gold is banked the moment it is picked up: never lost (death, quit, closed app)
        if (e.kind === 'coin' && e.playerId === this.localPlayerId) SaveManager.addCoins(e.value);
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
        if (this.world.enemies.get(e.enemyId)?.typeId === 'amistab_throne') this.throneCutscene(e.enemyId);
        else this.bossIntro(e.x, e.y, this.profileOf(e.enemyId));
        break;
      case 'bossFx':
        this.onBossFx(e.enemyId, e.fx, e.x, e.y);
        break;
      case 'markStrike':
        if (e.style === 'glyph' || e.style === 'star' || e.style === 'arrows') {
          this.particles.burst(e.x, e.y, { count: 6, color: e.style === 'glyph' ? 0xffd36a : e.style === 'star' ? 0xfff2a0 : 0xd8dde6, speed: [30, 80], life: [0.2, 0.4], z: 4 });
          this.cameras.main.shake(70, 0.002);
        } else if (e.style === 'shadow') {
          this.effects.slamDust(e.x, e.y, e.radius);
          this.cameras.main.shake(220, 0.01);
        }
        break;
      case 'bossPhase':
        this.enemyViews.get(e.enemyId)?.enrage();
        this.cameras.main.shake(300, 0.006);
        this.game.events.emit(GameEvents.Banner, `${this.profileOf(e.enemyId).name} is enraged!`, 'it moves faster and fights harder', '#ff5a5a');
        break;
      case 'bossAttack':
        if (e.stage === 'release') this.enemyViews.get(e.enemyId)?.onAttack('release');
        if (e.stage === 'release' && e.attack === 'slam') {
          const b = this.world.enemies.get(e.enemyId)?.boss;
          if (b) this.effects.slamDust(b.targetX, b.targetY, BOSS.chainSlam.radius);
          this.cameras.main.shake(160, 0.008);
        } else if (e.stage === 'release' && e.attack === 'pound') {
          // Banana Ape lands: dust + screen shake
          this.effects.slamDust(e.x, e.y, APE.pound.radius);
          this.cameras.main.shake(260, 0.012);
        } else if (e.stage === 'release' && e.attack === 'flee') {
          const maze = (this.world.enemies.get(e.enemyId)?.boss?.stage ?? 0) === 2;
          this.game.events.emit(GameEvents.Banner, maze ? 'He flees into the maze!' : 'He is running away!', maze ? 'follow the arrow' : 'catch him', '#9fdcff');
        } else if (e.stage === 'release' && (e.attack === 'punch' || e.attack === 'swing')) {
          this.cameras.main.shake(90, 0.004);
        } else if (e.stage === 'wall') {
          this.cameras.main.shake(220, 0.01);
        }
        break;
      case 'bossDefeated':
        this.effects.explosion(e.x, e.y - 16);
        this.cameras.main.shake(500, 0.012);
        this.cameras.main.flash(250, 255, 255, 255);
        if (this.level.number === 15) {
          // the end (for now): last words, then TO BE CONTINUED and the credits
          this.game.events.emit(GameEvents.Banner, 'Amistab defeated!', '', '#ffd54a');
          this.showStory(e.enemyId, () => this.finalCredits());
          break;
        }
        this.game.events.emit(GameEvents.Banner, `${this.bossProfile.name} defeated!`, 'step into the portal', '#ffd54a');
        this.showStory(e.enemyId);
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
  /** Name and title of this level's boss. */
  private get bossProfile(): BossProfile {
    return getBossProfile(this.level.boss ?? BOSS.id);
  }

  get bossInfo(): { typeId: string; hp: number; maxHp: number; phase: 1 | 2; appear: number } | null {
    for (const e of this.world.enemies.values()) {
      if (!e.boss || e.state === 'dead') continue;
      const appear = e.state === 'spawning' ? 1 - e.spawnTimer / BOSS.introTime : 1;
      return { typeId: e.typeId, hp: e.hp, maxHp: e.maxHp, phase: e.boss.phase, appear };
    }
    return null;
  }

  /** Name and title of the boss behind an enemy id (pyramid mini-bosses have their own). */
  private profileOf(enemyId: string): BossProfile {
    const typeId = this.world.enemies.get(enemyId)?.typeId;
    return typeId ? getBossProfile(typeId) : this.bossProfile;
  }

  /** Boss intro: pan the camera to Gravemaw, show the name, pan back to the player. */
  private bossIntro(x: number, y: number, profile: BossProfile = this.bossProfile): void {
    const cam = this.cameras.main;
    const view = this.playerViews.get(this.localPlayerId);
    cam.stopFollow();
    cam.pan(x, y - 10, 500, 'Sine.easeInOut');
    this.game.events.emit(GameEvents.Banner, profile.name.toUpperCase(), profile.title, '#ff5a5a');
    this.time.delayedCall(1400, () => {
      const p = this.localPlayer;
      if (!p || !view) return;
      cam.pan(p.x, p.y - 8, 450, 'Sine.easeInOut', false, (_c: Phaser.Cameras.Scene2D.Camera, progress: number) => {
        if (progress >= 1) cam.startFollow(view.anchor, true, CAMERA_LERP, CAMERA_LERP, 0, 8);
      });
    });
  }

  /**
   * The fleeing Frost Acolyte when he is off screen: direction from the screen centre (radians),
   * for the UI arrow. null when there is nothing to point at.
   */
  get chaseArrow(): number | null {
    for (const e of this.world.enemies.values()) {
      const stage = e.boss?.stage ?? 0;
      if (e.typeId !== ACOLYTE.id || e.state !== 'alive' || stage < 2 || stage > 5) continue;
      const view = this.cameras.main.worldView;
      if (view.contains(e.x, e.y)) return null;
      return Math.atan2(e.y - view.centerY, e.x - view.centerX);
    }
    return null;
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
    if (view && tick % SURGE_FX.ghostEveryTicks === 0) view.ghost();
  }

  private refreshDoors(roomId: string): void {
    const room: RoomData | undefined = this.world.dungeon?.rooms.find((r) => r.id === roomId);
    if (!room) return;
    this.tiles.refresh(room.doors.flatMap((d) => d.tiles));
  }

  /** Create views for new enemies; views of removed ones play their death, then are destroyed. */
  private syncEnemyViews(): void {
    for (const [id, view] of this.enemyViews) {
      if (this.world.enemies.has(id)) continue;
      view.die();
      this.dyingViews.push(view);
      this.enemyViews.delete(id);
    }
    for (const enemy of this.world.enemies.values()) {
      if (this.enemyViews.has(enemy.id)) continue;
      let view: EnemyLikeView;
      const behaviour = getEnemy(enemy.typeId)?.ai.behaviour;
      if (behaviour === 'amistab') view = new AmistabView(this, enemy, this.world.grid);
      else if (behaviour === 'pharaoh') view = new PharaohView(this, enemy, this.world.grid);
      else if (enemy.typeId === APE.id) view = new ApeView(this, enemy);
      else if (enemy.typeId === ACOLYTE.id) view = new AcolyteView(this, enemy);
      else if (enemy.typeId === ASHFANG.id) view = new AshfangView(this, enemy);
      else if (enemy.boss) view = new BossView(this, enemy, this.world.grid);
      else view = new EnemyView(this, enemy, this.world.grid);
      this.enemyViews.set(enemy.id, view);
    }
  }

  private get runTime(): number {
    return this.timeOffset + this.loop.tick / LOGIC_HZ;
  }

  /** Views alive / pooled (performance overlay). */
  get enemyViewStats(): { active: number; pooled: number } {
    return { active: this.enemyViews.size, pooled: this.dyingViews.length };
  }

  private onLocalPlayerDied(): void {
    if (this.ending) return;
    this.ending = true;
    const coins = this.localPlayer?.coins ?? 0;
    this.scheduler.after(this.loop.tick, RUN_FLOW.deathScreenDelay, () => {
      this.endRun(this.result(false, coins));
    });
  }

  /** Portal: next level of the run (carrying the player's state), or victory after the last level. */
  private onPortal(): void {
    if (this.ending) return;
    this.ending = true;
    this.cameras.main.fadeOut(RUN_FLOW.portalDelay * 1000, 20, 10, 40);
    const levelTime = this.loop.tick / LOGIC_HZ;
    const isBest = SaveManager.completeLevel(this.level.number, levelTime);
    if (isBest) this.newBests.push(this.level.number);
    this.scheduler.after(this.loop.tick, RUN_FLOW.portalDelay, () => {
      const p = this.localPlayer;
      if (!p) return;
      // the run is won when the next level is locked (Coming soon) or there is none
      const nextLevel = this.level.alwaysOpen ? null : nextPlayableLevel(this.level.number);
      if (nextLevel === null) {
        this.endRun(this.result(true, p.coins));
        return;
      }
      const next: GameSceneData = {
        level: nextLevel,
        startLevel: this.startLevel,
        newBests: this.newBests,
        notice: `Level ${this.level.number} cleared in ${formatTime(levelTime)}${isBest ? ' (new best!)' : ''}`,
        runSeed: this.runSeed,
        carry: {
          hp: p.hp,
          shield: p.maxShield, // shield refills between levels
          ammo: p.ammo,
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
  /** A boss's last words (shared/config/story.ts): dialogue box, game paused until it closes. */
  private showStory(bossEnemyId: string, after?: () => void): void {
    const typeId = this.world.enemies.get(bossEnemyId)?.typeId ?? this.level.boss ?? '';
    const line = BOSS_LAST_WORDS[typeId];
    if (!line) return after?.();
    this.showLines([line], after);
  }

  /**
   * Story dialogue (shared/config/story.ts): the game pauses under it. With `choices` the box
   * closes only through a button (`onChoice`). Shown on the next frame, after this logic step.
   */
  private showLines(lines: readonly StoryLine[], after?: () => void, choice?: Pick<DialogueSceneData, 'choices' | 'onChoice'>): void {
    this.time.delayedCall(0, () => {
      if (this.paused || !this.scene.isActive()) return;
      this.paused = true;
      this.inDialogue = true;
      this.scene.pause();
      this.scene.pause(SceneKeys.UI);
      const resume = (): void => {
        this.inDialogue = false;
        this.paused = false;
        this.scene.resume();
        this.scene.resume(SceneKeys.UI);
        this.virtualInput.reset();
      };
      const data: DialogueSceneData = {
        lines,
        onDone: () => {
          resume();
          after?.();
        },
        ...(choice?.choices ? { choices: choice.choices } : {}),
        onChoice: (i) => {
          resume();
          choice?.onChoice?.(i);
        },
      };
      this.scene.launch(SceneKeys.Dialogue, data);
      this.scene.bringToTop(SceneKeys.Dialogue);
    });
  }

  // ---- Pyramid Palace story (levels 10–15) ----

  /** Darkness: lower tombs (brighter room by room as you climb), Nut's night, Set's sandstorm. */
  private updateDarkness(dt: number): void {
    const p = this.localPlayer;
    if (!p) return;
    const d = this.world.dungeon;
    const room = this.currentRoomId ? d?.rooms.find((r) => r.id === this.currentRoomId) : undefined;
    if (room && d && this.level.darkness > 0) this.roomDark = this.level.darkness * (1 - (room.climb ?? 0) / Math.max(1, d.rooms.length - 1));
    let target = this.roomDark;
    let hole = 1;
    let tint = 0x000000;
    for (const e of this.world.enemies.values()) {
      if (e.auxTimer <= 0 || e.state !== 'alive') continue;
      if (e.typeId === 'nut') {
        target = 0.94;
        hole = 0.75;
      } else if (e.typeId === 'set') {
        target = 0.88;
        hole = 0.7;
        tint = 0x8a6230;
      }
    }
    this.darkness.update(p.x, p.y, target, hole, tint, dt);
    this.bulletViews.depthBoost = target > 0.05 ? 30_100 : 0;
  }

  private onBossFx(enemyId: string, fx: string, x: number, y: number): void {
    const banner = (title: string, sub = '', col = '#ffd54a'): void => {
      this.game.events.emit(GameEvents.Banner, title, sub, col);
    };
    switch (fx) {
      case 'heal':
        this.particles.burst(x, y - 10, { count: 10, color: 0x9be37b, speed: [10, 40], life: [0.4, 0.8], z: 14, lift: [20, 40] });
        break;
      case 'rewind':
        this.cameras.main.flash(200, 160, 140, 255);
        banner('Thoth turns back time!', 'he heals what he lost', '#b0a0ff');
        break;
      case 'revive':
        this.cameras.main.flash(250, 160, 255, 180);
        banner('Osiris rises again!', 'lord of the dead', '#9be37b');
        break;
      case 'stone':
        this.particles.burst(x, y, { count: 12, color: 0x9a9488, speed: [20, 60], life: [0.3, 0.6], z: 8 });
        if (this.localPlayer && Math.hypot(this.localPlayer.x - x, this.localPlayer.y - y) < 4) banner('Turned to stone!', 'never look at her while her eyes glow', '#c8c0b0');
        break;
      case 'choice': {
        // Amistab stops, laughs... and offers a choice
        this.cameras.main.shake(300, 0.004);
        const view = this.enemyViews.get(enemyId);
        if (view instanceof AmistabView) view.pose = 'laugh';
        this.time.delayedCall(900, () => this.askChoice(enemyId));
        break;
      }
      case 'armor':
        this.cameras.main.flash(500, 255, 220, 120);
        this.cameras.main.shake(600, 0.012);
        banner('THE GOLDEN ARMOR', 'bullets and swords do nothing', '#ffd54a');
        if (this.level.number === 11) this.time.delayedCall(700, () => this.showLines([PYRAMID_STORY.l11ArmorOn]));
        break;
      case 'core':
        this.particles.burst(x, y - 30, { count: 10, color: 0x38f0ff, speed: [30, 80], life: [0.3, 0.5], z: 30 });
        banner('The ankh core is open!', 'strike it now', '#38f0ff');
        break;
      case 'break':
        this.effects.explosion(x, y - 30);
        this.cameras.main.shake(700, 0.014);
        this.cameras.main.flash(300, 255, 230, 160);
        banner('The armor breaks!', 'finish him', '#ffd54a');
        break;
      case 'defeat':
        this.scriptedDefeat();
        break;
      default:
        break;
    }
  }

  /** Level 11 throne hall: a crowd of warriors and gods charges at Alaa; Amistab raises his hand; they stop. */
  private throneCutscene(enemyId: string): void {
    const p = this.localPlayer;
    const boss = this.world.enemies.get(enemyId);
    if (!p || !boss) return;
    const cam = this.cameras.main;
    const kinds = ['bastet', 'horus', 'seshat', 'anubis', 'neith', 'wepwawet', 'hathor', 'sekhmet'];
    kinds.forEach((rig, i) => {
      const side = i % 2 === 0 ? -1 : 1;
      const row = Math.floor(i / 2);
      const pos = { x: boss.x + side * (120 + row * 14), y: boss.y - 30 + row * 26 };
      const puppet = new PuppetRigView(this, rig).play('walk', { speed: 2 });
      puppet.size = GOD_SIZE * 0.9;
      puppet.facing = side < 0 ? 1 : -1;
      this.crowd.push({ puppet, pos });
      this.tweens.add({ targets: pos, x: p.x + side * (30 + row * 10), y: p.y - 14 + row * 8, duration: 1250, ease: 'Sine.easeIn' });
    });
    cam.stopFollow();
    cam.pan(boss.x, boss.y, 500, 'Sine.easeInOut');
    this.game.events.emit(GameEvents.Banner, 'AMISTAB', 'the Pharaoh of Africa', '#ffd54a');
    const view = this.enemyViews.get(enemyId);
    this.time.delayedCall(1150, () => {
      if (view instanceof AmistabView) view.pose = 'raise';
      cam.shake(200, 0.006);
      for (const c of this.crowd) {
        this.tweens.killTweensOf(c.pos);
        c.puppet.play('idle');
      }
    });
    this.time.delayedCall(1500, () =>
      this.showLines([PYRAMID_STORY.l11Crowd], () => {
        if (view instanceof AmistabView) view.pose = null;
        for (const c of this.crowd) {
          this.tweens.add({ targets: c.puppet, alpha: 0, duration: 600, onComplete: () => c.puppet.destroy() });
        }
        this.time.delayedCall(650, () => (this.crowd = []));
        const pv = this.playerViews.get(this.localPlayerId);
        if (pv) cam.startFollow(pv.anchor, true, CAMERA_LERP, CAMERA_LERP, 0, 8);
      }),
    );
  }

  /** "Become one of my followers?" — Yes shows the secret ending and asks again; No puts the armor on. */
  private askChoice(enemyId: string): void {
    this.showLines([PYRAMID_STORY.l11Choice], undefined, {
      choices: [STORY_UI.yes, STORY_UI.no],
      onChoice: (i) => {
        const view = this.enemyViews.get(enemyId);
        if (i === 1) {
          if (view instanceof AmistabView) view.pose = null;
          this.world.choice = 'no';
          return;
        }
        this.badEnding(enemyId);
      },
    });
  }

  /** Secret "bad ending": Alaa kneels, then the credits, then back to the choice. */
  private badEnding(enemyId: string): void {
    SaveManager.addAchievement(ACHIEVEMENT_FOLLOWER);
    const pv = this.playerViews.get(this.localPlayerId);
    pv?.setKneeling(true);
    this.paused = true;
    this.inDialogue = true;
    this.time.delayedCall(1200, () => {
      this.scene.pause();
      this.scene.pause(SceneKeys.UI);
      const data: CreditsSceneData = {
        title: STORY_UI.badEnding,
        subtitle: STORY_UI.achievementFollower,
        onDone: () => {
          pv?.setKneeling(false);
          this.inDialogue = false;
          this.paused = false;
          this.scene.resume();
          this.scene.resume(SceneKeys.UI);
          this.askChoice(enemyId);
        },
      };
      this.scene.launch(SceneKeys.Credits, data);
      this.scene.bringToTop(SceneKeys.Credits);
    });
  }

  /** Level 11: the armor's final slam. Not a game over — Alaa is thrown to the bottom of the pyramid. */
  private scriptedDefeat(): void {
    if (this.ending) return;
    this.ending = true;
    const cam = this.cameras.main;
    cam.shake(900, 0.02);
    cam.flash(400, 255, 255, 255);
    const pv = this.playerViews.get(this.localPlayerId);
    this.time.delayedCall(500, () => {
      pv?.setThrown(true);
      this.showLines([PYRAMID_STORY.l11Defeat], () => {
        cam.fadeOut(1200, 0, 0, 0);
        const levelTime = this.loop.tick / LOGIC_HZ;
        SaveManager.completeLevel(this.level.number, levelTime);
        this.time.delayedCall(1300, () => {
          this.scene.pause(SceneKeys.UI);
          const data: CreditsSceneData = {
            title: STORY_UI.fall,
            onDone: () => this.toLevel(12, true),
          };
          this.scene.launch(SceneKeys.Credits, data);
          this.scene.bringToTop(SceneKeys.Credits);
        });
      });
    });
  }

  /** Level 15: TO BE CONTINUED, the credits, then the run's victory screen. */
  private finalCredits(): void {
    this.ending = true;
    SaveManager.completeLevel(this.level.number, this.loop.tick / LOGIC_HZ);
    this.scene.pause();
    this.scene.pause(SceneKeys.UI);
    const p = this.localPlayer;
    const data: CreditsSceneData = {
      title: STORY_UI.toBeContinued,
      onDone: () => {
        this.scene.resume();
        this.endRun(this.result(true, p?.coins ?? 0));
      },
    };
    this.scene.launch(SceneKeys.Credits, data);
    this.scene.bringToTop(SceneKeys.Credits);
  }

  /** Continue the run on another level (the scripted fall: full health on the other side). */
  private toLevel(level: number, heal: boolean): void {
    const p = this.localPlayer;
    if (!p) return;
    const next: GameSceneData = {
      level,
      startLevel: this.startLevel,
      newBests: this.newBests,
      runSeed: this.runSeed,
      carry: {
        hp: heal ? p.maxHp : p.hp,
        shield: p.maxShield,
        ammo: heal ? p.maxAmmo : p.ammo,
        coins: p.coins,
        weapons: [...p.weapons],
        activeSlot: p.activeSlot,
        kills: this.kills,
        timeSeconds: this.runTime,
      },
    };
    this.scene.restart(next);
  }

  pauseGame(): void {
    if (this.paused || this.ending || !this.scene.isActive() || this.inDialogue) return;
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
      if (e.shiftKey) this.debug.spawnAll();
      else this.debug.spawnNext(e.altKey);
    });
    this.input.keyboard?.on('keydown-F2', (e: KeyboardEvent) => {
      e.preventDefault();
      this.debugToBoss();
    });
    this.input.keyboard?.on('keydown-F4', (e: KeyboardEvent) => {
      e.preventDefault();
      this.debug.enemyVolley();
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
          ammo: p.ammo,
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

}

/** Hand-drawn Tiled maps (docs/MAP_EDITING.md): apps/client/src/assets/maps/level_XX.json. */
const HAND_MAPS = import.meta.glob('../assets/maps/level_*.json', { eager: true, import: 'default' }) as Record<string, TiledMap>;

function handMap(level: number): TiledMap | undefined {
  return HAND_MAPS[`../assets/maps/level_${String(level).padStart(2, '0')}.json`];
}

function chestText(content: string): string {
  if (content === 'potion') return 'a potion';
  if (content === 'coins') return 'a pile of coins';
  if (content === 'armor') return 'armor pieces';
  return 'ammo boxes';
}
