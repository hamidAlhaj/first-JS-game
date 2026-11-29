/**
 * One tick of player intent. Produced by keyboard/mouse/joystick on the client,
 * consumed by the player controller — and later sent to the server unchanged.
 */
export interface InputCommand {
  /** Logic tick this command belongs to (for server reconciliation in Phase 2). */
  tick: number;
  /** Movement direction, each axis in [-1, 1]; length <= 1. */
  moveX: number;
  moveY: number;
  /** Aim direction in radians (0 = right, clockwise in screen space). */
  aimAngle: number;
  attack: boolean;
  skill: boolean;
  swap: boolean;
}

export function createEmptyInputCommand(tick = 0): InputCommand {
  return { tick, moveX: 0, moveY: 0, aimAngle: 0, attack: false, skill: false, swap: false };
}
