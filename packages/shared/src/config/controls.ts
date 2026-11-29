/** Input / on-screen control layout (in 480x270 game pixels). */

/** Movement input below this length is treated as zero (stick drift). */
export const MOVE_DEADZONE = 0.15;

export const JOYSTICK = {
  /** Max thumb travel from the base centre. */
  radius: 24,
  /** The joystick can start anywhere on this fraction of the screen width (left side). */
  activeAreaWidth: 0.5,
  /** Where the idle joystick rests when nobody touches it. */
  restX: 64,
  restY: 206,
  /** Opacity of the joystick while idle / while held. */
  idleAlpha: 0.35,
  activeAlpha: 0.9,
} as const;

/** Joystick size setting → scale of the joystick (radius and art). */
export const JOYSTICK_SIZE_SCALE = { small: 0.8, medium: 1, large: 1.25 } as const;

/** On-screen buttons, bottom-right. Positions are button centres. */
export const TOUCH_BUTTONS = {
  attack: { x: 432, y: 222, radius: 26 },
  skill: { x: 378, y: 238, radius: 18 },
  swap: { x: 448, y: 166, radius: 15 },
} as const;
