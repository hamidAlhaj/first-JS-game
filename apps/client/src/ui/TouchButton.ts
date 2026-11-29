import Phaser from 'phaser';
import { CooldownRadial } from './CooldownRadial';

export interface TouchButtonConfig {
  x: number;
  y: number;
  radius: number;
  /** Texture key for the icon; when omitted, `label` text is shown. */
  icon?: string;
  label?: string;
  color: number;
}

/**
 * Round on-screen button for touch play. Multi-touch safe: it tracks its own pointer,
 * so holding attack while moving the joystick works.
 */
export class TouchButton extends Phaser.GameObjects.Container {
  private pointerId: number | null = null;
  private readonly bg: Phaser.GameObjects.Arc;
  private icon: Phaser.GameObjects.Image | null = null;
  private readonly iconMaxSize: number;
  private readonly radius: number;
  private cooldown: CooldownRadial | null = null;

  /** Fired on press (for edge-triggered actions such as skill/swap). */
  onPress: (() => void) | null = null;

  constructor(scene: Phaser.Scene, config: TouchButtonConfig) {
    super(scene, config.x, config.y);
    this.bg = scene.add.circle(0, 0, config.radius, config.color, 0.35).setStrokeStyle(2, 0xffffff, 0.6);
    this.add(this.bg);
    this.radius = config.radius;
    this.iconMaxSize = config.radius * 1.3;
    if (config.icon) {
      this.icon = scene.add.image(0, 0, config.icon);
      this.fitIcon();
      this.add(this.icon);
    } else if (config.label) {
      this.add(
        scene.add
          .text(0, 0, config.label, { fontFamily: 'monospace', fontSize: '10px', color: '#ffffff' })
          .setOrigin(0.5)
          .setResolution(4),
      );
    }

    this.setSize(config.radius * 2, config.radius * 2);
    this.setInteractive(new Phaser.Geom.Circle(config.radius, config.radius, config.radius), Phaser.Geom.Circle.Contains);
    this.on(Phaser.Input.Events.GAMEOBJECT_POINTER_DOWN, this.handleDown, this);
    scene.input.on(Phaser.Input.Events.POINTER_UP, this.handleUp, this);
    scene.input.on(Phaser.Input.Events.POINTER_UP_OUTSIDE, this.handleUp, this);
    this.once(Phaser.GameObjects.Events.DESTROY, () => {
      scene.input.off(Phaser.Input.Events.POINTER_UP, this.handleUp, this);
      scene.input.off(Phaser.Input.Events.POINTER_UP_OUTSIDE, this.handleUp, this);
    });
    scene.add.existing(this);
  }

  get isHeld(): boolean {
    return this.pointerId !== null;
  }

  /** Radial cooldown overlay (created on first use). `left` = 0 ready … 1 just used. */
  setCooldown(left: number): void {
    if (!this.cooldown) this.cooldown = new CooldownRadial(this.scene, 0, 0, this.radius, this);
    this.cooldown.set(left);
  }

  /** Replace the icon texture (e.g. current weapon on the swap button). */
  setIcon(textureKey: string): void {
    if (!this.icon || this.icon.texture.key === textureKey) return;
    this.icon.setTexture(textureKey);
    this.fitIcon();
  }

  /** Scale the icon to fit the button, keeping its aspect ratio and whole-pixel scale where possible. */
  private fitIcon(): void {
    if (!this.icon) return;
    const fit = this.iconMaxSize / Math.max(this.icon.width, this.icon.height);
    this.icon.setScale(fit >= 1 ? Math.floor(fit) : fit);
  }

  private handleDown(pointer: Phaser.Input.Pointer): void {
    if (this.pointerId !== null) return;
    this.pointerId = pointer.id;
    this.bg.setFillStyle(this.bg.fillColor, 0.7);
    this.setScale(0.92);
    this.onPress?.();
  }

  private handleUp(pointer: Phaser.Input.Pointer): void {
    if (pointer.id !== this.pointerId) return;
    this.pointerId = null;
    this.bg.setFillStyle(this.bg.fillColor, 0.35);
    this.setScale(1);
  }
}
