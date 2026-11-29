import Phaser from 'phaser';
import { createEmptyInputCommand } from '@alaa/shared';
import type { InputCommand } from '@alaa/shared';
import type { VirtualInputState } from '../input/VirtualInputState';

type KeyName = 'up' | 'down' | 'left' | 'right' | 'up2' | 'down2' | 'left2' | 'right2' | 'attack' | 'skill' | 'skill2' | 'swap' | 'swap2';

const KEY_CODES: Record<KeyName, number> = {
  up: Phaser.Input.Keyboard.KeyCodes.W,
  down: Phaser.Input.Keyboard.KeyCodes.S,
  left: Phaser.Input.Keyboard.KeyCodes.A,
  right: Phaser.Input.Keyboard.KeyCodes.D,
  up2: Phaser.Input.Keyboard.KeyCodes.UP,
  down2: Phaser.Input.Keyboard.KeyCodes.DOWN,
  left2: Phaser.Input.Keyboard.KeyCodes.LEFT,
  right2: Phaser.Input.Keyboard.KeyCodes.RIGHT,
  attack: Phaser.Input.Keyboard.KeyCodes.J,
  skill: Phaser.Input.Keyboard.KeyCodes.SPACE,
  skill2: Phaser.Input.Keyboard.KeyCodes.K,
  swap: Phaser.Input.Keyboard.KeyCodes.Q,
  swap2: Phaser.Input.Keyboard.KeyCodes.E,
};

/**
 * Turns keyboard, mouse and on-screen touch controls into one InputCommand per logic tick.
 * The player controller only ever sees InputCommands (the Phase 2 server will receive the same).
 *
 * Desktop: WASD/arrows move, mouse aims, left click or J attacks, right click / Space / K = skill, Q/E = swap.
 * Touch:   joystick moves (aim follows movement), on-screen buttons for attack / skill / swap.
 */
export class InputSystem {
  private readonly keys: Partial<Record<KeyName, Phaser.Input.Keyboard.Key>> = {};
  private skillQueued = false;
  private swapQueued = false;
  private mouseAimActive = false;
  private lastAimAngle = 0;

  constructor(
    private readonly scene: Phaser.Scene,
    private readonly virtual: VirtualInputState,
    private readonly touchMode: boolean,
  ) {
    const keyboard = scene.input.keyboard;
    if (keyboard) {
      for (const name of Object.keys(KEY_CODES) as KeyName[]) {
        this.keys[name] = keyboard.addKey(KEY_CODES[name], true);
      }
      const queueSkill = (): void => {
        this.skillQueued = true;
      };
      const queueSwap = (): void => {
        this.swapQueued = true;
      };
      this.keys.skill?.on('down', queueSkill);
      this.keys.skill2?.on('down', queueSkill);
      this.keys.swap?.on('down', queueSwap);
      this.keys.swap2?.on('down', queueSwap);
    }

    if (!touchMode) {
      scene.input.on(Phaser.Input.Events.POINTER_MOVE, (p: Phaser.Input.Pointer) => {
        if (!p.wasTouch) this.mouseAimActive = true;
      });
      scene.input.on(Phaser.Input.Events.POINTER_DOWN, (p: Phaser.Input.Pointer) => {
        if (p.wasTouch) return;
        this.mouseAimActive = true;
        if (p.rightButtonDown()) this.skillQueued = true;
      });
    }

    // Avoid "stuck" keys when the window loses focus.
    scene.game.events.on(Phaser.Core.Events.BLUR, this.resetKeys, this);
    scene.events.once(Phaser.Scenes.Events.SHUTDOWN, () => {
      scene.game.events.off(Phaser.Core.Events.BLUR, this.resetKeys, this);
    });
  }

  /**
   * Builds the command for this tick. `originX/Y` is the local player's position (for mouse aim).
   * Edge-triggered actions (skill, swap) are consumed here.
   */
  sample(tick: number, originX: number, originY: number): InputCommand {
    const cmd = createEmptyInputCommand(tick);

    // movement: keyboard, overridden by the joystick when it is in use
    let mx = (this.down('right', 'right2') ? 1 : 0) - (this.down('left', 'left2') ? 1 : 0);
    let my = (this.down('down', 'down2') ? 1 : 0) - (this.down('up', 'up2') ? 1 : 0);
    if (this.virtual.moveX !== 0 || this.virtual.moveY !== 0) {
      mx = this.virtual.moveX;
      my = this.virtual.moveY;
    }
    const len = Math.hypot(mx, my);
    if (len > 1) {
      mx /= len;
      my /= len;
    }
    cmd.moveX = mx;
    cmd.moveY = my;

    // aim: mouse on desktop (once it has been used), otherwise the movement direction
    if (!this.touchMode && this.mouseAimActive) {
      const pointer = this.scene.input.activePointer;
      const world = pointer.positionToCamera(this.scene.cameras.main) as Phaser.Math.Vector2;
      this.lastAimAngle = Math.atan2(world.y - originY, world.x - originX);
    } else if (mx !== 0 || my !== 0) {
      this.lastAimAngle = Math.atan2(my, mx);
    }
    cmd.aimAngle = this.lastAimAngle;

    const pointer = this.scene.input.activePointer;
    const mouseAttack = !this.touchMode && !pointer.wasTouch && pointer.leftButtonDown();
    cmd.attack = this.down('attack') || mouseAttack || this.virtual.attackHeld;

    cmd.skill = this.skillQueued || this.virtual.skillQueued;
    cmd.swap = this.swapQueued || this.virtual.swapQueued;
    this.skillQueued = false;
    this.swapQueued = false;
    this.virtual.skillQueued = false;
    this.virtual.swapQueued = false;
    return cmd;
  }

  private down(...names: KeyName[]): boolean {
    return names.some((n) => this.keys[n]?.isDown === true);
  }

  private resetKeys(): void {
    this.scene.input.keyboard?.resetKeys();
    this.virtual.reset();
    this.skillQueued = false;
    this.swapQueued = false;
  }
}
