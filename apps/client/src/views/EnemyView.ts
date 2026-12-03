import Phaser from 'phaser';
import { DEG_TO_RAD, breathEnd, ENEMY_SPAWN_TIME, GOLDEN_SURGE_COLORS, RENDER, SURGE_FX, getEnemy, ROOMS } from '@alaa/shared';
import type { EnemyAttackKind, EnemyConfig, EnemyState, TileGrid } from '@alaa/shared';
import { PuppetRigView } from '../rig/PuppetRigView';
import type { EnemyLikeView } from './EnemyLikeView';

const HP_BAR_WIDTH = 16;
const SPAWN_COLOR = 0xc89bff;
const ROOT_GLOW = 0xb6ff6a;
/** Seconds the death clip may play before the view is removed. */
const DEATH_TIME = 0.9;

/**
 * A Forest monster as an HD puppet (docs/ART_PIPELINE_2D.md §6.2–6.6). The clip comes from the
 * logic state only (action + timers), so telegraphs stay exactly in sync with the simulation:
 * wind-ups are posed by their progress, releases play a one-shot overlay, death plays after
 * the enemy is gone. Hit flash, elite tint, spawn-in, stun sparks and HP bar on top.
 */
export class EnemyView implements EnemyLikeView {
  private readonly puppet: PuppetRigView;
  private readonly shadow: Phaser.GameObjects.Ellipse;
  private readonly overlay: Phaser.GameObjects.Graphics;
  private readonly config: EnemyConfig | undefined;
  private prevX: number;
  private prevY: number;
  private flashUntil = 0;
  private lastTime = -1;
  private dying = -1;

  constructor(
    private readonly scene: Phaser.Scene,
    private readonly state: EnemyState,
    private readonly grid: TileGrid,
  ) {
    this.config = getEnemy(state.typeId);
    this.prevX = state.x;
    this.prevY = state.y;
    this.shadow = scene.add.ellipse(state.x, state.y, state.radius * 2 + 4, 5, 0x000000, 0.3);
    this.puppet = new PuppetRigView(scene, state.typeId).play('idle');
    this.puppet.size = state.elite ? RENDER.eliteScale : 1;
    this.overlay = scene.add.graphics();
  }

  get id(): string {
    return this.state.id;
  }

  get done(): boolean {
    return this.dying >= DEATH_TIME;
  }

  capturePrevious(): void {
    this.prevX = this.state.x;
    this.prevY = this.state.y;
  }

  flash(): void {
    this.flashUntil = this.scene.time.now + RENDER.hitFlashMs;
  }

  enrage(): void {
    this.flashUntil = this.scene.time.now + RENDER.enrageFlashMs;
  }

  onAttack(kind: EnemyAttackKind | 'release'): void {
    const p = this.puppet;
    switch (kind) {
      case 'leaf':
      case 'seeds':
        p.playOverlay('attack');
        break;
      case 'ring':
        p.playOverlay('ring');
        break;
      case 'slash':
        p.playOverlay('slash');
        break;
      case 'spread':
      case 'lob':
        p.playOverlay('attack');
        break;
      case 'slam':
        p.playOverlay('slam');
        break;
      default:
        break;
    }
  }

  die(): void {
    if (this.dying >= 0) return;
    this.dying = 0;
    this.puppet.play('death', { loop: false, mix: 0.05 });
    this.overlay.clear();
    this.shadow.setVisible(false);
  }

