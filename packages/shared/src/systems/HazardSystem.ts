import { LAVA } from '../config/hazards';
import type { PlayerState } from '../types/PlayerState';
import { TileType, tileAtPx } from '../world/TileGrid';
import type { World } from '../world/World';
import { damagePlayer } from './DamageRules';

/**
 * Floor hazards that act on players: lava burns LAVA.damage every LAVA.interval s straight into
 * health (no shield, no invulnerability frames; the Golden Surge dash is safe).
 * Ice is handled in PlayerMovement (it changes how the player moves).
 */
export class HazardSystem {
  update(world: World, player: PlayerState, dt: number): void {
    if (player.state !== 'alive') return;
    if (tileAtPx(world.grid, player.x, player.y) !== TileType.Lava) {
      player.lavaTimer = 0;
      return;
    }
    player.lavaTimer += dt;
    if (player.lavaTimer >= LAVA.interval - 1e-6) {
      player.lavaTimer -= LAVA.interval;
      damagePlayer(world, player, LAVA.damage, { dot: true, ignoreShield: true });
    }
  }
}
