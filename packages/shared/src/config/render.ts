/**
 * Presentation numbers (no gameplay effect). Logic positions are on the ground plane
 * (feet); these lift things visually so they appear at hand / chest height.
 */
export const RENDER = {
  /** Bullets are drawn this many px above their logic position. */
  bulletLift: 7,
  /** Held weapon pivot, relative to the player's logic position. */
  weaponHoldX: 2,
  weaponHoldY: -7,
  /** Muzzle flash lifetime, ms. */
  muzzleFlashMs: 60,
  /** Sword slash arc fade, ms. */
  slashFadeMs: 140,
  /** Invulnerability blink period, ms. */
  blinkPeriodMs: 80,
  /** Enemy hit flash, ms. */
  hitFlashMs: 80,
  /** Floating damage numbers. */
  damageNumberRisePx: 14,
  damageNumberMs: 600,
  damageNumberPool: 32,
  /** Short spark when a bullet hits a wall or is cut. */
  sparkMs: 120,
  sparkPool: 32,
} as const;

/** HUD layout (480x270 screen px). */
export const HUD = {
  x: 6,
  y: 6,
  barWidth: 64,
  barHeight: 7,
  barGap: 3,
  coinX: 474,
  coinY: 8,
  /** Desktop weapon slot box (bottom-right). */
  weaponSlotX: 448,
  weaponSlotY: 240,
  weaponSlotSize: 30,
} as const;
