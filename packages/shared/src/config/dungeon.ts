import type { DropTable } from './enemies';

/** Dungeon layout and room rules (see docs/DECISIONS.md, step 5). */
export const DUNGEON = {
  /** Each layout cell is this many tiles square; one room sits centred in a cell. */
  cellTiles: 32,
  /** Corridor width in tiles (odd, so it has a centre line). */
  corridorWidth: 3,
  /** Layout grid is (ceil(sqrt(rooms)) + this) cells on a side. */
  layoutPadding: 2,
  /** The exit/boss room must be at least this many rooms away from the start. */
  minEndDepth: 3,
  /** Maze levels: the final room is at least this many rooms past the arena. */
  mazeMinDepth: 6,
  maxAttempts: 60,
  /** Interior size ranges in tiles, [min, max] inclusive. */
  roomSize: {
    start: { w: [10, 11], h: [9, 10] },
    combat: { w: [16, 22], h: [12, 16] },
    chest: { w: [9, 11], h: [8, 9] },
    exit: { w: [11, 13], h: [10, 11] },
    boss: { w: [24, 26], h: [18, 20] },
    /** Level 6 maze: small icy rooms between the guardian arena and the final room. */
    maze: { w: [7, 9], h: [6, 8] },
    final: { w: [18, 20], h: [13, 15] },
    /** Pyramid: one mini-boss alone in a big hall. */
    mini: { w: [20, 22], h: [15, 16] },
  },
  /** Combat rooms get 0..max 2×2 pillars, kept away from walls and doorway lanes. */
  maxPillars: 3,
  pillarMarginTiles: 3,
} as const;

export const ROOMS = {
  /** A player must be this many px inside a combat room's walls before it locks. */
  lockInset: 12,
  /** Delay after the doors close before the first wave, s. */
  firstWaveDelay: 0.5,
  /** Delay between waves, s. */
  waveDelay: 0.8,
  /** Enemies never spawn closer than this to a player, px. */
  minSpawnDistance: 56,
  spawnAttempts: 40,
  /** Touching the chest within this radius opens it, px. */
  chestOpenRadius: 14,
  /** Wave monsters walk in from the room edge for this long (harmless, untargetable meanwhile), s. */
  enterTime: 1.2,
  /** …and this far into the room, px. */
  enterDepth: 30,
  /** Standing within this radius of the portal uses it, px. */
  portalRadius: 10,
} as const;

/** Small reward dropped in the middle of a combat room when it is cleared. */
export const ROOM_CLEAR_REWARD: DropTable = { ammoMin: 2, ammoMax: 4, coinChance: 1, potionChance: 0.1, armorChance: 0.35 };

/** Dropped where a pyramid mini-boss falls (no regular monsters there, so a potion every room). */
export const MINI_BOSS_REWARD: DropTable = { ammoMin: 6, ammoMax: 9, coinChance: 1, potionChance: 1, armorChance: 1 };

export type ChestContent = 'potion' | 'coins' | 'ammo' | 'armor';

/** A chest holds ONE random pickup type (weights), in this amount. */
export const CHEST_CONTENTS: readonly { content: ChestContent; weight: number; count: number }[] = [
  { content: 'potion', weight: 1, count: 1 },
  { content: 'coins', weight: 1, count: 5 },
  { content: 'ammo', weight: 1, count: 8 },
  { content: 'armor', weight: 1, count: 2 },
];

/** Supplies laid out in the corridor just outside every boss / mini-boss room (prepare for the fight). */
export const BOSS_CAMP: readonly { kind: 'potion' | 'ammo' | 'armor'; count: number }[] = [
  { kind: 'potion', count: 1 },
  { kind: 'armor', count: 1 },
  { kind: 'ammo', count: 3 },
];