  render(alpha: number, timeMs: number): void {
    const s = this.state;
    const dt = this.lastTime < 0 ? 0 : Math.min(0.1, (timeMs - this.lastTime) / 1000);
    this.lastTime = timeMs;
    const p = this.puppet;
    if (this.dying >= 0) {
      this.dying += dt;
      p.flash = null;
      p.update(dt);
      p.render();
      return;
    }
    const x = Phaser.Math.Linear(this.prevX, s.x, alpha);
    const y = Phaser.Math.Linear(this.prevY, s.y, alpha);
    const feetY = y + s.radius;
    this.overlay.clear();

    this.chooseClip();

    // spawn-in: grow + flicker, ring on the floor
    let spawnK = 1;
    if (s.state === 'spawning' && s.entering) {
      // walking in from outside: a dark opening at the room edge where it came through
      const k = 1 - s.spawnTimer / ROOMS.enterTime;
      this.overlay.fillStyle(0x000000, 0.55 * (1 - k * 0.6)).fillEllipse(s.entryX, s.entryY + s.radius, s.radius * 3.2, s.radius * 1.4);
      this.overlay.setDepth(feetY - 0.4);
    } else if (s.state === 'spawning') {
      spawnK = 1 - s.spawnTimer / ENEMY_SPAWN_TIME;
      const ringR = s.radius + 6 - spawnK * 4;
      this.overlay.lineStyle(0.6, SPAWN_COLOR, 0.9 - spawnK * 0.5).strokeEllipse(x, feetY, ringR * 2, ringR);
      this.overlay.setDepth(feetY - 0.4);
    }

    p.x = x;
    p.y = feetY;
    p.facing = s.facing;
    p.depth = feetY;
    p.squashX = p.squashY = spawnK;
    p.alpha = s.state === 'spawning' && s.entering ? 0.55 + 0.45 * (1 - s.spawnTimer / ROOMS.enterTime) : s.state === 'spawning' ? 0.4 + 0.4 * Math.abs(Math.sin(timeMs * 0.03)) : s.hidden ? 0.8 : 1;
    p.flash = timeMs < this.flashUntil ? 0xffffff : null;
    p.tint = s.elite ? RENDER.eliteTint : null;
    p.update(dt);
    p.render();
    this.shadow.setPosition(x, feetY).setDepth(feetY - 0.5).setVisible(!s.hidden).setScale(spawnK);

    this.drawTelegraph(x, y, timeMs);
    if (!s.hidden) {
      this.drawStun(x, feetY, timeMs);
      this.drawHpBar(x, feetY);
    }
  }

  destroy(): void {
    this.puppet.destroy();
    this.shadow.destroy();
    this.overlay.destroy();
  }

  /** State → clip. Wind-ups are posed by progress so the art matches the logic telegraph exactly. */
  private chooseClip(): void {
    const s = this.state;
    const ai = this.config?.ai;
    const p = this.puppet;
    if (!ai) return;
    const moving = Math.abs(s.vx) + Math.abs(s.vy) > 4;
    const progress = (total: number): number => (total > 0 ? 1 - s.actionTimer / total : 1);
    switch (ai.behaviour) {
      case 'hopper':
        if (s.action === 'windup') p.pose('windup', progress(ai.hopWindup));
        else if (s.action === 'attack') p.pose('hop', progress(ai.hopDuration), 0.04);
        else p.play('idle');
        break;
      case 'mine':
        if (s.hidden) p.play('buried', { mix: 0 });
        else if (s.action === 'attack' && s.attackCount === 0) p.pose('burst', progress(ai.burstTime), 0);
        else if (s.action === 'windup') p.pose('windup', progress(ai.hop.hopWindup));
        else if (s.action === 'attack') p.pose('hop', progress(ai.hop.hopDuration), 0.04);
        else p.play('idle');
        break;
      case 'shooter':
        if (s.action === 'windup') p.pose('windup', progress(ai.windup));
        else p.play(moving ? 'walk' : 'idle');
        break;
      case 'golem':
        if (s.action === 'windup') p.pose('windup', progress(ai.windup));
        else p.play(moving ? 'walk' : 'idle');
        break;
      case 'tree':
        if (s.action === 'windup') p.pose(s.attackCount === 1 ? 'slash_windup' : 'ring_windup', progress(s.attackCount === 1 ? ai.slashWindup : ai.ringWindup));
        else p.play('idle');
        break;
      case 'roller':
      case 'bouncer':
        p.play(moving ? 'move' : 'idle', { speed: ai.behaviour === 'roller' ? 1.4 : 1 });
        break;
      case 'puff':
        p.play('idle');
        break;
      case 'dasher':
        if (s.action === 'windup') p.pose('windup', progress(ai.windup));
        else if (s.action === 'attack') p.play('dash', { mix: 0.04 });
        else p.play('idle');
        break;
      case 'charger':
        if (s.stunTimer > 0) p.play('stunned');
        else if (s.action === 'windup') p.pose('windup', progress(ai.windup));
        else if (s.action === 'attack') p.play('charge', { mix: 0.04 });
        else p.play(moving ? 'move' : 'idle');
        break;
      case 'turret':
        if (s.action === 'windup') p.pose('windup', progress(ai.windup));
        else p.play('idle');
        break;
      case 'lobber':
        if (s.action === 'windup') p.pose('windup', progress(ai.windup));
        else p.play(moving ? 'walk' : 'idle');
        break;
      case 'bomber':
        if (s.action === 'windup') p.pose('windup', progress(ai.fuse), 0.02);
        else p.play(moving ? 'move' : 'idle');
        break;
      case 'slammer':
        if (s.action === 'windup') p.pose('windup', progress(ai.windup));
        else p.play(moving ? 'walk' : 'idle');
        break;
      case 'breather':
        if (s.action === 'windup') p.pose('windup', progress(ai.windup));
        else if (s.action === 'attack') p.play('breath');
        else p.play('idle');
        break;
      default:
        p.play('idle');
    }
  }

