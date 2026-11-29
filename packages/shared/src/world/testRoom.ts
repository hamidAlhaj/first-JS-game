import { TILE_SIZE } from '../config/game';
import { TileType, createTileGrid, fillTiles } from './TileGrid';
import type { TileGrid } from './TileGrid';

export interface RoomLayout {
  grid: TileGrid;
  /** Player spawn point in world pixels. */
  spawnX: number;
  spawnY: number;
}

const PILLARS: readonly (readonly [number, number])[] = [
  [8, 7],
  [8, 20],
  [33, 7],
  [33, 20],
];

/**
 * Hand-made test room, bigger than the screen so the camera has to follow.
 * Replaced by the DungeonGenerator in step 5.
 */
export function createTestRoom(): RoomLayout {
  const cols = 44;
  const rows = 30;
  const grid = createTileGrid(cols, rows, TILE_SIZE, TileType.Floor);
  // outer walls (2 tiles at the top so a wall face is visible)
  fillTiles(grid, 0, 0, cols, 2, TileType.Wall);
  fillTiles(grid, 0, rows - 1, cols, 1, TileType.Wall);
  fillTiles(grid, 0, 0, 1, rows, TileType.Wall);
  fillTiles(grid, cols - 1, 0, 1, rows, TileType.Wall);
  // pillars
  for (const [c, r] of PILLARS) fillTiles(grid, c, r, 3, 3, TileType.Wall);
  // inner walls with openings
  fillTiles(grid, 16, 12, 12, 1, TileType.Wall);
  fillTiles(grid, 16, 13, 1, 5, TileType.Wall);
  fillTiles(grid, 27, 13, 1, 5, TileType.Wall);
  fillTiles(grid, 20, 22, 4, 4, TileType.Wall);
  return { grid, spawnX: 22 * TILE_SIZE, spawnY: 8 * TILE_SIZE };
}
