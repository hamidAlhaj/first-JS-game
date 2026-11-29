/**
 * Shared mailbox between the on-screen touch controls (UIScene) and the InputSystem (GameScene).
 * Touch controls write it every frame; the InputSystem reads it once per logic tick.
 */
export class VirtualInputState {
  /** Joystick vector, each axis in [-1, 1]. */
  moveX = 0;
  moveY = 0;
  attackHeld = false;
  /** Edge-triggered actions: set on press, cleared when the InputSystem consumes them. */
  skillQueued = false;
  swapQueued = false;

  reset(): void {
    this.moveX = 0;
    this.moveY = 0;
    this.attackHeld = false;
    this.skillQueued = false;
    this.swapQueued = false;
  }
}
