import Phaser from 'phaser';
import { DEG_TO_RAD, RENDER, SURGE_FX, getWeapon } from '@alaa/shared';
import type { HeroConfig, PlayerState } from '@alaa/shared';
import { weaponTexture } from '../assets/entityTextures';
import { textureDisplayScale } from '../assets/manifest';
import { PuppetRigView } from '../rig/PuppetRigView';

const RECOIL_PX = 2;
const RAD_TO_DEG = 180 / Math.PI;

/**
 * Displays a PlayerState as the Alaa puppet (HD, docs/ART_PIPELINE_2D.md §6.1). Holds no gameplay
 * data: clips are chosen from the state (idle / run / dash / death) plus one-shot events (hit),
 * and the front arm + weapon follow `aimAngle` procedurally. Remote players work the same way.
 */
export class PlayerView {
  private kneeling = false;
  private thrown = -1;
  readonly puppet: PuppetRigView;
  private readonly shadow: Phaser.GameObjects.Ellipse;
  private readonly weapon: Phaser.GameObjects.Image;
  private prevX: number;
  private prevY: number;
  private lastTime = -1;

  private swingStart = -1;
  private swingDuration = 0;
  private swingAngle = 0;
  private swingHalfArc = 0;
  private recoilUntil = 0;

  constructor(
    private readonly scene: Phaser.Scene,
    private readonly state: PlayerState,
    private readonly hero: HeroConfig,
  ) {
    this.prevX = state.x;
    this.prevY = state.y;
    this.shadow = scene.add.ellipse(state.x, state.y, hero.hitboxWidth + 4, 4, 0x000000, 0.3);
    this.puppet = new PuppetRigView(scene, 'alaa').play('idle');
    this.weapon = scene.add.image(state.x, state.y, weaponTexture(state.weapons[state.activeSlot])).setOrigin(0.2, 0.5);
  }

  /** Camera follow target (at the feet). */
  get anchor(): Phaser.GameObjects.Zone {
    return this.puppet.anchor;
  }

  /** Call at the start of every logic step, before the state changes. */
  capturePrevious(): void {
    this.prevX = this.state.x;
    this.prevY = this.state.y;
  }

  /** Visual sword sweep across the slash arc. */
  playSwing(angle: number, arcDeg: number): void {
    const weapon = getWeapon(this.state.weapons[this.state.activeSlot]);
    this.swingStart = this.scene.time.now;
    this.swingDuration = (weapon?.kind === 'melee' ? weapon.activeTime : 0.12) * 1000;
    this.swingAngle = angle;
    this.swingHalfArc = (arcDeg / 2) * DEG_TO_RAD;
  }

  playRecoil(): void {
    this.recoilUntil = this.scene.time.now + RENDER.muzzleFlashMs;
  }

  playHit(): void {
    this.puppet.playOverlay('hit');
  }

  /** Golden Surge afterimage. */
  ghost(): void {
    this.puppet.ghost(SURGE_FX.dashTint, 0.5, 220, this.puppet.depth - 0.01);
  }

  /** Call every render frame. `alpha` is the fixed-timestep interpolation factor (0..1). */
  render(alpha: number, timeMs: number): void {
    const s = this.state;
    const dt = this.lastTime < 0 ? 0 : Math.min(0.1, (timeMs - this.lastTime) / 1000);
    this.lastTime = timeMs;
    const x = Phaser.Math.Linear(this.prevX, s.x, alpha);
    const y = Phaser.Math.Linear(this.prevY, s.y, alpha);
    const feetY = y + this.hero.hitboxHeight / 2;
    const dead = s.state !== 'alive';
    const dashing = s.skillTimer > 0;
    const p = this.puppet;

    const stone = s.stoneTimer > 0;
    if (this.thrown >= 0) {
      // the scripted defeat: flung up and away, spinning
      this.thrown += dt;
      p.play('death', { loop: false });
    } else if (this.kneeling) p.pose('death', 0.3, 0.2);
    else if (dead) p.play('death', { loop: false });
    else if (dashing) p.play('dash', { mix: 0.05 });
    else if (s.moving) p.play('run', { speed: s.pushTimer > 0 ? 0.4 : 1 });
    else p.play('idle', { mix: 0.18 });

    // aim: current weapon angle (sweeps during a sword slash)
    let angle = s.aimAngle;
    const swingT = this.swingStart >= 0 ? (timeMs - this.swingStart) / this.swingDuration : 1;
    if (swingT < 1) angle = this.swingAngle + Phaser.Math.Linear(-this.swingHalfArc, this.swingHalfArc, swingT) * s.facing;
    else this.swingStart = -1;

    if (!dead) {
      // screen angle → rig angle (y up, mirrored when facing left); the arm's rest pose points down (-90°)
      const rigAngle = Math.atan2(-Math.sin(angle), s.facing * Math.cos(angle)) * RAD_TO_DEG;
      const armRot = Phaser.Math.Clamp(rigAngle, -110, 110) + 90;
      p.addBoneRotation('arm_upper_front', armRot);
      p.addBoneRotation('head', Phaser.Math.Clamp(rigAngle * 0.25, -12, 14));
    }

    p.x = x;
    p.y = feetY;
    p.lift = this.thrown >= 0 ? this.thrown * 220 : 0;
    p.facing = s.facing;
    p.depth = feetY;
    p.update(stone ? 0 : dt);
    // invulnerability blink, golden glow while dashing
    const blinkOff = !dashing && !dead && s.invulnTimer > 0 && Math.floor(timeMs / RENDER.blinkPeriodMs) % 2 === 0;
    p.alpha = this.thrown >= 0 ? Math.max(0, 1 - this.thrown) : blinkOff ? 0.3 : 1;
    // Wadjet's stone gaze: grey and frozen; Neith's net: a pale tint
    p.tint = stone ? 0x9a9488 : s.rootTimer > 0 ? 0xe0d090 : dashing ? SURGE_FX.dashTint : null;
    p.render();

    this.shadow.setPosition(x, feetY).setDepth(feetY - 0.5);
    this.renderWeapon(angle, timeMs, dead, feetY);
  }

  /** Level 11 secret ending: Alaa kneels before Amistab. */
  setKneeling(on: boolean): void {
    this.kneeling = on;
  }

  /** Level 11 scripted defeat: thrown into the air. */
  setThrown(on: boolean): void {
    this.thrown = on ? 0 : -1;
  }

  destroy(): void {
    this.puppet.destroy();
    this.shadow.destroy();
    this.weapon.destroy();
  }

  private renderWeapon(angle: number, timeMs: number, dead: boolean, feetY: number): void {
    const s = this.state;
    this.weapon.setVisible(!dead);
    if (dead) return;
    const key = weaponTexture(s.weapons[s.activeSlot]);
    if (this.weapon.texture.key !== key) this.weapon.setTexture(key);
    const grip = this.puppet.bonePosition('weapon_grip');
    const recoil = timeMs < this.recoilUntil ? RECOIL_PX : 0;
    const scale = textureDisplayScale(key);
    this.weapon
      .setPosition(grip.x - Math.cos(angle) * recoil, grip.y - Math.sin(angle) * recoil)
      .setRotation(angle)
      .setScale(scale, Math.cos(angle) < 0 ? -scale : scale)
      .setAlpha(this.puppet.alpha)
      // in front of the body when aiming down, behind when aiming up
      .setDepth(feetY + (Math.sin(angle) >= 0 ? 0.05 : -0.05));
  }
}
