import type Phaser from 'phaser';
import { TileType, getTile } from '@alaa/shared';
import type { SeededRng, TileGrid } from '@alaa/shared';
import { TileFrame, textureRes } from '../assets/manifest';

/** Depth of the floor/wall layer (entities use their feet y as depth, always >= 0). */
const TILE_LAYER_DEPTH = -10;
const FLOOR_VARIANT_CHANCE = 0.15;

/**
 * Draws a logic TileGrid as a Phaser tilemap layer and keeps it in sync when tiles change
 * (room doors closing/opening). Walls with floor below show the brick face; others the wall top.
 */
export class TileGridRenderer {
  readonly layer: Phaser.Tilemaps.TilemapLayer;
  /** Floor variation chosen once per tile so re-drawing a tile doesn't flicker. */
  private readonly floorVariant: Uint8Array;

  constructor(
    scene: Phaser.Scene,
    private readonly grid: TileGrid,
    tilesetKey: string,
    rng: SeededRng,
  ) {
    this.floorVariant = new Uint8Array(grid.cols * grid.rows);
    for (let i = 0; i < this.floorVariant.length; i++) this.floorVariant[i] = rng.chance(FLOOR_VARIANT_CHANCE) ? 1 : 0;

    const data: number[][] = [];
    for (let r = 0; r < grid.rows; r++) {
      const row: number[] = [];
      for (let c = 0; c < grid.cols; c++) row.push(this.frameAt(c, r));
      data.push(row);
    }
    // HD tilesets have 4 texture px per logic unit: build the map at texture size and scale the layer down
    const res = textureRes(tilesetKey);
    const ts = grid.tileSize * res;
    const map = scene.make.tilemap({ data, tileWidth: ts, tileHeight: ts });
    const tiles = map.addTilesetImage(tilesetKey, tilesetKey, ts, ts, 0, 0);
    if (!tiles) throw new Error(`Tileset missing: ${tilesetKey}`);
    const layer = map.createLayer(0, tiles, 0, 0);
    if (!layer) throw new Error('Could not create tile layer');
    this.layer = layer.setDepth(TILE_LAYER_DEPTH).setScale(1 / res);
  }

  /** Re-draw these tiles (and the tile above each, whose wall face depends on them). */
  refresh(tiles: readonly (readonly [number, number])[]): void {
    for (const [c, r] of tiles) {
      this.layer.putTileAt(this.frameAt(c, r), c, r);
      if (r > 0) this.layer.putTileAt(this.frameAt(c, r - 1), c, r - 1);
    }
  }

  private frameAt(c: number, r: number): number {
    const t = getTile(this.grid, c, r);
    if (t === TileType.Barrier) return TileFrame.Barrier;
    if (t === TileType.Ice || t === TileType.Lava) return TileFrame.Hazard;
    if (t === TileType.Wall) {
      const below = r + 1 < this.grid.rows ? getTile(this.grid, c, r + 1) : TileType.Wall;
      // brick face only where you can stand in front of the wall
      return below === TileType.Wall || below === TileType.Barrier ? TileFrame.WallTop : TileFrame.Wall;
    }
    return this.floorVariant[r * this.grid.cols + c] ? TileFrame.FloorAlt : TileFrame.Floor;
  }
}
