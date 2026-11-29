import Phaser from 'phaser';
import { DEG_TO_RAD, RENDER, SURGE_FX, getWeapon } from '@alaa/shared';
import type { HeroConfig, PlayerState } from '@alaa/shared';
import { weaponTexture } from '../assets/entityTextures';

const RUN_BOB_PX = 1;
const RUN_BOB_SPEED = 0.025;
const RECOIL_PX = 2;

/**
 * Displays a PlayerState (body, shadow, held weapon). Holds no gameplay data:
 * it reads the state and interpolates between the previous and current logic step.
 */
export class PlayerView {
  readonly sprite: Phaser.GameObjects.Sprite;
  private readonly shadow: Phaser.GameObjects.Ellipse;
  private readonly weapon: Phaser.GameObjects.Image;
  private prevX: number;
  private prevY: number;
  private readonly hasAnims: boolean;

  private swingStart = -1;
  private swingDuration = 0;
  private swingAngle = 0;
  private swingHalfArc = 0;
  private recoilUntil = 0;

  constructor(
    private readonly scene: Phaser.Scene,
    private readonly state: PlayerState,
    private readonly hero: HeroConfig,
    textureKey: string,
  ) {
    this.prevX = state.x;
    this.prevY = state.y;
    this.shadow = scene.add.ellipse(state.x, state.y, hero.hitboxWidth + 2, 4, 0x000000, 0.35);
    this.sprite = scene.add.sprite(state.x, state.y, textureKey).setOrigin(0.5, 1);
    this.weapon = scene.add.image(state.x, state.y, weaponTexture(state.weapons[state.activeSlot])).setOrigin(0.2, 0.5);
    // Placeholders have no Aseprite data, so only ask when the JSON was actually loaded.
    this.hasAnims =
      scene.cache.json.exists(textureKey) && this.sprite.anims.createFromAseprite(textureKey).length > 0;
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

  /** Call every render frame. `alpha` is the fixed-timestep interpolation factor (0..1). */
  render(alpha: number, timeMs: number): void {
    const s = this.state;
    const x = Phaser.Math.Linear(this.prevX, s.x, alpha);
    const y = Phaser.Math.Linear(this.prevY, s.y, alpha);
    const feetY = y + this.hero.hitboxHeight / 2;
    const dead = s.state !== 'alive';

    let bob = 0;
    if (this.hasAnims) {
      this.sprite.play(dead ? 'death' : s.moving ? 'run' : 'idle', true);
    } else if (s.moving) {
      bob = Math.round(Math.abs(Math.sin(timeMs * RUN_BOB_SPEED)) * -RUN_BOB_PX);
    }

    this.sprite.setPosition(x, feetY + bob);
    this.sprite.setFlipX(s.facing < 0);
    this.sprite.setDepth(feetY);
    this.sprite.setAngle(dead && !this.hasAnims ? 90 : 0);
    // invulnerability blink
    const dashing = s.skillTimer > 0;
    const blinkOff = !dashing && s.invulnTimer > 0 && Math.floor(timeMs / RENDER.blinkPeriodMs) % 2 === 0;
    this.sprite.setAlpha(blinkOff ? 0.25 : 1);
    // golden glow while the Golden Surge dash is active
    if (dashing) this.sprite.setTint(SURGE_FX.dashTint);
    else this.sprite.clearTint();
    this.shadow.setPosition(x, feetY);
    this.shadow.setDepth(feetY - 0.5);

    this.renderWeapon(x, y, feetY, timeMs, dead);
  }

  destroy(): void {
    this.sprite.destroy();
    this.shadow.destroy();
    this.weapon.destroy();
  }

  private renderWeapon(x: number, y: number, feetY: number, timeMs: number, dead: boolean): void {
    const s = this.state;
    this.weapon.setVisible(!dead);
    if (dead) return;
    this.weapon.setTexture(weaponTexture(s.weapons[s.activeSlot]));

    let angle = s.aimAngle;
    const swingT = this.swingStart >= 0 ? (timeMs - this.swingStart) / this.swingDuration : 1;
    if (swingT < 1) {
      // sweep from one edge of the arc to the other, top-to-bottom on the facing side
      const dir = s.facing;
      angle = this.swingAngle + Phaser.Math.Linear(-this.swingHalfArc, this.swingHalfArc, swingT) * dir;
    } else {
      this.swingStart = -1;
    }

    const recoil = timeMs < this.recoilUntil ? RECOIL_PX : 0;
    const px = x + RENDER.weaponHoldX * s.facing - Math.cos(angle) * recoil;
    const py = y + RENDER.weaponHoldY - Math.sin(angle) * recoil;
    this.weapon.setPosition(px, py);
    this.weapon.setRotation(angle);
    this.weapon.setFlipY(Math.cos(angle) < 0);
    this.weapon.setAlpha(this.sprite.alpha);
    // in front of the body when aiming down, behind when aiming up
    this.weapon.setDepth(feetY + (Math.sin(angle) >= 0 ? 0.25 : -0.25));
  }
}
