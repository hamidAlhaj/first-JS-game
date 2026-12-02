import { isHittable } from '../types/EnemyState';
import { AUTO_AIM_RANGE } from '../config/combat';
import type { EnemyState } from '../types/EnemyState';
import { distSq } from '../util/math';
import { hasLineOfSight } from '../world/lineOfSight';
import type { TileGrid } from '../world/TileGrid';

/**
 * Nearest living enemy within AUTO_AIM_RANGE that is in line of sight, or null.
 * (GAME_DESIGN: auto-aim snaps to it; otherwise aim follows movement / mouse.)
 */
export function findAutoAimTarget(
  grid: TileGrid,
  enemies: ReadonlyMap<string, EnemyState>,
  x: number,
  y: number,
  range: number = AUTO_AIM_RANGE,
): EnemyState | null {
  let best: EnemyState | null = null;
  let bestD = range * range;
  for (const e of enemies.values()) {
    if (!isHittable(e) || e.veiled) continue;
    const d = distSq(x, y, e.x, e.y);
    if (d > bestD) continue;
    if (!hasLineOfSight(grid, x, y, e.x, e.y)) continue;
    best = e;
    bestD = d;
  }
  return best;
}
