import Phaser from 'phaser';
import { BOSS, BOSS_FX, RENDER, rayToWall } from '@alaa/shared';
import type { EnemyState, TileGrid } from '@alaa/shared';
import { enemyVisual } from '../assets/entityTextures';
import type { EnemyLikeView } from './EnemyLikeView';

/**
 * Gravemaw on screen. Single-frame art, so the motion is faked:
 * heavy walk bob + tilt, raise-and-stretch before Chain Slam then a squash on impact,
 * a crimson glow pulse that gets stronger and faster in phase 2, white hit flash.
 * Telegraphs are drawn from the logic state: slam circle, spray cone, charge lane, spiral ring.
 */
export class BossView implements EnemyLikeView {
  private readonly sprite: Phaser.GameObjects.Image;
  private readonly shadow: Phaser.GameObjects.Ellipse;
  private readonly glow: Phaser.GameObjects.Graphics;
  private readonly overlay: Phaser.GameObjects.Graphics;
  private readonly baseScale: number;
  private readonly tint: number | undefined;
  private readonly baseKey: string;
  private readonly phase2Key: string | undefined;
  private prevX: number;
  private prevY: number;
  private flashUntil = 0;
  private squashStart = -1;
  private spawnedAt: number;

  constructor(
    private readonly scene: Phaser.Scene,
    private readonly state: EnemyState,
    private readonly grid: TileGrid,
  ) {
    const visual = enemyVisual(state.typeId);
    this.baseScale = visual.scale;
    this.tint = visual.tint;
    this.baseKey = visual.key;
    this.phase2Key = visual.phase2Key;
    this.prevX = state.x;
    this.prevY = state.y;
    this.spawnedAt = scene.time.now;
    this.shadow = scene.add.ellipse(state.x, state.y, state.radius * 2.6, 8, 0x000000, 0.45);
    this.glow = scene.add.graphics().setBlendMode(Phaser.BlendModes.ADD);
    this.sprite = scene.add.image(state.x, state.y, visual.key).setOrigin(0.5, 1).setScale(this.baseScale);
    this.overlay = scene.add.graphics();
  }

  get id(): string {
    return this.state.id;
  }

  get snapshot(): { key: string; scale: number; x: number; y: number; flipX: boolean } {
    return { key: this.sprite.texture.key, scale: this.baseScale, x: this.sprite.x, y: this.sprite.y, flipX: this.sprite.flipX };
  }

  capturePrevious(): void {
    this.prevX = this.state.x;
    this.prevY = this.state.y;
  }

  flash(): void {
    this.flashUntil = this.scene.time.now + RENDER.hitFlashMs;
  }

  /** Called on attack release: squash for the slam impact. */
  squash(): void {
    this.squashStart = this.scene.time.now;
  }

  enrage(): void {
    this.flashUntil = this.scene.time.now + RENDER.enrageFlashMs;
  }

  render(alpha: number, timeMs: number): void {
    const s = this.state;
    const b = s.boss;
    const x = Phaser.Math.Linear(this.prevX, s.x, alpha);
    const y = Phaser.Math.Linear(this.prevY, s.y, alpha);
    const feetY = y + s.radius;
    const phase2 = b?.phase === 2;
    this.overlay.clear();
    this.glow.clear();

    // heavy walk: slow bob with a stomp, slight sway
    let lift = 0;
    let tilt = 0;
    let sx = 1;
    let sy = 1;
    const walking = s.action === 'move' && Math.hypot(s.vx, s.vy) > 3;
    if (walking) {
      const t = timeMs * BOSS_FX.walkBobSpeed * (phase2 ? 1.3 : 1);
      lift = Math.abs(Math.sin(t)) * BOSS_FX.walkBobPx;
      tilt = Math.sin(t) * BOSS_FX.walkTiltDeg;
      const stomp = 1 - Math.abs(Math.sin(t)); // at foot-down, a little squash
      sx += stomp * 0.04;
      sy -= stomp * 0.04;
    }
    // Chain Slam wind-up: rise and stretch, growing toward the impact
    if (b?.attack === 'slam' && s.action === 'windup') {
      const k = 1 - s.actionTimer / BOSS.chainSlam.telegraph;
      lift += k * BOSS_FX.slamRaisePx;
      sy += k * BOSS_FX.slamStretch;
      sx -= k * BOSS_FX.slamStretch * 0.5;
    }
    // summon / spiral wind-up: puff up
    if ((b?.attack === 'summon' || b?.attack === 'spiral') && s.action === 'windup') {
      const k = Math.sin(timeMs * 0.03) * 0.03;
      sx += 0.05 + k;
      sy += 0.05 + k;
    }
    // impact squash
    if (this.squashStart >= 0) {
      const t = (timeMs - this.squashStart) / BOSS_FX.slamSquashMs;
      if (t >= 1) this.squashStart = -1;
      else {
        const k = Math.sin(t * Math.PI) * BOSS_FX.slamSquash;
        sx += k;
        sy -= k;
      }
    }
    // stunned after hitting a wall: wobble
    if (s.stunTimer > 0) tilt = Math.sin(timeMs * 0.03) * 6;

    // intro: fade/rise in (no flicker)
    let introK = 1;
    if (s.state === 'spawning') introK = Math.min(1, (timeMs - this.spawnedAt) / BOSS_FX.introFadeMs);

    this.sprite.setPosition(Math.round(x), Math.round(feetY - lift + (1 - introK) * 8));
    this.sprite.setScale(this.baseScale * sx, this.baseScale * sy);
    this.sprite.setAngle(tilt);
    this.sprite.setFlipX(s.facing < 0);
    this.sprite.setAlpha(introK);
    this.sprite.setDepth(feetY);
    this.shadow.setPosition(x, feetY).setDepth(feetY - 0.6).setScale(1 - lift / 40, 1);

    if (this.phase2Key) {
      const key = phase2 ? this.phase2Key : this.baseKey;
      if (this.sprite.texture.key !== key) this.sprite.setTexture(key);
    }
    if (timeMs < this.flashUntil) this.sprite.setTintFill(0xffffff);
    else if (this.tint !== undefined) this.sprite.setTint(this.tint);
    else this.sprite.clearTint();

    // glow pulse (stronger + faster in phase 2)
    const i = phase2 ? 1 : 0;
    const pulse = 0.5 + 0.5 * Math.sin(timeMs * BOSS_FX.glowPulse[i]);
    const glowA = BOSS_FX.glowAlpha[i] * (0.5 + 0.5 * pulse) * introK;
    const cy = feetY - lift - 22;
    this.glow.setDepth(feetY - 0.5);
    for (let ring = 3; ring >= 1; ring--) {
      this.glow.fillStyle(BOSS_FX.glowColor, glowA / ring).fillCircle(x, cy, (BOSS_FX.glowRadius * ring) / 3 + pulse * 3);
    }

    this.drawTelegraphs(x, feetY - lift, timeMs);
    if (s.stunTimer > 0) this.drawDizzy(x, feetY - lift - 50, timeMs);
  }

