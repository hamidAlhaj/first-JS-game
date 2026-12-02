import { PLAYER_HURT_RADIUS } from '../../config/combat';
import type { BomberAI, BreatherAI, SlammerAI } from '../../config/enemies';
import type { EnemyState } from '../../types/EnemyState';
import { DEG_TO_RAD, angleDiff, distSq, distSqToSegment } from '../../util/math';
import { rayToWall } from '../../world/lineOfSight';
import type { TileGrid } from '../../world/TileGrid';
import { damageEnemy, damagePlayer } from '../DamageRules';
import { attackEvent, keepDistance, moveAt, setAction, stop } from './common';
import type { Behaviour } from './common';

/**
 * Cinder Drop: runs at the nearest player; close enough, it stops and glows (fuse), then explodes —
 * hurting every player AND every other monster in the blast — and dies.
 */
export const bomberBehaviour: Behaviour<BomberAI> = (ctx, ai) => {
  const e = ctx.enemy;
  if (e.action === 'windup') {
    stop(e);
    if (e.actionTimer > 0) return;
    const { world } = ctx;
    const r2p = (ai.radius + PLAYER_HURT_RADIUS) ** 2;
    for (const p of world.players.values()) if (p.state === 'alive' && distSq(p.x, p.y, e.x, e.y) <= r2p) damagePlayer(world, p, ai.damage);
    for (const other of world.enemies.values()) {
      if (other === e || other.state !== 'alive' || other.hidden || other.shielded) continue;
      if (distSq(other.x, other.y, e.x, e.y) <= (ai.radius + other.radius) ** 2) damageEnemy(world, other, ai.damage, Math.atan2(other.y - e.y, other.x - e.x), 6);
    }
    attackEvent(ctx, 'explode');
    e.hp = 0;
    e.state = 'dead';
    world.events.push({ type: 'enemyKilled', targetId: e.id, typeId: e.typeId, elite: e.elite, x: e.x, y: e.y });
    return;
  }
  setAction(e, 'move');
  moveAt(e, ctx.angle, ai.speed);
  if (ctx.dist <= ai.trigger) {
    stop(e);
    setAction(e, 'windup', ai.fuse);
  }
};

/** Lava Golem: walks up; raises its arms (telegraph, impact circle shown) and slams. */
export const slammerBehaviour: Behaviour<SlammerAI> = (ctx, ai) => {
  const e = ctx.enemy;
  if (e.action === 'windup') {
    stop(e);
    if (e.actionTimer > 0) return;
    const r = ai.radius + PLAYER_HURT_RADIUS;
    for (const p of ctx.world.players.values()) if (p.state === 'alive' && distSq(p.x, p.y, e.lobX, e.lobY) <= r * r) damagePlayer(ctx.world, p, ai.damage);
    ctx.world.events.push({ type: 'enemyAttack', enemyId: e.id, kind: 'slam', x: e.lobX, y: e.lobY });
    setAction(e, 'cooldown', ai.recover);
    return;
  }
  if (e.action === 'cooldown' && e.actionTimer > 0) {
    stop(e);
    return;
  }
  setAction(e, 'move');
  moveAt(e, ctx.angle, ai.speed);
  if (ctx.dist <= ai.range && ctx.canSee) {
    stop(e);
    // impact spot locked at the start of the telegraph
    e.aimAngle = ctx.angle;
    e.lobX = e.x + Math.cos(ctx.angle) * ai.reach;
    e.lobY = e.y + Math.sin(ctx.angle) * ai.reach;
    setAction(e, 'windup', ai.windup);
  }
};

/** Where the Burning Skull's fire stream ends (the far wall along its aim). */
export function breathEnd(grid: TileGrid, e: EnemyState, range: number): { x: number; y: number } {
  const len = rayToWall(grid, e.x, e.y, e.aimAngle, range);
  return { x: e.x + Math.cos(e.aimAngle) * len, y: e.y + Math.sin(e.aimAngle) * len };
}

/**
 * Burning Skull: floats at a distance; mouth glows + a thin warning line (aim locked) for the
 * telegraph, then a fire stream to the far wall that slowly sweeps toward the player.
 * Anyone inside takes `tickDamage` every `tickInterval` (damage over time: no invulnerability).
 */
export const breatherBehaviour: Behaviour<BreatherAI> = (ctx, ai) => {
  const e = ctx.enemy;
  if (e.action === 'windup') {
    stop(e);
    if (e.actionTimer > 0) return;
    setAction(e, 'attack', ai.duration);
    e.auxTimer = 0;
    attackEvent(ctx, 'breath');
    return;
  }
  if (e.action === 'attack') {
    stop(e);
    const maxTurn = ai.sweepDegPerSec * DEG_TO_RAD * ctx.dt;
    e.aimAngle += Math.max(-maxTurn, Math.min(maxTurn, angleDiff(ctx.angle, e.aimAngle)));
    if (e.auxTimer <= 0) {
      e.auxTimer = ai.tickInterval;
      const end = breathEnd(ctx.world.grid, e, ai.range);
      const reach = ai.halfWidth + PLAYER_HURT_RADIUS;
      for (const p of ctx.world.players.values()) {
        if (p.state === 'alive' && distSqToSegment(p.x, p.y, e.x, e.y, end.x, end.y) <= reach * reach) damagePlayer(ctx.world, p, ai.tickDamage, { dot: true });
      }
    }
    if (e.actionTimer <= 0) {
      setAction(e, 'move');
      e.attackTimer = ai.interval;
    }
    return;
  }
  setAction(e, 'move');
  keepDistance(ctx, ai.preferredDistance, 15, ai.speed);
  if (e.attackTimer <= 0 && ctx.canSee) {
    stop(e);
    e.aimAngle = ctx.angle;
    setAction(e, 'windup', ai.windup);
  }
};
