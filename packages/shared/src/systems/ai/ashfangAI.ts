import { ASHFANG } from '../../config/ashfang';
import type { AshfangMove } from '../../config/ashfang';
import { PLAYER_HURT_RADIUS } from '../../config/combat';
import type { BossRuntime, EnemyState } from '../../types/EnemyState';
import type { PlayerState } from '../../types/PlayerState';
import { DEG_TO_RAD, angleDiff, distSq } from '../../util/math';
import type { World } from '../../world/World';
import { damagePlayer } from '../DamageRules';
import { moveAt, setAction, stop } from './common';
import type { AIContext } from './common';

/**
 * Ashfang, Gravemaw's crazed hound (level 8). Wild on purpose:
 *  - between moves it stalks for a random 0.8–1.6 s (×0.6 when berserk), then picks a RANDOM move
 *    (never the same twice in a row) with random parameters — all from the seeded world rng;
 *  - every move starts with a short 0.25–0.35 s telegraph (a quick flash);
 *  - its hits ignore the shield; below 50% HP it goes berserk (25% faster, shorter rests);
 *  - Howl: +30% speed for 4 s (kept in `auxTimer`).
 * BossRuntime: `attack` = current move, `step` = sub-stage, `timer` = clock in the stage,
 * `targetX/Y` = locked point, `angle` = locked direction, `path` = the move's random numbers,
 * `hitWall` = this move already hit (contact moves hit once).
 */
export function ashfangBehaviour(ctx: AIContext): void {
  const e = ctx.enemy;
  const b = e.boss;
  if (!b) return;
  const { world, dt } = ctx;
  b.timer += dt;

  if (b.phase === 1 && e.hp <= e.maxHp * ASHFANG.berserkAt) {
    b.phase = 2;
    e.enraged = true;
    world.events.push({ type: 'bossPhase', enemyId: e.id, phase: 2, x: e.x, y: e.y });
  }
  const speedK = (b.phase === 2 ? ASHFANG.berserkSpeed : 1) * (e.auxTimer > 0 ? ASHFANG.howl.boost : 1);

  if (b.attack === null) {
    // stalk toward the player while resting
    setAction(e, 'move');
    if (ctx.dist > 40) moveAt(e, ctx.angle, ASHFANG.speed * speedK);
    else moveAt(e, ctx.angle + Math.PI / 2, ASHFANG.speed * 0.6 * speedK);
    if (e.attackTimer <= 0) start(ctx, b);
    return;
  }
  if (e.action === 'windup') {
    stop(e);
    if (e.actionTimer > 0) return;
    setAction(e, 'attack');
    b.timer = 0;
    b.step = 0;
    world.events.push({ type: 'bossAttack', enemyId: e.id, attack: b.attack, stage: 'release', x: e.x, y: e.y });
    return;
  }
  run(ctx, b, speedK);
}

function start(ctx: AIContext, b: BossRuntime): void {
  const { world, enemy: e } = ctx;
  const pool = ASHFANG.moves.filter((m) => m !== b.lastAttack);
  const move = world.rng.pick(pool);
  b.attack = move;
  b.step = 0;
  b.timer = 0;
  b.hitWall = false;
  b.angle = ctx.angle;
  e.aimAngle = ctx.angle;
  const r = (range: readonly [number, number]): number => world.rng.range(range[0], range[1]);
  switch (move) {
    case 'zigzag':
      b.path = [r(ASHFANG.zigzag.time), r(ASHFANG.zigzag.weaveRate), world.rng.chance(0.5) ? 1 : -1];
      break;
    case 'pounce': {
      const reach = r(ASHFANG.pounce.reach);
      const k = Math.min(1, reach / Math.max(1, ctx.dist));
      b.targetX = e.x + (ctx.target.x - e.x) * k;
      b.targetY = e.y + (ctx.target.y - e.y) * k;
      b.path = [];
      break;
    }
    case 'circle':
      b.path = [r(ASHFANG.circle.time), r(ASHFANG.circle.radius), world.rng.chance(0.5) ? 1 : -1];
      break;
    case 'feint':
      b.path = [r(ASHFANG.feint.retreat)];
      break;
    case 'bite':
      b.path = [r(ASHFANG.bite.gap), r(ASHFANG.bite.gap), r(ASHFANG.bite.gap)];
      break;
    case 'breath':
      b.path = [r(ASHFANG.breath.coneDeg)];
      break;
    case 'howl':
      b.path = [];
      break;
  }
  stop(e);
  setAction(e, 'windup', r(ASHFANG.telegraph));
  world.events.push({ type: 'bossAttack', enemyId: e.id, attack: move, stage: 'telegraph', x: e.x, y: e.y });
}