  destroy(): void {
    this.sprite.destroy();
    this.shadow.destroy();
    this.glow.destroy();
    this.overlay.destroy();
  }

  private drawTelegraphs(x: number, bodyBottom: number, timeMs: number): void {
    const s = this.state;
    const b = s.boss;
    if (!b?.attack || s.action !== 'windup') return;
    const g = this.overlay;
    const blink = 0.6 + 0.4 * Math.sin(timeMs * 0.04);
    switch (b.attack) {
      case 'slam': {
        // red circle where the fist lands, filling up until impact
        const k = 1 - s.actionTimer / BOSS.chainSlam.telegraph;
        const r = BOSS.chainSlam.radius;
        g.setDepth(b.targetY - 20);
        g.fillStyle(BOSS_FX.telegraphRed, 0.12 + 0.25 * k).fillCircle(b.targetX, b.targetY, r * k);
        g.lineStyle(2, BOSS_FX.telegraphRed, 0.9 * blink).strokeCircle(b.targetX, b.targetY, r);
        break;
      }
      case 'spray': {
        // the cone that is about to be swept
        const half = ((BOSS.furnaceSpray.coneDeg / 2) * Math.PI) / 180;
        const len = 90;
        const ox = x;
        const oy = bodyBottom - 22;
        g.setDepth(10_000);
        g.fillStyle(BOSS_FX.telegraphOrange, 0.14 * blink);
        g.slice(ox, oy, len, s.aimAngle - half, s.aimAngle + half, false);
        g.fillPath();
        g.lineStyle(1, BOSS_FX.telegraphOrange, 0.8 * blink);
        g.beginPath();
        g.arc(ox, oy, len, s.aimAngle - half, s.aimAngle + half);
        g.strokePath();
        break;
      }
      case 'charge': {
        // lane as wide as Gravemaw, to the wall it will hit
        const len = rayToWall(this.grid, s.x, s.y, b.angle, 500);
        const w = s.radius * 2;
        const cos = Math.cos(b.angle);
        const sin = Math.sin(b.angle);
        const nx = -sin * (w / 2);
        const ny = cos * (w / 2);
        const ex = s.x + cos * len;
        const ey = s.y + sin * len;
        g.setDepth(s.y - 20);
        g.fillStyle(BOSS_FX.telegraphRed, 0.18 * blink);
        g.fillPoints(
          [
            new Phaser.Math.Vector2(s.x + nx, s.y + ny),
            new Phaser.Math.Vector2(ex + nx, ey + ny),
            new Phaser.Math.Vector2(ex - nx, ey - ny),
            new Phaser.Math.Vector2(s.x - nx, s.y - ny),
          ],
          true,
        );
        g.lineStyle(1, BOSS_FX.telegraphRed, 0.9 * blink).lineBetween(s.x, s.y, ex, ey);
        break;
      }
      case 'spiral': {
        const k = 1 - s.actionTimer / BOSS.spiralBurst.telegraph;
        g.setDepth(10_000);
        g.lineStyle(2, BOSS_FX.telegraphRed, 0.8 * blink).strokeCircle(x, bodyBottom - 22, 10 + k * 20);
        break;
      }
      case 'summon': {
        g.setDepth(10_000);
        for (let i = 0; i < BOSS.summon.count; i++) {
          const a = (i / BOSS.summon.count) * Math.PI * 2 + Math.PI / 2;
          g.lineStyle(1, 0xc89bff, 0.8 * blink).strokeEllipse(
            s.x + Math.cos(a) * BOSS.summon.distance,
            s.y + Math.sin(a) * BOSS.summon.distance + 6,
            18,
            8,
          );
        }
        break;
      }
    }
  }

  private drawDizzy(x: number, y: number, timeMs: number): void {
    const g = this.overlay;
    g.setDepth(10_000);
    for (let i = 0; i < 3; i++) {
      const a = timeMs * 0.008 + (i / 3) * Math.PI * 2;
      g.fillStyle(0xffe08a, 1).fillCircle(x + Math.cos(a) * 9, y + Math.sin(a) * 2.5, 1.5);
    }
  }
}
