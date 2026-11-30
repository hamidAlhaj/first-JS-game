/** Combat rules shared by all weapons and entities. */

/** Auto-aim snaps to the nearest visible enemy within this distance (px). */
export const AUTO_AIM_RANGE = 160;

/** Ray-march step for line-of-sight checks (px). */
export const LOS_STEP = 4;

/** Max bullets alive at once (player + enemy). Pre-allocated pool. */
export const BULLET_POOL_SIZE = 256;

/** Player hurt circle radius (px), centred on the feet hitbox. */
export const PLAYER_HURT_RADIUS = 5;

/** Enemy bullet defaults. */
export const ENEMY_BULLET = {
  speed: 80,
  damage: 100,
  /** Fairness: enemy projectiles never fly faster than this (the player runs at 90 px/s). */
  maxSpeed: 85,
  radius: 4,
  /** Arrows are thinner. */
  arrowRadius: 3,
  lifetime: 4,
} as const;

/** A laser beam hits players within this distance of the beam line (px), plus the hurt radius. */
export const LASER_HALF_WIDTH = 2;

/** Every hit is randomly ±this fraction (seeded RNG), e.g. 300 → 255..345. */
export const DAMAGE_VARIANCE = 0.15;

/** Fairness rules (docs/GAME_DESIGN.md → Enemies → Fairness rules). */
export const FAIRNESS = {
  /** One enemy can hurt by touch at most once per this many seconds. */
  contactInterval: 0.6,
  /** Nothing spawns closer than this to a player, px. */
  minSpawnDistance: 48,
  /** Telegraph floor for damaging attacks, s (checked by the config test). */
  minTelegraph: 0.5,
} as const;
