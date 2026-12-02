import { MOVE_DEADZONE } from '../config/controls';
import type { HeroConfig } from '../config/player';
import type { InputCommand } from '../types/InputCommand';
import type { PlayerState } from '../types/PlayerState';
import { TileType, tileAtPx } from '../world/TileGrid';
import type { TileGrid } from '../world/TileGrid';
import { ICE } from '../config/hazards';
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
  if (player.pushTimer > 0) {
    applyPush(player, hero, grid, dt);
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
  const speed = hero.speed * (player.slowTimer > 0 ? 1 - player.slowAmount : 1);
  player.slowTimer = Math.max(0, player.slowTimer - dt);
  let vx = mx * speed;
  let vy = my * speed;
  if (tileAtPx(grid, player.x, player.y) === TileType.Ice) {
    // slippery: velocity eases toward the wanted one (keeps sliding when input stops)
    const k = 1 - Math.exp(-ICE.acceleration * dt);
    // carried speed never exceeds walking speed (e.g. landing from a Golden Surge dash)
    const carried = Math.hypot(player.vx, player.vy);
    const cap = carried > hero.speed ? hero.speed / carried : 1;
    const pvx = player.vx * cap;
    const pvy = player.vy * cap;
    vx = pvx + (vx - pvx) * k;
    vy = pvy + (vy - pvy) * k;
  }
  moveAndCollide(grid, box, vx * dt, vy * dt);
  player.x = box.x;
  player.y = box.y;
  player.vx = (player.x - startX) / dt;
  player.vy = (player.y - startY) / dt;
  player.moving = mx !== 0 || my !== 0 || Math.hypot(player.vx, player.vy) > 5;
  // Aim and facing are resolved by the CombatSystem (it knows about auto-aim targets).
}

/** Knock-back slide: moves along the push velocity and stops early when a wall blocks it. */
function applyPush(player: PlayerState, hero: HeroConfig, grid: TileGrid, dt: number): void {
  const startX = player.x;
  const startY = player.y;
  const box: Box = { x: player.x, y: player.y, halfW: hero.hitboxWidth / 2, halfH: hero.hitboxHeight / 2 };
  moveAndCollide(grid, box, player.pushX * dt, player.pushY * dt);
  player.x = box.x;
  player.y = box.y;
  player.vx = (player.x - startX) / dt;
  player.vy = (player.y - startY) / dt;
  player.moving = true;
  player.pushTimer = Math.max(0, player.pushTimer - dt);
  const wanted = Math.hypot(player.pushX, player.pushY) * dt;
  if (Math.hypot(player.x - startX, player.y - startY) < wanted * 0.5) player.pushTimer = 0; // hit a wall
}
