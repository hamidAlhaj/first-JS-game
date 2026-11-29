import Phaser from 'phaser';
import { ENEMY_SPAWN_TIME, GOLDEN_SURGE_COLORS, RENDER, SURGE_FX, beamEnd, getEnemy } from '@alaa/shared';
import type { EnemyConfig, EnemyState, TileGrid } from '@alaa/shared';
import { enemyVisual } from '../assets/entityTextures';
import type { EnemyLikeView } from './EnemyLikeView';

const HP_BAR_WIDTH = 16;
const TELEGRAPH_RED = 0xff2e2e;
const TELEGRAPH_GLOW = 0xffe08a;
const ARMOR_COLOR = 0xdfe6ee;
const SPAWN_COLOR = 0xc89bff;

/**
 * Displays an EnemyState. Until real animation frames exist it fakes them:
 * walk bob (+ slight tilt), hover for flyers, squash/stretch on attacks, white hit flash,
 * red enrage flash, spawn-in, and per-enemy telegraphs (drawn from the logic state).
 */
export class EnemyView implements EnemyLikeView {
  private readonly sprite: Phaser.GameObjects.Image;
  private readonly shadow: Phaser.GameObjects.Ellipse;
  private readonly overlay: Phaser.GameObjects.Graphics;
  private state!: EnemyState;
  private config: EnemyConfig | undefined;
  private baseScale = 1;
  private prevX = 0;
  private prevY = 0;
  private flashUntil = 0;
  private enrageUntil = 0;
  private squashStart = -1;
  private phase = 0;

  constructor(
    private readonly scene: Phaser.Scene,
    state: EnemyState,
    private readonly grid: TileGrid,
  ) {
    this.shadow = scene.add.ellipse(0, 0, 4, 4, 0x000000, 0.35);
    this.sprite = scene.add.image(0, 0, enemyVisual(state.typeId).key).setOrigin(0.5, 1);
    this.overlay = scene.add.graphics();
    this.bind(state);
  }

  /** Point this (possibly recycled) view at an enemy and reset its look. */
  bind(state: EnemyState): this {
    this.state = state;
    this.config = getEnemy(state.typeId);
    const visual = enemyVisual(state.typeId);
    this.baseScale = visual.scale * (state.elite ? RENDER.eliteScale : 1);
    this.prevX = state.x;
    this.prevY = state.y;
    this.flashUntil = 0;
    this.enrageUntil = 0;
    this.squashStart = -1;
    this.phase = (state.x * 13 + state.y * 7) % 1000; // desync bobbing between enemies
    this.shadow.setSize(state.radius * 2 + 2, 4).setVisible(true);
    this.shadow.setDisplaySize(state.radius * 2 + 2, 4);
    this.sprite.setTexture(visual.key).setScale(this.baseScale).clearTint().setAngle(0).setVisible(true);
    this.overlay.clear().setVisible(true);
    return this;
  }

  /** Hide for reuse (object pool) instead of destroying. */
  release(): void {
    this.sprite.setVisible(false);
    this.shadow.setVisible(false);
    this.overlay.clear().setVisible(false);
  }

  get id(): string {
    return this.state.id;
  }

  /** The texture, scale and on-screen position, for the death pop effect. */
  get snapshot(): { key: string; scale: number; x: number; y: number; flipX: boolean } {
    return {
      key: this.sprite.texture.key,
      scale: this.baseScale,
      x: this.sprite.x,
      y: this.sprite.y,
      flipX: this.sprite.flipX,
    };
  }

  capturePrevious(): void {
    this.prevX = this.state.x;
    this.prevY = this.state.y;
  }

  flash(): void {
    this.flashUntil = this.scene.time.now + RENDER.hitFlashMs;
  }

  enrage(): void {
    this.enrageUntil = this.scene.time.now + RENDER.enrageFlashMs;
  }

  /** Squash/stretch pulse when an attack is released. */
  squash(): void {
    this.squashStart = this.scene.time.now;
  }

