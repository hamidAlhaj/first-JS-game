import { PLAYER_HURT_RADIUS } from '../../config/combat';
import type { BouncerAI, ChargerAI, DasherAI, LobberAI, PuffAI, RollerAI, TurretAI } from '../../config/enemies';
import { distSq } from '../../util/math';
import { boxHitsWall } from '../../movement/collideBox';
import { damagePlayer } from '../DamageRules';
import { farFromPlayers, spawnEnemy } from '../spawnEnemy';
import { attackEvent, fireFan, keepDistance, moveAt, setAction, stop } from './common';
import type { Behaviour } from './common';

/** Ice Pebble: rolls straight at the nearest player (contact damage does the rest). */
export const rollerBehaviour: Behaviour<RollerAI> = (ctx, ai) => {
  setAction(ctx.enemy, 'move');
  moveAt(ctx.enemy, ctx.angle, ai.speed);
};

/** Snow Puff: drifts toward the nearest player; players inside its frost aura are slowed. */
export const puffBehaviour: Behaviour<PuffAI> = (ctx, ai) => {
  const e = ctx.enemy;
  setAction(e, 'move');
  if (ctx.dist > e.radius + 2) moveAt(e, ctx.angle, ai.speed);
  else stop(e);
  const r2 = ai.auraRadius * ai.auraRadius;
  for (const p of ctx.world.players.values()) {
    if (p.state !== 'alive' || distSq(p.x, p.y, e.x, e.y) > r2) continue;
    p.slowTimer = 0.1; // refreshed every step while inside
    p.slowAmount = ai.slow;
  }
};

/**
 * Ice Crystal: hovers at range; locks a line toward the player (telegraph), dashes along it, and
 * shatters into a fan of shards aimed at the player where the dash stops.
 */
export const dasherBehaviour: Behaviour<DasherAI> = (ctx, ai) => {
  const e = ctx.enemy;
  switch (e.action) {
    case 'windup': // line locked in aimAngle
      stop(e);
      if (e.actionTimer <= 0) {
        moveAt(e, e.aimAngle, ai.dashSpeed);
        setAction(e, 'attack', ai.dashTime);
        attackEvent(ctx, 'dash');
      }
      return;
    case 'attack': {
      // stopped early by a wall, or the dash time is over
      const blocked = Math.hypot(e.vx, e.vy) < ai.dashSpeed * 0.4 && e.actionTimer < ai.dashTime - 0.05;
      if (e.actionTimer > 0 && !blocked) return;
      stop(e);
      fireFan(ctx, { angle: ctx.angle, count: ai.shards, spreadDeg: ai.shardSpreadDeg, speed: ai.shardSpeed, damage: ai.shardDamage, kind: 'shard' });
      attackEvent(ctx, 'shatter');
      setAction(e, 'move');
      e.attackTimer = ai.interval;
      return;
    }
    default:
      setAction(e, 'move');
      keepDistance(ctx, ai.preferredDistance, 15, ai.speed);
      if (e.attackTimer <= 0 && ctx.canSee && ctx.dist <= ai.range) {
        stop(e);
        e.aimAngle = ctx.angle; // locked at the start of the telegraph: fair to dodge
        setAction(e, 'windup', ai.windup);
      }
  }
};

/**
 * Ice Cube: creeps closer; leans back (telegraph, direction locked), then slides at the player.
 * The slide hits for `chargeDamage` once; slamming into a wall stuns it.
 */
export const chargerBehaviour: Behaviour<ChargerAI> = (ctx, ai) => {
  const e = ctx.enemy;
  switch (e.action) {
    case 'windup':
      stop(e);
      if (e.actionTimer <= 0) {
        moveAt(e, e.aimAngle, ai.chargeSpeed);
        setAction(e, 'attack', ai.chargeTime);
        e.attackCount = 0; // 0 = this charge has not hit anyone yet
        attackEvent(ctx, 'charge');
      }
      return;
    case 'attack': {
      moveAt(e, e.aimAngle, ai.chargeSpeed);
      if (e.attackCount === 0) {
        const r = e.radius + PLAYER_HURT_RADIUS;
        for (const p of ctx.world.players.values()) {
          if (p.state === 'alive' && distSq(p.x, p.y, e.x, e.y) <= r * r && damagePlayer(ctx.world, p, ai.chargeDamage)) e.attackCount = 1;
        }
      }
      const wall = Math.hypot(e.vx, e.vy) < ai.chargeSpeed * 0.4 && e.actionTimer < ai.chargeTime - 0.05;
      if (wall) {
        stop(e);
        e.stunTimer = ai.wallStun;
        attackEvent(ctx, 'wall');
      }
      if (wall || e.actionTimer <= 0) {
        stop(e);
        setAction(e, 'move');
        e.attackTimer = ai.interval;
      }
      return;
    }
    default:
      setAction(e, 'move');
      moveAt(e, ctx.angle, ai.speed);
      if (e.attackTimer <= 0 && ctx.canSee && ctx.dist <= ai.range) {
        stop(e);
        e.aimAngle = ctx.angle;
        setAction(e, 'windup', ai.windup);
      }
  }
};