  /** Extra telegraph drawings (the clips already show glows and squashes). */
  private drawTelegraph(x: number, y: number, timeMs: number): void {
    const s = this.state;
    const ai = this.config?.ai;
    if (!ai || s.state !== 'alive') return;
    const g = this.overlay;
    // Snowman: shadow on the landing spot for the whole flight + the snowball on its arc
    if (ai.behaviour === 'lobber' && s.lobTimer > 0) {
      const k = 1 - s.lobTimer / ai.flightTime;
      g.setDepth(10_000);
      g.fillStyle(0x0a1a30, 0.15 + 0.35 * k).fillEllipse(s.lobX, s.lobY, ai.splashRadius * 2 * (0.5 + 0.5 * k), ai.splashRadius * (0.5 + 0.5 * k));
      g.lineStyle(0.6, 0x9fdcff, 0.8).strokeEllipse(s.lobX, s.lobY, ai.splashRadius * 2, ai.splashRadius);
      const bx = Phaser.Math.Linear(s.x, s.lobX, k);
      const by = Phaser.Math.Linear(s.y - 14, s.lobY, k) - Math.sin(k * Math.PI) * 40;
      g.fillStyle(0xf4f9ff, 1).fillCircle(bx, by, 3).lineStyle(0.5, 0x7aa7cf, 1).strokeCircle(bx, by, 3);
    }
    // Burning Skull: the fire stream (to the far wall) while it breathes
    if (ai.behaviour === 'breather' && (s.action === 'windup' || s.action === 'attack')) {
      const end = breathEnd(this.grid, s, ai.range);
      g.setDepth(10_000);
      if (s.action === 'windup') {
        const k = 1 - s.actionTimer / ai.windup;
        g.lineStyle(0.6, 0xff3b1a, (0.4 + 0.5 * k) * (Math.sin(timeMs * 0.05) > -0.3 ? 1 : 0.4)).lineBetween(s.x, s.y, end.x, end.y);
      } else {
        const flick = 0.8 + 0.2 * Math.sin(timeMs * 0.08);
        g.lineStyle(ai.halfWidth * 2.6, 0xd1301a, 0.55 * flick).lineBetween(s.x, s.y, end.x, end.y);
        g.lineStyle(ai.halfWidth * 1.4, 0xff8a1c, 0.85 * flick).lineBetween(s.x, s.y, end.x, end.y);
        g.lineStyle(ai.halfWidth * 0.5, 0xffe08a, 1).lineBetween(s.x, s.y, end.x, end.y);
      }
    }
    if (s.action !== 'windup') return;
    // Cinder Drop: the blast radius while it glows
    if (ai.behaviour === 'bomber') {
      const k = 1 - s.actionTimer / ai.fuse;
      g.setDepth(y - 0.3);
      g.fillStyle(0xff5a1a, 0.1 + 0.25 * k).fillCircle(s.x, s.y, ai.radius);
      g.lineStyle(0.8, 0xffb03f, 0.9).strokeCircle(s.x, s.y, ai.radius);
    }
    // Lava Golem: where the slam lands
    if (ai.behaviour === 'slammer') {
      const k = 1 - s.actionTimer / ai.windup;
      g.setDepth(y - 0.3);
      g.fillStyle(0xff3b1a, 0.12 + 0.25 * k).fillCircle(s.lobX, s.lobY, ai.radius * (0.5 + 0.5 * k));
      g.lineStyle(0.8, 0xff3b1a, 0.9).strokeCircle(s.lobX, s.lobY, ai.radius);
    }
    // Ice Crystal / Ice Cube: the locked line they will travel along
    if (ai.behaviour === 'dasher' || ai.behaviour === 'charger') {
      const len = ai.behaviour === 'dasher' ? ai.dashSpeed * ai.dashTime : ai.chargeSpeed * ai.chargeTime;
      const k = 1 - s.actionTimer / ai.windup;
      g.setDepth(y - 0.3);
      g.lineStyle(ai.behaviour === 'charger' ? s.radius * 2 : 1.2, 0x9fdcff, 0.15 + 0.3 * k);
      g.lineBetween(s.x, s.y, s.x + Math.cos(s.aimAngle) * len, s.y + Math.sin(s.aimAngle) * len);
      g.lineStyle(0.6, 0xffffff, 0.5 + 0.4 * Math.sin(timeMs * 0.05)).lineBetween(s.x, s.y, s.x + Math.cos(s.aimAngle) * len, s.y + Math.sin(s.aimAngle) * len);
    }
    if (ai.behaviour === 'tree' && s.attackCount === 1) {
      // the two root slashes: left and right cones
      const k = 1 - s.actionTimer / ai.slashWindup;
      const half = (ai.slashArcDeg / 2) * DEG_TO_RAD;
      g.setDepth(y - 0.3);
      for (const base of [0, Math.PI]) {
        g.fillStyle(ROOT_GLOW, 0.12 + 0.2 * k);
        g.slice(x, y, ai.slashRange, base - half, base + half, false);
        g.fillPath();
      }
      g.lineStyle(0.6, ROOT_GLOW, 0.5 + 0.4 * Math.sin(timeMs * 0.05));
      g.strokeCircle(x, y, ai.slashRange);
    }
  }

