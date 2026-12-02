/** Pickups dropped by enemies (values are design choices, see docs/DECISIONS.md). */
export const LOOT = {
  ammoBoxValue: 4,
  coinValue: 1,
  potionHeal: 200,
  /** An armor piece restores this much armor (shield). */
  armorValue: 150,
  /** Pickups start flying to a player closer than this, px. */
  magnetRange: 40,
  /** Speed while flying to the player, px/s (accelerates from 0). */
  magnetSpeed: 220,
  magnetAcceleration: 600,
  /** Collected when this close, px. */
  collectRadius: 6,
  /** Initial scatter speed range when dropped, px/s. */
  scatterMin: 30,
  scatterMax: 80,
  /** Scatter slows down with this rate (1/s). */
  scatterDecay: 6,
} as const;
