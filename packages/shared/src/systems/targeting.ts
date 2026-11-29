import type { PlayerState } from '../types/PlayerState';
import { distSq } from '../util/math';
import type { World } from '../world/World';

/** The nearest living player — enemies always target this, never "the" player. */
export function nearestPlayer(world: World, x: number, y: number): PlayerState | null {
  let best: PlayerState | null = null;
  let bestD = Infinity;
  for (const p of world.players.values()) {
    if (p.state !== 'alive') continue;
    const d = distSq(x, y, p.x, p.y);
    if (d < bestD) {
      best = p;
      bestD = d;
    }
  }
  return best;
}
