import { isSolid } from '../world/TileGrid';
import type { TileGrid } from '../world/TileGrid';

export interface Box {
  /** Centre position. */
  x: number;
  y: number;
  halfW: number;
  halfH: number;
}

const EPSILON = 0.0001;

/** True if the box overlaps any solid tile. */
export function boxHitsWall(grid: TileGrid, x: number, y: number, halfW: number, halfH: number): boolean {
  const ts = grid.tileSize;
  const c0 = Math.floor((x - halfW) / ts);
  const c1 = Math.floor((x + halfW - EPSILON) / ts);
  const r0 = Math.floor((y - halfH) / ts);
  const r1 = Math.floor((y + halfH - EPSILON) / ts);
  for (let r = r0; r <= r1; r++) {
    for (let c = c0; c <= c1; c++) {
      if (isSolid(grid, c, r)) return true;
    }
  }
  return false;
}

/**
 * Moves the box by (dx, dy) against the tile grid, one axis at a time, so it slides along walls.
 * Mutates `box`. Assumes |dx|, |dy| < tileSize per call (true at 60 Hz for all our speeds).
 */
export function moveAndCollide(grid: TileGrid, box: Box, dx: number, dy: number): void {
  const ts = grid.tileSize;
  if (dx !== 0) {
    const nx = box.x + dx;
    if (!boxHitsWall(grid, nx, box.y, box.halfW, box.halfH)) {
      box.x = nx;
    } else if (dx > 0) {
      box.x = Math.floor((nx + box.halfW) / ts) * ts - box.halfW; // flush against the tile on the right
    } else {
      box.x = (Math.floor((nx - box.halfW) / ts) + 1) * ts + box.halfW; // flush against the tile on the left
    }
  }
  if (dy !== 0) {
    const ny = box.y + dy;
    if (!boxHitsWall(grid, box.x, ny, box.halfW, box.halfH)) {
      box.y = ny;
    } else if (dy > 0) {
      box.y = Math.floor((ny + box.halfH) / ts) * ts - box.halfH;
    } else {
      box.y = (Math.floor((ny - box.halfH) / ts) + 1) * ts + box.halfH;
    }
  }
}