/** Rolling Snowball: straight lines, bounces off walls (reflects the blocked axis). */
export const bouncerBehaviour: Behaviour<BouncerAI> = (ctx, ai) => {
  const e = ctx.enemy;
  setAction(e, 'move');
  if (e.attackCount === 0) {
    // first step: a seeded diagonal toward the player's side
    e.attackCount = 1;
    e.aimAngle = ctx.angle + ctx.world.rng.range(-0.6, 0.6);
  } else {
    const wantX = Math.cos(e.aimAngle) * ai.speed;
    const wantY = Math.sin(e.aimAngle) * ai.speed;
    let dx = Math.cos(e.aimAngle);
    let dy = Math.sin(e.aimAngle);
    if (Math.abs(wantX) > 5 && Math.abs(e.vx) < Math.abs(wantX) * 0.3) dx = -dx;
    if (Math.abs(wantY) > 5 && Math.abs(e.vy) < Math.abs(wantY) * 0.3) dy = -dy;
    e.aimAngle = Math.atan2(dy, dx);
  }
  moveAt(e, e.aimAngle, ai.speed);
};

/** Frost Eye (rooted): the eye opens (telegraph), then an aimed spread of frost leaves. */
export const turretBehaviour: Behaviour<TurretAI> = (ctx, ai) => {
  const e = ctx.enemy;
  stop(e);
  if (e.action === 'windup') {
    e.aimAngle = ctx.angle;
    if (e.actionTimer > 0) return;
    fireFan(ctx, { angle: ctx.angle, count: ai.count, spreadDeg: ai.spreadDeg, speed: ai.bulletSpeed, damage: ai.bulletDamage, kind: ai.bulletKind });
    attackEvent(ctx, 'spread');
    setAction(e, 'attack', 0.3);
    e.attackTimer = ai.interval;
    return;
  }
  if (e.action === 'attack' && e.actionTimer > 0) return;
  setAction(e, 'idle');
  if (e.attackTimer <= 0 && ctx.canSee && ctx.dist <= ai.range) setAction(e, 'windup', ai.windup);
};

/**
 * Snowman: keeps its distance; winds up and lobs a snowball at the player's spot. The landing
 * spot shows a shadow for the whole flight (`lobTimer`), then splashes.
 */
export const lobberBehaviour: Behaviour<LobberAI> = (ctx, ai) => {
  const e = ctx.enemy;
  // Furnace Bot: spawns a minion now and then (at most spawnMaxAlive of its own alive)
  if (ai.spawnId && ai.spawnEvery) {
    if (e.auxTimer <= 0) {
      e.auxTimer = ai.spawnEvery;
      let own = 0;
      for (const o of ctx.world.enemies.values()) if (o.ownerId === e.id && o.state !== 'dead') own++;
      if (own < (ai.spawnMaxAlive ?? 1)) {
        const a = ctx.angle + Math.PI + ctx.world.rng.range(-1, 1);
        const x = e.x + Math.cos(a) * 14;
        const y = e.y + Math.sin(a) * 14;
        if (!boxHitsWall(ctx.world.grid, x, y, 6, 6) && farFromPlayers(ctx.world, x, y)) {
          const minion = spawnEnemy(ctx.world, ai.spawnId, x, y);
          if (minion) minion.ownerId = e.id;
        }
      }
    }
  }
  // a snowball in flight lands on its own
  if (e.lobTimer > 0) {
    e.lobTimer = Math.max(0, e.lobTimer - ctx.dt);
    if (e.lobTimer === 0) {
      const r = ai.splashRadius + PLAYER_HURT_RADIUS;
      for (const p of ctx.world.players.values()) {
        if (p.state === 'alive' && distSq(p.x, p.y, e.lobX, e.lobY) <= r * r) damagePlayer(ctx.world, p, ai.splashDamage);
      }
      ctx.world.events.push({ type: 'enemyAttack', enemyId: e.id, kind: 'splash', x: e.lobX, y: e.lobY });
    }
  }
  if (e.action === 'windup') {
    stop(e);
    if (e.actionTimer > 0) return;
    const k = Math.min(1, ai.maxRange / Math.max(1, ctx.dist));
    e.lobX = e.x + (ctx.target.x - e.x) * k;
    e.lobY = e.y + (ctx.target.y - e.y) * k;
    e.lobTimer = ai.flightTime;
    attackEvent(ctx, 'lob');
    setAction(e, 'move');
    e.attackTimer = ai.interval;
    return;
  }
  setAction(e, 'move');
  keepDistance(ctx, ai.preferredDistance, 10, ai.speed);
  if (e.attackTimer <= 0 && e.lobTimer === 0 && ctx.canSee && ctx.dist <= ai.maxRange) {
    stop(e);
    setAction(e, 'windup', ai.windup);
  }
};
