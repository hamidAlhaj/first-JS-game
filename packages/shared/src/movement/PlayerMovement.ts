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

  if (Number.isFinite(cmd.aimAngle)) player.aimAngle = cmd.aimAngle;
  const aimX = Math.cos(player.aimAngle);
  if (Math.abs(aimX) > 0.01) player.facing = aimX < 0 ? -1 : 1;
}
