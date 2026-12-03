import { SeededRng } from '../rng/SeededRng';
import { IdGenerator } from '../util/IdGenerator';
import { BulletPool } from './BulletPool';
import { roomCenterPx } from './Dungeon';
import type { Dungeon } from './Dungeon';
import type { CombatEvent } from '../types/CombatEvent';
import type { EnemyState } from '../types/EnemyState';
import type { PickupState } from '../types/PickupState';
import type { PlayerState } from '../types/PlayerState';
import type { ChestState, PortalState, RoomState } from '../types/RoomState';
import type { TileGrid } from './TileGrid';
import type { MarkState } from '../types/MarkState';
import { placeBossCamps } from '../systems/bossCamp';

/**
 * Everything the simulation needs, in one plain container.
 * The client owns one now; in Phase 2 the server owns it and clients mirror it.
 */
export interface World {
  grid: TileGrid;
  /** Current level number (1..3): enemy spawn rules, elites, HP multipliers. */
  level: number;
  /** The generated level (null for hand-made test rooms). */
  dungeon: Dungeon | null;
  rooms: Map<string, RoomState>;
  chests: ChestState[];
  portal: PortalState | null;
  players: Map<string, PlayerState>;
  enemies: Map<string, EnemyState>;
  pickups: Map<string, PickupState>;
  bullets: BulletPool;
  /** Gameplay randomness (spread, AI wobble, drops, waves...). Separate from level-generation RNG. */
  rng: SeededRng;
  ids: IdGenerator;
  /** Telegraphed floor marks: glyph traps, star shadows, water / venom / time zones, serpent lanes. */
  marks: MarkState[];
  /**
   * Level 11 story choice ("Become one of my followers?"): 'pending' while Amistab waits for the
   * answer. Only 'no' moves the story on (the 'yes' bad ending is shown and the choice comes back).
   */
  choice: 'none' | 'pending' | 'no';
  /** Level 11: set when the armored Amistab's final slam lands (the scripted defeat). */
  scriptedDefeat: boolean;
  /** Player hits stop at 1 HP (the level 11 armor overwhelms but never kills). */
  nonLethal: boolean;
  /** Events produced during the current step; the renderer drains them. */
  events: CombatEvent[];
}

export function createWorld(grid: TileGrid, seed: number | string, level = 1): World {
  return {
    grid,
    level,
    dungeon: null,
    rooms: new Map(),
    chests: [],
    portal: null,
    players: new Map(),
    enemies: new Map(),
    pickups: new Map(),
    bullets: new BulletPool(),
    rng: new SeededRng(seed),
    ids: new IdGenerator(),
    marks: [],
    choice: 'none',
    scriptedDefeat: false,
    nonLethal: false,
    events: [],
  };
}

/** World for a generated level: room states, the chest(s) and the exit portal are set up from the dungeon. */
export function createDungeonWorld(dungeon: Dungeon, gameplaySeed: number | string): World {
  const world = createWorld(dungeon.grid, gameplaySeed, dungeon.level);
  world.dungeon = dungeon;
  const ts = dungeon.grid.tileSize;
  for (const room of dungeon.rooms) {
    world.rooms.set(room.id, {
      roomId: room.id,
      visited: false,
      phase: room.type === 'combat' || room.type === 'boss' || room.type === 'final' || room.type === 'mini' ? 'idle' : 'cleared',
      wave: 0,
      waveTimer: 0,
      enemyIds: [],
      bossId: null,
      bossX: 0,
      bossY: 0,
    });
    const c = roomCenterPx(room, ts);
    if (room.type === 'chest') {
      world.chests.push({ id: world.ids.next('chest'), roomId: room.id, x: c.x, y: c.y, opened: false, content: null });
    }
    // The boss room's portal only appears when the boss dies (RoomController).
    if (room.type === 'exit') {
      world.portal = { roomId: room.id, x: c.x, y: c.y, used: false };
    }
  }
  placeBossCamps(world);
  return world;
}
