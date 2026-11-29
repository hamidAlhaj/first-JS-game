/** The three Phase 1 levels — numbers from the level table in docs/GAME_DESIGN.md. */

export type LevelNumber = 1 | 2 | 3;
export type LevelEnd = 'portal' | 'boss';
export type LevelHazard = 'none' | 'ice' | 'lava';

export interface LevelConfig {
  readonly number: LevelNumber;
  readonly name: string;
  readonly difficulty: string;
  readonly combatRooms: number;
  readonly chestRooms: number;
  /** Last room: an exit portal, or the boss room (level 3). */
  readonly end: LevelEnd;
  readonly wavesMin: number;
  readonly wavesMax: number;
  readonly enemiesPerWaveMin: number;
  readonly enemiesPerWaveMax: number;
  readonly enemyHpMultiplier: number;
  /** Used in step 7. */
  readonly hazard: LevelHazard;
}

export const LEVELS: Readonly<Record<LevelNumber, LevelConfig>> = {
  1: {
    number: 1,
    name: 'Mossy Crypt',
    difficulty: 'Easy',
    combatRooms: 4,
    chestRooms: 1,
    end: 'portal',
    wavesMin: 1,
    wavesMax: 2,
    enemiesPerWaveMin: 3,
    enemiesPerWaveMax: 5,
    enemyHpMultiplier: 1.0,
    hazard: 'none',
  },
  2: {
    number: 2,
    name: 'Frozen Halls',
    difficulty: 'Medium',
    combatRooms: 5,
    chestRooms: 1,
    end: 'portal',
    wavesMin: 2,
    wavesMax: 2,
    enemiesPerWaveMin: 5,
    enemiesPerWaveMax: 7,
    enemyHpMultiplier: 1.3,
    hazard: 'ice',
  },
  3: {
    number: 3,
    name: 'Ember Forge',
    difficulty: 'Hard',
    combatRooms: 5,
    chestRooms: 1,
    end: 'boss',
    wavesMin: 2,
    wavesMax: 3,
    enemiesPerWaveMin: 6,
    enemiesPerWaveMax: 9,
    enemyHpMultiplier: 1.6,
    hazard: 'lava',
  },
};

export const LEVEL_COUNT = 3;

export function getLevel(n: number): LevelConfig {
  return LEVELS[(Math.min(Math.max(Math.round(n), 1), LEVEL_COUNT) as LevelNumber)];
}
