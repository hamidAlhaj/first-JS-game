import Phaser from 'phaser';
import { ASHFANG, BOSS_FX, DEG_TO_RAD, RENDER } from '@alaa/shared';
import type { EnemyAttackKind, EnemyState } from '@alaa/shared';
import { PuppetRigView } from '../rig/PuppetRigView';
import type { EnemyLikeView } from './EnemyLikeView';

const FLASH = 0xffb03f;
const DEATH_TIME = 1.6;

/**
 * Ashfang (level 8): a wild four-legged puppet. Telegraphs are short on purpose: a quick orange
 * flash on the body (crouch pose) plus a small hint of the move — the pounce spot, the bite spot,
 * the breath cone or the dash direction. Berserk tints it red; Howl makes the mane flare.
 */
export class AshfangView implements EnemyLikeView {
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
    this.shadow = scene.add.ellipse(state.x, state.y, state.radius * 3.4, 8, 0x000000, 0.35);
    this.puppet = new PuppetRigView(scene, 'ashfang').play('idle');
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
    if (kind === 'slam' && this.state.boss?.attack === 'bite') this.puppet.playOverlay('bite');
  }

  die(): void {
    if (this.dying >= 0) return;
    this.dying = 0;
    this.puppet.play('death', { loop: false, mix: 0.08 });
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
    const speed = Math.hypot(s.vx, s.vy);
    const move = b?.attack ?? null;
    const g = this.overlay.clear();
    g.setDepth(feetY - 0.6);

    // --- clip from state
    if (s.action === 'windup') p.pose('crouch', 1 - s.actionTimer / 0.3, 0.04);
    else if (move === 'pounce') p.play('leap', { mix: 0.05 });
    else if (move === 'breath') p.play('breath', { mix: 0.05 });
    else if (move === 'howl') p.play('howl', { loop: false, mix: 0.05 });
    else if (move === 'bite' && (b?.step ?? 0) % 2 === 1) p.pose('bite', 0.3, 0.02);
    else if (speed > 4) p.play('run', { speed: Phaser.Math.Clamp(speed / 120, 0.7, 2.2) });
    else p.play('idle');

    // --- short telegraph hints
    const flashing = s.action === 'windup' && Math.floor(timeMs / 60) % 2 === 0;
    if (b && s.action === 'windup') {
      const a = b.angle;
      if (move === 'pounce') {
        g.lineStyle(1, FLASH, 0.9).strokeCircle(b.targetX, b.targetY, ASHFANG.pounce.radius);
      } else if (move === 'breath') {
        const half = (((b.path[0] ?? 70) / 2) * DEG_TO_RAD) as number;
        g.fillStyle(FLASH, 0.2);
        g.slice(s.x, s.y, ASHFANG.breath.range, a - half, a + half, false);
        g.fillPath();
      } else if (move === 'howl') {
        g.lineStyle(1, FLASH, 0.8).strokeCircle(s.x, s.y - 10, 18);
      } else {
        g.lineStyle(1.2, FLASH, 0.8).lineBetween(s.x, s.y, s.x + Math.cos(a) * 40, s.y + Math.sin(a) * 40);
      }
    }
    if (b && move === 'bite' && (b.step ?? 0) % 2 === 0 && s.action === 'attack') {
      g.lineStyle(1, FLASH, 0.9).strokeCircle(b.targetX, b.targetY, ASHFANG.bite.radius);
    }

    let introK = 1;
    if (s.state === 'spawning') introK = Math.min(1, (timeMs - this.spawnedAt) / BOSS_FX.introFadeMs);
    p.x = x;
    p.y = feetY;
    p.facing = Math.abs(s.vx) > 6 ? (s.vx < 0 ? -1 : 1) : s.facing;
    p.depth = feetY;
    p.alpha = introK;
    p.flash = timeMs < this.flashUntil ? 0xffffff : flashing ? FLASH : null;
    p.tint = b?.phase === 2 ? 0xff9a9a : s.auxTimer > 0 ? 0xffd0a0 : null;
    p.update(dt);
    p.render();
    this.shadow.setPosition(x, feetY).setDepth(feetY - 0.7).setAlpha(introK).setScale(move === 'pounce' && s.action === 'attack' ? 0.7 : 1, 1);
  }

  destroy(): void {
    this.puppet.destroy();
    this.shadow.destroy();
    this.overlay.destroy();
  }
}