  render(alpha: number, timeMs: number): void {
    const s = this.state;
    const x = Phaser.Math.Linear(this.prevX, s.x, alpha);
    const y = Phaser.Math.Linear(this.prevY, s.y, alpha);
    const feetY = y + s.radius;
    const flying = this.config?.flying ?? false;
    this.overlay.clear();

    // --- body offset: hover / walk bob / windup shake
    let lift = 0;
    let tilt = 0;
    const moving = Math.abs(s.vx) + Math.abs(s.vy) > 5;
    if (flying) {
      lift = RENDER.flyLift + Math.sin((timeMs + this.phase) * 0.006) * RENDER.flyBobPx;
    } else if (moving) {
      const t = (timeMs + this.phase) * RENDER.enemyBobSpeed;
      lift = Math.abs(Math.sin(t)) * RENDER.enemyBobPx;
      tilt = Math.sin(t) * RENDER.enemyTiltDeg;
    }
    let shakeX = 0;
    if (s.action === 'windup' && this.config?.ai.behaviour === 'bat') shakeX = Math.sin(timeMs * 0.09) * 1;

    // --- squash & stretch (scaleX, scaleY multipliers)
    let sx = 1;
    let sy = 1;
    if (s.action === 'windup') {
      sx = 1 + RENDER.windupSquash;
      sy = 1 - RENDER.windupSquash;
    }
    if (this.squashStart >= 0) {
      const t = (timeMs - this.squashStart) / RENDER.squashMs;
      if (t >= 1) {
        this.squashStart = -1;
      } else {
        // stretch tall first, then settle (damped)
        const k = Math.sin(t * Math.PI) * (1 - t * 0.5) * RENDER.squashAmount;
        sx = 1 - k;
        sy = 1 + k;
      }
    }

    // --- spawn-in: grow + flicker, with a ring on the floor
    let spawnK = 1;
    if (s.state === 'spawning') {
      spawnK = 1 - s.spawnTimer / ENEMY_SPAWN_TIME;
      const ringR = s.radius + 6 - spawnK * 4;
      this.overlay.lineStyle(1, SPAWN_COLOR, 0.9 - spawnK * 0.5).strokeEllipse(x, feetY, ringR * 2, ringR);
      this.overlay.setDepth(feetY - 0.4);
    }

    this.sprite.setPosition(Math.round(x + shakeX), Math.round(feetY - lift));
    this.sprite.setScale(this.baseScale * sx * spawnK, this.baseScale * sy * spawnK);
    this.sprite.setAngle(tilt);
    this.sprite.setFlipX(s.facing < 0);
    this.sprite.setAlpha(s.state === 'spawning' ? 0.4 + 0.4 * Math.abs(Math.sin(timeMs * 0.03)) : 1);
    this.sprite.setDepth(feetY);
    this.shadow.setPosition(x, feetY).setDepth(feetY - 0.5).setScale(spawnK);

    // --- tint: hit flash (white) > enrage flash (red) > elite tint
    if (timeMs < this.flashUntil) this.sprite.setTintFill(0xffffff);
    else if (timeMs < this.enrageUntil) this.sprite.setTintFill(0xff2020);
    else if (s.elite) this.sprite.setTint(RENDER.eliteTint);
    else this.sprite.clearTint();

    this.drawTelegraph(x, feetY - lift, timeMs);
    this.drawStun(x, feetY - lift, timeMs);
    this.drawHpBar(x, feetY - lift);
  }

  destroy(): void {
    this.sprite.destroy();
    this.shadow.destroy();
    this.overlay.destroy();
  }

  private drawTelegraph(x: number, bodyBottom: number, timeMs: number): void {
    const s = this.state;
    const ai = this.config?.ai;
    if (!ai || s.state !== 'alive') return;
    const g = this.overlay;
    const midY = bodyBottom - this.sprite.displayHeight / 2;
    g.setDepth(bodyBottom + 1);
    const pulse = 0.5 + 0.5 * Math.sin(timeMs * 0.04);

    switch (ai.behaviour) {
      case 'drone':
        if (s.action === 'windup') {
          // locked aim line, blinking faster as the shot approaches
          const end = beamEnd(this.grid, s, ai.beamLength);
          const k = 1 - s.actionTimer / ai.chargeTime;
          const blink = Math.sin(timeMs * (0.02 + k * 0.06)) > -0.3 ? 1 : 0.3;
          g.lineStyle(1, TELEGRAPH_RED, (0.35 + 0.5 * k) * blink).lineBetween(s.x, s.y, end.x, end.y);
          g.setDepth(10_000);
        }
        break;
      case 'archer':
        if (s.action === 'windup') {
          g.fillStyle(TELEGRAPH_GLOW, 0.6 + 0.4 * pulse).fillCircle(x + s.facing * 7, midY - 1, 1.5 + pulse);
        }
        break;
      case 'wisp':
        if (s.action === 'windup') {
          const k = 1 - s.actionTimer / ai.windup;
          g.lineStyle(1, TELEGRAPH_GLOW, 0.4 + 0.5 * k).strokeCircle(x, midY, 6 + k * 8);
        }
        break;
      case 'pyreFiend':
        if (s.action === 'windup') {
          g.fillStyle(0xff6a00, 0.35 + 0.35 * pulse).fillCircle(x, midY, 5 + pulse * 2);
        }
        break;
      case 'beetle': {
        // armored front: faint arc so players learn where not to shoot
        const half = ((ai.armorArcDeg / 2) * Math.PI) / 180;
        g.lineStyle(1, ARMOR_COLOR, 0.55);
        g.beginPath();
        g.arc(s.x, s.y, s.radius + 4, s.aimAngle - half, s.aimAngle + half);
        g.strokePath();
        break;
      }
      default:
        break;
    }
  }

  /** Stunned (Golden Surge): little gold sparks circling above the head. */
  private drawStun(x: number, bodyBottom: number, timeMs: number): void {
    if (this.state.stunTimer <= 0 || this.state.state !== 'alive') return;
    const top = bodyBottom - this.sprite.displayHeight - 2;
    const g = this.overlay;
    for (let i = 0; i < SURGE_FX.stunSparks; i++) {
      const a = timeMs * 0.012 + (i / SURGE_FX.stunSparks) * Math.PI * 2;
      g.fillStyle(i === 0 ? GOLDEN_SURGE_COLORS.spark : GOLDEN_SURGE_COLORS.core, 1);
      g.fillCircle(x + Math.cos(a) * 5, top + Math.sin(a) * 1.5, 1);
    }
  }

  private drawHpBar(x: number, bodyBottom: number): void {
    const s = this.state;
    if (s.state !== 'alive' || s.hp >= s.maxHp) return;
    const top = bodyBottom - this.sprite.displayHeight - 4;
    const g = this.overlay;
    g.fillStyle(0x000000, 0.7).fillRect(x - HP_BAR_WIDTH / 2 - 1, top - 1, HP_BAR_WIDTH + 2, 4);
    g.fillStyle(s.enraged ? 0xff7a1c : 0xe63946, 1).fillRect(x - HP_BAR_WIDTH / 2, top, (HP_BAR_WIDTH * s.hp) / s.maxHp, 2);
  }
}