  /** Stunned (Golden Surge): little gold sparks circling above the head. */
  private drawStun(x: number, feetY: number, timeMs: number): void {
    if (this.state.stunTimer <= 0 || this.state.state !== 'alive') return;
    const top = feetY - this.state.radius * 2.4;
    const g = this.overlay;
    g.setDepth(feetY + 1);
    for (let i = 0; i < SURGE_FX.stunSparks; i++) {
      const a = timeMs * 0.012 + (i / SURGE_FX.stunSparks) * Math.PI * 2;
      g.fillStyle(i === 0 ? GOLDEN_SURGE_COLORS.spark : GOLDEN_SURGE_COLORS.core, 1);
      g.fillCircle(x + Math.cos(a) * 5, top + Math.sin(a) * 1.5, 1);
    }
  }

  private drawHpBar(x: number, feetY: number): void {
    const s = this.state;
    if (s.state !== 'alive' || s.hp >= s.maxHp) return;
    const top = feetY - s.radius * 2.6 - 6;
    const g = this.overlay;
    g.setDepth(feetY + 1);
    g.fillStyle(0x000000, 0.6).fillRoundedRect(x - HP_BAR_WIDTH / 2 - 0.75, top - 0.75, HP_BAR_WIDTH + 1.5, 3, 1);
    g.fillStyle(s.enraged ? 0xff7a1c : 0xe63946, 1).fillRoundedRect(x - HP_BAR_WIDTH / 2, top, (HP_BAR_WIDTH * s.hp) / s.maxHp, 1.5, 0.7);
  }
}
