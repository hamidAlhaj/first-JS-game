/** Tile types in the logic grid (not tileset frames — the client maps these to art). */
export const TileType = {
  Floor: 0,
  Wall: 1,
  /** Closed room door: solid like a wall until the room is cleared. */
  Barrier: 2,
  /** Walkable hazard (level 2): slippery. */
  Ice: 3,
  /** Walkable hazard (level 3): burns players standing on it. */
  Lava: 4,
  /** Walkable stairs between pyramid rooms (we climb the pyramid). */
  Stairs: 5,
} as const;
export type TileType = (typeof TileType)[keyof typeof TileType];

/** Plain, serializable tile map used for collision. */
export interface TileGrid {
  readonly cols: number;
  readonly rows: number;
  readonly tileSize: number;
  /** Row-major tile types, length cols * rows. */
  readonly tiles: TileType[];
}

export function createTileGrid(
  cols: number,
  rows: number,
  tileSize: number,
  fill: TileType = TileType.Floor,
): TileGrid {
  return { cols, rows, tileSize, tiles: new Array<TileType>(cols * rows).fill(fill) };
}

/** Tile at (col, row); outside the grid counts as Wall. */
export function getTile(grid: TileGrid, col: number, row: number): TileType {
  if (col < 0 || row < 0 || col >= grid.cols || row >= grid.rows) return TileType.Wall;
  return grid.tiles[row * grid.cols + col] ?? TileType.Wall;
}

export function setTile(grid: TileGrid, col: number, row: number, type: TileType): void {
  if (col < 0 || row < 0 || col >= grid.cols || row >= grid.rows) return;
  grid.tiles[row * grid.cols + col] = type;
}

export function isSolid(grid: TileGrid, col: number, row: number): boolean {
  const t = getTile(grid, col, row);
  return t === TileType.Wall || t === TileType.Barrier;
}

/** Tile type under a world position (px). */
export function tileAtPx(grid: TileGrid, x: number, y: number): TileType {
  return getTile(grid, Math.floor(x / grid.tileSize), Math.floor(y / grid.tileSize));
}

/** Fill a rectangle of tiles. */
export function fillTiles(grid: TileGrid, col: number, row: number, w: number, h: number, type: TileType): void {
  for (let y = row; y < row + h; y++) {
    for (let x = col; x < col + w; x++) setTile(grid, x, y, type);
  }
}
