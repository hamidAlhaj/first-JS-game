import Phaser from 'phaser';
import { ACOLYTE, BOSS_FX, RENDER } from '@alaa/shared';
import type { EnemyAttackKind, EnemyState } from '@alaa/shared';
import { weaponTexture } from '../assets/entityTextures';
import { textureDisplayScale } from '../assets/manifest';
import { PuppetRigView } from '../rig/PuppetRigView';
import type { EnemyLikeView } from './EnemyLikeView';

const RAD_TO_DEG = 180 / Math.PI;
const SHIELD = 0x9fdcff;
const DEATH_TIME = 1.3;

/**
 * Frost Acolyte (level 6 boss): a human puppet like Alaa holding the same Old Pistol (enemy
 * version). Frost shield bubble while his guardians live, muzzle glow before each burst (the
 * telegraph), running when he flees, kneeling when caught.
 */
export class AcolyteView implements EnemyLikeView {
  private readonly puppet: PuppetRigView;
  private readonly shadow: Phaser.GameObjects.Ellipse;
  private readonly weapon: Phaser.GameObjects.Image;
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
    this.shadow = scene.add.ellipse(state.x, state.y, 12, 4, 0x000000, 0.3);
    this.puppet = new PuppetRigView(scene, 'frost_acolyte').play('idle');
    const key = weaponTexture('old_pistol');
    this.weapon = scene.add.image(state.x, state.y, key).setOrigin(0.2, 0.5).setTint(0xbfe6ff);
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
    if (this.state.boss && this.state.boss.stage !== 6) this.puppet.playOverlay('hit');
  }

  enrage(): void {
    this.flashUntil = this.scene.time.now + RENDER.enrageFlashMs;
  }

  onAttack(_kind: EnemyAttackKind | 'release'): void {}

  die(): void {
    if (this.dying >= 0) return;
    this.dying = 0;
    this.puppet.play('death', { loop: false, mix: 0.1 });
    this.weapon.setVisible(false);
    this.overlay.clear();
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
      this.shadow.setAlpha(Math.max(0, 1 - this.dying / DEATH_TIME));
      return;
    }
    const x = Phaser.Math.Linear(this.prevX, s.x, alpha);
    const y = Phaser.Math.Linear(this.prevY, s.y, alpha);
    const feetY = y + s.radius;
    const stage = s.boss?.stage ?? 0;
    const fleeing = stage === 2 || stage === 5;
    const moving = Math.hypot(s.vx, s.vy) > 3;

    if (stage === 6) p.play('caught', { loop: false });
    else if (moving) p.play('run', { speed: fleeing ? 1.2 : 0.8 });
    else p.play('idle');

    // facing: where he runs while fleeing, otherwise toward the player
    const facing: 1 | -1 = fleeing && Math.abs(s.vx) > 2 ? (s.vx < 0 ? -1 : 1) : s.facing;
    const aim = fleeing ? (facing > 0 ? 0 : Math.PI) : s.aimAngle;
    if (stage !== 6) {
      const rigAngle = Math.atan2(-Math.sin(aim), facing * Math.cos(aim)) * RAD_TO_DEG;
      p.addBoneRotation('arm_upper_front', Phaser.Math.Clamp(rigAngle, -110, 110) + 90);
    }

    let introK = 1;
    if (s.state === 'spawning') introK = Math.min(1, (timeMs - this.spawnedAt) / BOSS_FX.introFadeMs);
    p.x = x;
    p.y = feetY;
    p.facing = facing;
    p.depth = feetY;
    p.alpha = introK;
    p.flash = timeMs < this.flashUntil ? 0xffffff : null;
    p.update(dt);
    p.render();
    this.shadow.setPosition(x, feetY).setDepth(feetY - 0.5).setAlpha(introK);

    // the pistol in his front hand
    const grip = p.bonePosition('weapon_grip');
    const key = this.weapon.texture.key;
    const ds = textureDisplayScale(key);
    this.weapon
      .setVisible(stage !== 6)
      .setPosition(grip.x, grip.y)
      .setRotation(aim)
      .setScale(ds, Math.cos(aim) < 0 ? -ds : ds)
      .setAlpha(introK)
      .setDepth(feetY + 0.05);

    const g = this.overlay.clear();
    g.setDepth(feetY + 0.1);
    // frost shield while the guardians live
    if (s.shielded) {
      const pulse = 0.5 + 0.5 * Math.sin(timeMs * 0.005);
      g.fillStyle(SHIELD, 0.12 + 0.08 * pulse).fillCircle(x, y - 6, 16);
      g.lineStyle(1, SHIELD, 0.6 + 0.3 * pulse).strokeCircle(x, y - 6, 16);
    }
    // aim telegraph: the muzzle glows brighter until the burst
    if (s.action === 'windup' && !s.shielded) {
      const k = 1 - s.actionTimer / ACOLYTE.pistol.telegraph;
      const mx = grip.x + Math.cos(aim) * 5;
      const my = grip.y + Math.sin(aim) * 5;
      g.fillStyle(0xff3df2, 0.3 + 0.5 * k).fillCircle(mx, my, 1.5 + 2 * k);
    }
  }

  destroy(): void {
    this.puppet.destroy();
    this.shadow.destroy();
    this.weapon.destroy();
    this.overlay.destroy();
  }
}
