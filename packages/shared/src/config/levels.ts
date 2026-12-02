/** The nine Phase 1 levels — numbers from the level table in docs/GAME_DESIGN.md. */

export type LevelNumber = 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 | 9;
export type LevelEnd = 'portal' | 'boss';
export type LevelHazard = 'none' | 'ice' | 'lava';
/** Three levels per biome: Forest 1–3, Ice 4–6, Lava 7–9. */
export type Biome = 'forest' | 'ice' | 'lava';

export interface LevelConfig {
  readonly number: LevelNumber;
  readonly name: string;
  readonly difficulty: string;
  readonly biome: Biome;
  readonly combatRooms: number;
  readonly chestRooms: number;
  /** Last room: an exit portal, or a boss room. */
  readonly end: LevelEnd;
  /** Enemy id of the boss (only when `end` is 'boss'). */
  readonly boss?: string;
  readonly wavesMin: number;
  readonly wavesMax: number;
  readonly enemiesPerWaveMin: number;
  readonly enemiesPerWaveMax: number;
  readonly enemyHpMultiplier: number;
  /** Chance (0..1) that a wave enemy is an elite. */
  readonly eliteChance: number;
  readonly hazard: LevelHazard;
  /** Not playable yet (Coming soon): its biome has no monsters from our artist. */
  readonly locked: boolean;
  /** Maze rooms between the boss arena and the final room (level 6); 0 = normal layout. */
  readonly mazeRooms: number;
  /** Can be started from level select without clearing the level before it (final boss test). */
  readonly alwaysOpen: boolean;
}

interface Row {
  name: string;
  difficulty: string;
  biome: Biome;
  combat: number;
  chests: number;
  waves: [number, number];
  enemies: [number, number];
  hp: number;
  elite: number;
  boss?: string;
  maze?: number;
  locked?: boolean;
  alwaysOpen?: boolean;
}

const HAZARD_BY_BIOME: Readonly<Record<Biome, LevelHazard>> = { forest: 'none', ice: 'ice', lava: 'lava' };

const ROWS: Readonly<Record<LevelNumber, Row>> = {
  1: { name: 'Whispering Wood', difficulty: 'Easy', biome: 'forest', combat: 3, chests: 1, waves: [1, 1], enemies: [3, 4], hp: 1.0, elite: 0 },
  2: { name: 'Deep Wood', difficulty: 'Easy', biome: 'forest', combat: 4, chests: 1, waves: [1, 2], enemies: [3, 5], hp: 1.1, elite: 0.05 },
  // boss level: only the start room and the boss arena — the Banana Ape, alone
  3: { name: "Ape's Clearing", difficulty: 'Boss', biome: 'forest', combat: 0, chests: 0, waves: [0, 0], enemies: [0, 0], hp: 1.0, elite: 0, boss: 'banana_ape' },
  // Ice: all seven ice monsters mixed (level 5: more waves, more of the strong ones)
  4: { name: 'Frozen Halls I', difficulty: 'Medium', biome: 'ice', combat: 4, chests: 1, waves: [1, 2], enemies: [4, 6], hp: 1.0, elite: 0.08 },
  5: { name: 'Frozen Halls II', difficulty: 'Medium+', biome: 'ice', combat: 5, chests: 1, waves: [2, 3], enemies: [5, 7], hp: 1.15, elite: 0.1 },
  // boss level: start room → guardian arena → icy maze of small rooms → final room (Frost Acolyte)
  6: { name: 'Frozen Maze', difficulty: 'Boss', biome: 'ice', combat: 0, chests: 0, waves: [0, 0], enemies: [0, 0], hp: 1.0, elite: 0, boss: 'frost_acolyte', maze: 12 },
  // Lava: LOCKED ("Coming soon") until our artist sends its monsters; tiles and hazards stay ready
  7: { name: 'Ember Forge I', difficulty: 'Hard', biome: 'lava', combat: 5, chests: 1, waves: [2, 2], enemies: [4, 6], hp: 1.0, elite: 0.1 },
  // harder waves; the final room is Ashfang, Gravemaw's hound
  8: { name: 'Ember Forge II', difficulty: 'Very hard', biome: 'lava', combat: 5, chests: 1, waves: [2, 3], enemies: [5, 7], hp: 1.15, elite: 0.14, boss: 'ashfang' },
  // final boss test: start room + arena, Gravemaw alone; always playable from level select
  9: { name: 'Ember Forge III', difficulty: 'Final boss', biome: 'lava', combat: 0, chests: 0, waves: [0, 0], enemies: [0, 0], hp: 1.0, elite: 0, boss: 'gravemaw', alwaysOpen: true },
};

function build(n: LevelNumber): LevelConfig {
  const r = ROWS[n];
  return {
    number: n,
    name: r.name,
    difficulty: r.difficulty,
    biome: r.biome,
    combatRooms: r.combat,
    chestRooms: r.chests,
    end: r.boss ? 'boss' : 'portal',
    ...(r.boss ? { boss: r.boss } : {}),
    wavesMin: r.waves[0],
    wavesMax: r.waves[1],
    enemiesPerWaveMin: r.enemies[0],
    enemiesPerWaveMax: r.enemies[1],
    enemyHpMultiplier: r.hp,
    eliteChance: r.elite,
    hazard: HAZARD_BY_BIOME[r.biome],
    mazeRooms: r.maze ?? 0,
    locked: r.locked ?? false,
    alwaysOpen: r.alwaysOpen ?? false,
  };
}

export const LEVEL_COUNT = 9;

export const LEVELS: Readonly<Record<LevelNumber, LevelConfig>> = {
  1: build(1),
  2: build(2),
  3: build(3),
  4: build(4),
  5: build(5),
  6: build(6),
  7: build(7),
  8: build(8),
  9: build(9),
};

export function getLevel(n: number): LevelConfig {
  return LEVELS[(Math.min(Math.max(Math.round(n), 1), LEVEL_COUNT) as LevelNumber)];
}

/** The level a run continues to after `n`, or null when the run is won (the next level is locked or there is none). */
export function nextPlayableLevel(n: number): LevelNumber | null {
  const next = Math.round(n) + 1;
  if (next > LEVEL_COUNT) return null;
  const cfg = getLevel(next);
  return cfg.locked ? null : cfg.number;
}
