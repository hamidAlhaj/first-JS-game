import { LOS_STEP } from '../config/combat';
import { isSolid } from './TileGrid';
import type { TileGrid } from './TileGrid';

/** True if no wall tile lies on the straight line between the two points. */
export function hasLineOfSight(grid: TileGrid, x0: number, y0: number, x1: number, y1: number): boolean {
  const dist = Math.hypot(x1 - x0, y1 - y0);
  const steps = Math.ceil(dist / LOS_STEP);
  for (let i = 1; i < steps; i++) {
    const t = i / steps;
    const x = x0 + (x1 - x0) * t;
    const y = y0 + (y1 - y0) * t;
    if (isSolid(grid, Math.floor(x / grid.tileSize), Math.floor(y / grid.tileSize))) return false;
  }
  return true;
}

/** True if the point is inside a wall tile. */
export function pointInWall(grid: TileGrid, x: number, y: number): boolean {
  return isSolid(grid, Math.floor(x / grid.tileSize), Math.floor(y / grid.tileSize));
}

/** Distance from (x, y) along `angle` until the first wall, capped at `maxDist`. */
export function rayToWall(grid: TileGrid, x: number, y: number, angle: number, maxDist: number): number {
  const cx = Math.cos(angle);
  const cy = Math.sin(angle);
  for (let d = LOS_STEP; d < maxDist; d += LOS_STEP) {
    if (pointInWall(grid, x + cx * d, y + cy * d)) return d;
  }
  return maxDist;
}
