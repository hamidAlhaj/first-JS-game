import { MOVE_DEADZONE } from '../config/controls';
import type { HeroConfig } from '../config/player';
import type { InputCommand } from '../types/InputCommand';
import type { PlayerState } from '../types/PlayerState';
import type { TileGrid } from '../world/TileGrid';
import { moveAndCollide } from './collideBox';
import type { Box } from './collideBox';

/**
 * Applies one InputCommand to one player for one fixed step.
 * Pure logic: the Phase 2 server will run this same function.
 */
export function applyPlayerMovement(
  player: PlayerState,
  cmd: InputCommand,
  hero: HeroConfig,
  grid: TileGrid,
  dt: number,
): void {
  if (player.state !== 'alive') {
    player.vx = 0;
    player.vy = 0;
    player.moving = false;
    return;
  }
  let mx = Number.isFinite(cmd.moveX) ? cmd.moveX : 0;
  let my = Number.isFinite(cmd.moveY) ? cmd.moveY : 0;
  const len = Math.hypot(mx, my);
  if (len < MOVE_DEADZONE) {
    mx = 0;
    my = 0;
  } else if (len > 1) {
    mx /= len;
    my /= len;
  }

  const startX = player.x;
  const startY = player.y;
  const box: Box = { x: player.x, y: player.y, halfW: hero.hitboxWidth / 2, halfH: hero.hitboxHeight / 2 };
  moveAndCollide(grid, box, mx * hero.speed * dt, my * hero.speed * dt);
  player.x = box.x;
  player.y = box.y;
  player.vx = (player.x - startX) / dt;
  player.vy = (player.y - startY) / dt;
  player.moving = mx !== 0 || my !== 0;
  // Aim and facing are resolved by the CombatSystem (it knows about auto-aim targets).
}
