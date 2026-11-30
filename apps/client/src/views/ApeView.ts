import Phaser from 'phaser';
import { APE, BOSS_FX, DEG_TO_RAD, RENDER } from '@alaa/shared';
import type { EnemyAttackKind, EnemyState } from '@alaa/shared';
import { PuppetRigView } from '../rig/PuppetRigView';
import type { EnemyLikeView } from './EnemyLikeView';

const TELEGRAPH = 0xff3b2f;
const SWING = 0xffd23f;
const DEATH_TIME = 1.7;

/**
 * Banana Ape (level 3 boss) as an HD puppet. Clips come from the boss state: walk / idle,
 * telegraph clips posed by their progress (punch, pound jump, swing), the banana draw, death.
 * Telegraph drawings from the logic state: punch impact circle, pound landing shadow, swing cone.
 * Phase 2: the banana moves from his back to his hand.
 */
export class ApeView implements EnemyLikeView {
  private readonly puppet: PuppetRigView;
  private readonly shadow: Phaser.GameObjects.Ellipse;
  private readonly overlay: Phaser.GameObjects.Graphics;
  private prevX: number;
  private prevY: number;
  private flashUntil = 0;
  private lastTime = -1;
  private dying = -1;
  private readonly spawnedAt: number;

  constructor(
    private readonly scene: Phaser.Scene,
    private readonly state: EnemyState,
  ) {
    this.prevX = state.x;
    this.prevY = state.y;
    this.spawnedAt = scene.time.now;
    this.shadow = scene.add.ellipse(state.x, state.y, state.radius * 2.8, 8, 0x000000, 0.35);
    this.puppet = new PuppetRigView(scene, 'banana_ape').play('idle');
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
    if (kind !== 'release') return;
    const a = this.state.boss?.attack;
    if (a === 'punch') this.puppet.playOverlay('punch');
    else if (a === 'pound') this.puppet.playOverlay('pound_land');
    else if (a === 'swing') this.puppet.playOverlay('swing');
  }

  die(): void {
    if (this.dying >= 0) return;
    this.dying = 0;
    this.puppet.play('death', { loop: false, mix: 0.05 });
    this.overlay.clear();
  }

  render(alpha: number, timeMs: number): void {
    const s = this.state;
    const b = s.boss;
    const dt = this.lastTime < 0 ? 0 : Math.min(0.1, (timeMs - this.lastTime) / 1000);
    this.lastTime = timeMs;
    const p = this.puppet;
    if (this.dying >= 0) {
      this.dying += dt;
      p.flash = null;
      p.update(dt);
      p.render();
      this.shadow.setAlpha(Math.max(0, 1 - this.dying / DEATH_TIME));
      return;
    }
    const x = Phaser.Math.Linear(this.prevX, s.x, alpha);
    const y = Phaser.Math.Linear(this.prevY, s.y, alpha);
    const feetY = y + s.radius;
    const phase2 = b?.phase === 2;
    const g = this.overlay.clear();
    const k = (total: number): number => (total > 0 ? 1 - s.actionTimer / total : 1);

    // --- clip from state
    const attack = b?.attack ?? null;
    if (attack === 'draw') p.pose('banana_draw', k(APE.draw.duration), 0.05);
    else if (attack === 'punch' && s.action === 'windup') p.pose('punch_windup', k(APE.punch.telegraph));
    else if (attack === 'pound' && s.action === 'windup') p.pose('pound_air', k(b?.phase === 2 ? APE.pound.telegraph[1] : APE.pound.telegraph[0]), 0.05);
    else if (attack === 'swing' && s.action === 'windup') p.pose('swing_windup', k(APE.swing.telegraph));
    else if (s.action === 'move' && Math.hypot(s.vx, s.vy) > 3) p.play('walk', { speed: phase2 ? 1.2 : 1 });
    else p.play('idle');
    // banana: on his back in phase 1, in his hand in phase 2 (the draw clip switches it itself)
    if (attack === 'draw') {
      p.setSlot('banana_back', undefined).setSlot('banana_held', undefined);
    } else {
      p.setSlot('banana_back', phase2 ? null : 'banana_back').setSlot('banana_held', phase2 ? 'banana_held' : null);
    }

    // --- telegraphs (drawn under the ape)
    g.setDepth(feetY - 0.6);
    if (b && s.action === 'windup') {
      if (attack === 'punch') {
        const t = k(APE.punch.telegraph);
        g.fillStyle(TELEGRAPH, 0.12 + 0.25 * t).fillCircle(b.targetX, b.targetY, APE.punch.radius * (0.6 + 0.4 * t));
        g.lineStyle(0.8, TELEGRAPH, 0.8).strokeCircle(b.targetX, b.targetY, APE.punch.radius);
      } else if (attack === 'pound') {
        const t = k(b.phase === 2 ? APE.pound.telegraph[1] : APE.pound.telegraph[0]);
        g.fillStyle(0x000000, 0.2 + 0.35 * t).fillEllipse(b.targetX, b.targetY + s.radius * 0.5, APE.pound.radius * 2 * (0.5 + 0.5 * t), APE.pound.radius * (0.5 + 0.5 * t));
        g.lineStyle(0.8, TELEGRAPH, 0.5 + 0.4 * t).strokeEllipse(b.targetX, b.targetY + s.radius * 0.5, APE.pound.radius * 2, APE.pound.radius);
      } else if (attack === 'swing') {
        const t = k(APE.swing.telegraph);
        const half = (APE.swing.coneDeg / 2) * DEG_TO_RAD;
        g.fillStyle(SWING, 0.12 + 0.22 * t);
        g.slice(s.x, s.y, APE.swing.range, b.angle - half, b.angle + half, false);
        g.fillPath();
        g.lineStyle(0.8, SWING, 0.8);
        g.slice(s.x, s.y, APE.swing.range, b.angle - half, b.angle + half, false);
        g.strokePath();
      }
    }

    // intro: fade/rise in
    let introK = 1;
    if (s.state === 'spawning') introK = Math.min(1, (timeMs - this.spawnedAt) / BOSS_FX.introFadeMs);

    p.x = x;
    p.y = feetY + (1 - introK) * 8;
    p.facing = s.facing;
    p.depth = feetY;
    p.alpha = introK;
    p.flash = timeMs < this.flashUntil ? 0xffffff : null;
    p.tint = s.stunTimer > 0 ? 0xc8c8ff : null;
    p.update(dt);
    p.render();
    // shadow stays on the ground while he jumps
    const air = attack === 'pound' && s.action === 'windup';
    this.shadow.setPosition(x, feetY).setDepth(feetY - 0.7).setScale(air ? 0.7 : 1, 1).setAlpha(introK);
  }

  destroy(): void {
    this.puppet.destroy();
    this.shadow.destroy();
    this.overlay.destroy();
  }
}
