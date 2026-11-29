import { SeededRng } from '../rng/SeededRng';
import { IdGenerator } from '../util/IdGenerator';
import { BulletPool } from './BulletPool';
import type { CombatEvent } from '../types/CombatEvent';
import type { EnemyState } from '../types/EnemyState';
import type { PickupState } from '../types/PickupState';
import type { PlayerState } from '../types/PlayerState';
import type { TileGrid } from './TileGrid';

/**
 * Everything the simulation needs, in one plain container.
 * The client owns one now; in Phase 2 the server owns it and clients mirror it.
 */
export interface World {
  grid: TileGrid;
  /** Current level number (1..3): enemy spawn rules, elites, HP multipliers. */
  level: number;
  players: Map<string, PlayerState>;
  enemies: Map<string, EnemyState>;
  pickups: Map<string, PickupState>;
  bullets: BulletPool;
  /** Gameplay randomness (spread, AI wobble, drops...). Separate from level-generation RNG. */
  rng: SeededRng;
  ids: IdGenerator;
  /** Events produced during the current step; the renderer drains them. */
  events: CombatEvent[];
}

export function createWorld(grid: TileGrid, seed: number | string, level = 1): World {
  return {
    grid,
    level,
    players: new Map(),
    enemies: new Map(),
    pickups: new Map(),
    bullets: new BulletPool(),
    rng: new SeededRng(seed),
    ids: new IdGenerator(),
    events: [],
  };
}
