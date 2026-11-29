import type { LevelHazard } from './levels';

/** Ice (level 2): movement eases toward the wanted velocity instead of snapping to it. */
export const ICE = {
  /** How fast velocity follows input on ice (1/s). Lower = more slippery. */
  acceleration: 2.5,
} as const;

/** Lava (level 3): standing on it burns. */
export const LAVA = {
  damage: 1,
  /** One damage per this many seconds of standing on lava. */
  interval: 1,
} as const;

export interface HazardPatchRule {
  /** Patches per combat room, [min, max]. */
  readonly count: readonly [number, number];
  /** Patch width/height in tiles, [min, max]. */
  readonly size: readonly [number, number];
  /** Keep the doorway cross (centre rows/cols ± this many tiles) free, so paths never require crossing it. */
  readonly keepLanesClear: number;
}

/** Hazard patches placed in combat rooms by the dungeon generator. */
export const HAZARD_PATCHES: Readonly<Record<Exclude<LevelHazard, 'none'>, HazardPatchRule>> = {
  ice: { count: [2, 4], size: [3, 6], keepLanesClear: 0 },
  lava: { count: [3, 4], size: [3, 5], keepLanesClear: 2 },
};