function run(ctx: AIContext, b: BossRuntime, speedK: number): void {
  const e = ctx.enemy;
  const { world, dt } = ctx;
  const move = b.attack as AshfangMove;
  switch (move) {
    case 'zigzag': {
      const [time = 0.9, rate = 12, side = 1] = b.path;
      // weave across the line to the player
      moveAt(e, ctx.angle + Math.sin(b.timer * rate) * ASHFANG.zigzag.weave * side, ASHFANG.zigzag.speed * speedK);
      touch(world, e, b, ASHFANG.zigzag.damage);
      if (b.timer >= time) end(ctx, b);
      return;
    }
    case 'pounce': {
      const left = ASHFANG.pounce.time - b.timer;
      if (left > 0) {
        const k = 1 / Math.max(left, dt);
        e.moveX = (b.targetX - e.x) * k;
        e.moveY = (b.targetY - e.y) * k;
        return;
      }
      stop(e);
      area(world, e.x, e.y, ASHFANG.pounce.radius, ASHFANG.pounce.damage);
      world.events.push({ type: 'enemyAttack', enemyId: e.id, kind: 'slam', x: e.x, y: e.y });
      end(ctx, b);
      return;
    }
    case 'circle': {
      const [time = 1.2, radius = 60, dir = 1] = b.path;
      if (b.step === 0) {
        // run around the player, then lunge straight in
        const from = Math.atan2(e.y - ctx.target.y, e.x - ctx.target.x) + (dir * ASHFANG.circle.speed * speedK * dt) / radius;
        const tx = ctx.target.x + Math.cos(from) * radius;
        const ty = ctx.target.y + Math.sin(from) * radius;
        moveAt(e, Math.atan2(ty - e.y, tx - e.x), ASHFANG.circle.speed * speedK);
        if (b.timer >= time) {
          b.step = 1;
          b.timer = 0;
          b.angle = ctx.angle;
          e.aimAngle = b.angle;
        }
        return;
      }
      moveAt(e, b.angle, ASHFANG.circle.lungeSpeed * speedK);
      touch(world, e, b, ASHFANG.circle.damage);
      if (b.timer >= ASHFANG.circle.lungeTime) end(ctx, b);
      return;
    }
    case 'feint': {
      const [retreat = 0.5] = b.path;
      if (b.step === 0) {
        moveAt(e, ctx.angle + Math.PI, ASHFANG.feint.retreatSpeed * speedK);
        if (b.timer >= retreat) {
          b.step = 1;
          b.timer = 0;
          b.angle = ctx.angle;
          e.aimAngle = b.angle;
        }
        return;
      }
      moveAt(e, b.angle, ASHFANG.feint.chargeSpeed * speedK);
      touch(world, e, b, ASHFANG.feint.damage);
      if (b.timer >= ASHFANG.feint.chargeTime) end(ctx, b);
      return;
    }
    case 'bite': {
      // per bite: a short wind (the gap, impact circle shown) then a lunge that bites
      const bi = Math.floor(b.step / 2);
      const gap = b.path[bi] ?? 0.25;
      if (b.step % 2 === 0) {
        stop(e);
        b.angle = ctx.angle;
        e.aimAngle = b.angle;
        b.targetX = e.x + Math.cos(b.angle) * ASHFANG.bite.reach;
        b.targetY = e.y + Math.sin(b.angle) * ASHFANG.bite.reach;
        if (b.timer >= gap) {
          b.step++;
          b.timer = 0;
          b.hitWall = false;
          world.events.push({ type: 'enemyAttack', enemyId: e.id, kind: 'slam', x: b.targetX, y: b.targetY });
        }
        return;
      }
      moveAt(e, b.angle, ASHFANG.bite.lunge * speedK);
      if (!b.hitWall) {
        b.hitWall = true;
        area(world, e.x + Math.cos(b.angle) * ASHFANG.bite.reach, e.y + Math.sin(b.angle) * ASHFANG.bite.reach, ASHFANG.bite.radius, ASHFANG.bite.damage);
      }
      if (b.timer >= 0.12) {
        b.step++;
        b.timer = 0;
        if (b.step >= ASHFANG.bite.hits * 2) end(ctx, b);
      }
      return;
    }
    case 'breath': {
      stop(e);
      if (b.step === 0) {
        b.step = 1;
        const [cone = 70] = b.path;
        const half = (cone / 2) * DEG_TO_RAD;
        const reach = ASHFANG.breath.range + PLAYER_HURT_RADIUS;
        for (const p of world.players.values()) {
          if (p.state !== 'alive' || distSq(p.x, p.y, e.x, e.y) > reach * reach) continue;
          if (Math.abs(angleDiff(Math.atan2(p.y - e.y, p.x - e.x), b.angle)) <= half) hit(world, p, ASHFANG.breath.damage);
        }
        world.events.push({ type: 'enemyAttack', enemyId: e.id, kind: 'breath', x: e.x, y: e.y });
      }
      if (b.timer >= 0.35) end(ctx, b);
      return;
    }
    case 'howl':
      stop(e);
      if (b.step === 0) {
        b.step = 1;
        e.auxTimer = ASHFANG.howl.time;
      }
      if (b.timer >= 0.5) end(ctx, b);
      return;
  }
}

function hit(world: World, p: PlayerState, damage: number): void {
  damagePlayer(world, p, damage, { ignoreShield: true });
}

/** Contact move: the first touch during this move hits. */
function touch(world: World, e: EnemyState, b: BossRuntime, damage: number): void {
  if (b.hitWall) return;
  const r = e.radius + PLAYER_HURT_RADIUS + 2;
  for (const p of world.players.values()) {
    if (p.state === 'alive' && distSq(p.x, p.y, e.x, e.y) <= r * r) {
      hit(world, p, damage);
      b.hitWall = true;
    }
  }
}

function area(world: World, x: number, y: number, radius: number, damage: number): void {
  const r = radius + PLAYER_HURT_RADIUS;
  for (const p of world.players.values()) if (p.state === 'alive' && distSq(p.x, p.y, x, y) <= r * r) hit(world, p, damage);
}

function end(ctx: AIContext, b: BossRuntime): void {
  const e = ctx.enemy;
  b.lastAttack = b.attack;
  b.attack = null;
  stop(e);
  setAction(e, 'move');
  const rest = ctx.world.rng.range(ASHFANG.pause[0], ASHFANG.pause[1]);
  e.attackTimer = rest * (b.phase === 2 ? ASHFANG.berserkPause : 1);
}
