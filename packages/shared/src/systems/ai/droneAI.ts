import { LASER_HALF_WIDTH, PLAYER_HURT_RADIUS } from '../../config/combat';
import type { DroneAI } from '../../config/enemies';
import { distSqToSegment } from '../../util/math';
import { rayToWall } from '../../world/lineOfSight';
import type { TileGrid } from '../../world/TileGrid';
import type { EnemyState } from '../../types/EnemyState';
import { damagePlayer } from '../DamageRules';
import { attackEvent, keepDistance, setAction, stop } from './common';
import type { AIContext, Behaviour } from './common';

/**
 * Rust Drone: hovers at range; locks its aim and shows a red line for 0.8 s (telegraph),
 * then fires a short laser along that line.
 */
export const droneBehaviour: Behaviour<DroneAI> = (ctx, ai) => {
  const e = ctx.enemy;
  switch (e.action) {
    case 'windup': // charging: aim is locked, red line visible
      stop(e);
      if (e.actionTimer <= 0) {
        setAction(e, 'attack', ai.beamTime);
        const end = beamEnd(ctx.world.grid, e, ai.beamLength);
        ctx.world.events.push({ type: 'laser', enemyId: e.id, x: e.x, y: e.y, x2: end.x, y2: end.y });
        attackEvent(ctx, 'laser');
        hitWithBeam(ctx, ai);
      }
      return;
    case 'attack': // beam is live: anyone stepping into it is hit (invulnerability prevents repeats)
      stop(e);
      hitWithBeam(ctx, ai);
      if (e.actionTimer <= 0) {
        setAction(e, 'move');
        e.attackTimer = ai.cooldown;
      }
      return;
    default:
      setAction(e, 'move');
      keepDistance(ctx, ai.preferredDistance, 20, ai.speed);
      if (e.attackTimer <= 0 && ctx.canSee && ctx.dist <= ai.range) {
        stop(e);
        e.aimAngle = ctx.angle;
        setAction(e, 'windup', ai.chargeTime);
      }
  }
};

/** End of the beam along the drone's locked aim (stops at walls). */
export function beamEnd(grid: TileGrid, e: EnemyState, beamLength: number): { x: number; y: number } {
  const len = rayToWall(grid, e.x, e.y, e.aimAngle, beamLength);
  return { x: e.x + Math.cos(e.aimAngle) * len, y: e.y + Math.sin(e.aimAngle) * len };
}

function hitWithBeam(ctx: AIContext, ai: DroneAI): void {
  const e = ctx.enemy;
  const end = beamEnd(ctx.world.grid, e, ai.beamLength);
  const reach = PLAYER_HURT_RADIUS + LASER_HALF_WIDTH;
  for (const p of ctx.world.players.values()) {
    if (p.state !== 'alive') continue;
    if (distSqToSegment(p.x, p.y, e.x, e.y, end.x, end.y) <= reach * reach) damagePlayer(ctx.world, p, ai.beamDamage);
  }
}
