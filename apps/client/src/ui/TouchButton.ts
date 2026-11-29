import Phaser from 'phaser';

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

  /** Fired on press (for edge-triggered actions such as skill/swap). */
  onPress: (() => void) | null = null;

  constructor(scene: Phaser.Scene, config: TouchButtonConfig) {
    super(scene, config.x, config.y);
    this.bg = scene.add.circle(0, 0, config.radius, config.color, 0.35).setStrokeStyle(2, 0xffffff, 0.6);
    this.add(this.bg);
    if (config.icon) {
      this.icon = scene.add.image(0, 0, config.icon);
      const size = config.radius * 1.3;
      this.icon.setDisplaySize(size, size);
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

  /** Replace the icon texture (e.g. current weapon on the swap button, step 3). */
  setIcon(textureKey: string): void {
    this.icon?.setTexture(textureKey);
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
