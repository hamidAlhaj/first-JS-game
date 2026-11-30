import Phaser from 'phaser';
import VirtualJoystick from 'phaser3-rex-plugins/plugins/virtualjoystick.js';
import { GAME_WIDTH, JOYSTICK, JOYSTICK_SIZE_SCALE, TOUCH_BUTTONS } from '@alaa/shared';
import { SaveManager } from '../save/SaveManager';
import { TextureKeys, textureDisplayScale } from '../assets/manifest';
import { TouchButton } from '../ui/TouchButton';
import type { VirtualInputState } from './VirtualInputState';

/** The part of rex's (untyped) internal touch cursor we use to grab a pointer immediately. */
interface TouchCursorInternals {
  touchCursor?: { onKeyDownStart?: (pointer: Phaser.Input.Pointer) => void };
}

/**
 * On-screen controls for touch devices: a floating joystick on the left half
 * (appears where the thumb lands) and attack / skill / swap buttons bottom-right.
 * Writes into a VirtualInputState that the InputSystem reads.
 */
export class TouchControls {
  private readonly joystick: VirtualJoystick;
  private readonly sizeScale: number;
  private readonly base: Phaser.GameObjects.Image;
  private readonly thumb: Phaser.GameObjects.Image;
  private readonly attack: TouchButton;
  readonly skill: TouchButton;
  readonly swap: TouchButton;

  constructor(
    private readonly scene: Phaser.Scene,
    private readonly state: VirtualInputState,
  ) {
    // joystick size from Settings (small / medium / large)
    this.sizeScale = JOYSTICK_SIZE_SCALE[SaveManager.settings.joystickSize];
    this.base = scene.add.image(0, 0, TextureKeys.JoystickBase).setScale(this.sizeScale * textureDisplayScale(TextureKeys.JoystickBase));
    this.thumb = scene.add.image(0, 0, TextureKeys.JoystickThumb).setScale(this.sizeScale * textureDisplayScale(TextureKeys.JoystickThumb));
    this.joystick = new VirtualJoystick(scene, {
      x: JOYSTICK.restX,
      y: JOYSTICK.restY,
      radius: JOYSTICK.radius * this.sizeScale,
      base: this.base,
      thumb: this.thumb,
      forceMin: 0,
    });
    this.setJoystickAlpha(JOYSTICK.idleAlpha);
    this.joystick.on('pointerup', () => {
      this.joystick.setPosition(JOYSTICK.restX, JOYSTICK.restY);
      this.setJoystickAlpha(JOYSTICK.idleAlpha);
    });

    // Floating joystick: a touch anywhere on the left part of the screen re-centres it there.
    scene.input.on(Phaser.Input.Events.POINTER_DOWN, this.handlePointerDown, this);

    this.attack = new TouchButton(scene, { ...TOUCH_BUTTONS.attack, label: 'ATK', color: 0xe63946 });
    this.skill = new TouchButton(scene, { ...TOUCH_BUTTONS.skill, icon: TextureKeys.IconSkill, color: 0xff9f1c });
    // The swap button shows the weapon currently in hand (updated by the HUD).
    this.swap = new TouchButton(scene, { ...TOUCH_BUTTONS.swap, icon: TextureKeys.OldPistol, color: 0x5a5a6e });
    this.skill.onPress = () => {
      this.state.skillQueued = true;
    };
    this.swap.onPress = () => {
      this.state.swapQueued = true;
    };

    scene.events.once(Phaser.Scenes.Events.SHUTDOWN, () => this.destroy());
  }

  /** Call every frame. */
  update(): void {
    const radius = JOYSTICK.radius * this.sizeScale;
    const force = Math.min(this.joystick.force, radius) / radius;
    if (this.joystick.pointer && force > 0) {
      this.state.moveX = Math.cos(this.joystick.rotation) * force;
      this.state.moveY = Math.sin(this.joystick.rotation) * force;
    } else {
      this.state.moveX = 0;
      this.state.moveY = 0;
    }
    this.state.attackHeld = this.attack.isHeld;
  }

  destroy(): void {
    this.scene.input.off(Phaser.Input.Events.POINTER_DOWN, this.handlePointerDown, this);
    this.joystick.destroy();
    this.state.reset();
  }

  private handlePointerDown(pointer: Phaser.Input.Pointer): void {
    const p = pointer.positionToCamera(this.scene.cameras.main) as Phaser.Math.Vector2;
    if (this.joystick.pointer || p.x > GAME_WIDTH * JOYSTICK.activeAreaWidth) return;
    this.joystick.setPosition(p.x, p.y);
    this.setJoystickAlpha(JOYSTICK.activeAlpha);
    (this.joystick as unknown as TouchCursorInternals).touchCursor?.onKeyDownStart?.(pointer);
  }

  private setJoystickAlpha(alpha: number): void {
    this.base.setAlpha(alpha);
    this.thumb.setAlpha(alpha);
  }
}
