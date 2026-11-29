import type Phaser from 'phaser';
import { TileType, getTile } from '@alaa/shared';
import type { SeededRng, TileGrid } from '@alaa/shared';
import { TileFrame } from '../assets/manifest';

/** Depth of the floor/wall layer (entities use their feet y as depth, always >= 0). */
const TILE_LAYER_DEPTH = -10;
const FLOOR_VARIANT_CHANCE = 0.15;

/**
 * Builds a Phaser tilemap layer from a logic TileGrid.
 * Walls with floor below them show the brick face; other walls show the wall top.
 */
export function renderTileGrid(
  scene: Phaser.Scene,
  grid: TileGrid,
  tilesetKey: string,
  rng: SeededRng,
): Phaser.Tilemaps.TilemapLayer {
  const data: number[][] = [];
  for (let r = 0; r < grid.rows; r++) {
    const row: number[] = [];
    for (let c = 0; c < grid.cols; c++) {
      if (getTile(grid, c, r) === TileType.Wall) {
        const below = r + 1 < grid.rows ? getTile(grid, c, r + 1) : TileType.Wall;
        row.push(below === TileType.Floor ? TileFrame.Wall : TileFrame.WallTop);
      } else {
        row.push(rng.chance(FLOOR_VARIANT_CHANCE) ? TileFrame.FloorAlt : TileFrame.Floor);
      }
    }
    data.push(row);
  }

  const map = scene.make.tilemap({ data, tileWidth: grid.tileSize, tileHeight: grid.tileSize });
  const tiles = map.addTilesetImage(tilesetKey, tilesetKey, grid.tileSize, grid.tileSize, 0, 0);
  if (!tiles) throw new Error(`Tileset missing: ${tilesetKey}`);
  const layer = map.createLayer(0, tiles, 0, 0);
  if (!layer) throw new Error('Could not create tile layer');
  return layer.setDepth(TILE_LAYER_DEPTH);
}
