import { BOSS, BOSS_ATTACKS } from '../../config/boss';
import { PLAYER_HURT_RADIUS } from '../../config/combat';
import type { BossAttack, BossRuntime, EnemyState } from '../../types/EnemyState';
import { DEG_TO_RAD, distSq } from '../../util/math';
import { boxHitsWall } from '../../movement/collideBox';
import type { World } from '../../world/World';
import { damagePlayer } from '../DamageRules';
import { spawnBullet } from '../spawnBullet';
import { farFromPlayers, spawnEnemy } from '../spawnEnemy';
import { moveAt, setAction, stop } from './common';
import type { AIContext } from './common';

/**
 * Gravemaw state machine (also used by Frost Gravemaw and, for now, the Banana Ape).
 *   move (walk toward the nearest player) → windup (telegraph) → attack → move ...
 * Phase 1: Chain Slam, Furnace Spray; Summon every 20 s.
 * Phase 2 (< 50% HP): 30% faster, adds Spiral Burst and Charge (Summon stops).
 */
export function gravemawBehaviour(ctx: AIContext): void {
  const e = ctx.enemy;
  const b = e.boss;
  if (!b) return;
  const { world, dt } = ctx;

  // phase change
  if (b.phase === 1 && e.hp <= e.maxHp * BOSS.phase2At) {
    b.phase = 2;
    e.enraged = true;
    world.events.push({ type: 'bossPhase', enemyId: e.id, phase: 2, x: e.x, y: e.y });
  }
  if (b.phase === 1) b.summonTimer = Math.max(0, b.summonTimer - dt);
  b.timer += dt;

  if (b.attack === null) {
    walk(ctx, b);
    if (e.attackTimer > 0) return;
    const next = chooseAttack(world, e, b);
    startAttack(ctx, b, next);
    return;
  }

  if (e.action === 'windup') {
    stop(e);
    if (b.attack === 'charge') return finishWindupWhenDone(ctx, b); // aim stays locked
    if (b.attack === 'spray' || b.attack === 'spiral') e.aimAngle = ctx.angle;
    finishWindupWhenDone(ctx, b);
    return;
  }

  // action === 'attack' (or the short recovery after it, tracked by actionTimer)
  switch (b.attack) {
    case 'slam':
    case 'summon':
      stop(e);
      if (e.actionTimer <= 0) endAttack(e, b);
      return;
    case 'spray':
      return runSpray(ctx, b);
    case 'spiral':
      return runSpiral(ctx, b);
    case 'charge':
      return runCharge(ctx, b);
  }
}

function walk(ctx: AIContext, b: BossRuntime): void {
  const e = ctx.enemy;
  setAction(e, 'move');
  const speed = BOSS.speed * (b.phase === 2 ? BOSS.phase2SpeedMultiplier : 1);
  // keep a little distance so slams and sprays have room
  if (ctx.dist > 48) moveAt(e, ctx.angle, speed);
  else stop(e);
}

function chooseAttack(world: World, e: EnemyState, b: BossRuntime): BossAttack {
  if (b.phase === 1 && b.summonTimer <= 0 && minionsAlive(world, e) < BOSS.summon.maxAlive) return 'summon';
  const pool: readonly BossAttack[] = BOSS_ATTACKS[b.phase].filter((a) => a !== b.lastAttack);
  return world.rng.pick(pool);
}

function minionsAlive(world: World, boss: EnemyState): number {
  let n = 0;
  for (const other of world.enemies.values()) if (other.id !== boss.id && other.state !== 'dead') n++;
  return n;
}

function startAttack(ctx: AIContext, b: BossRuntime, attack: BossAttack): void {
  const e = ctx.enemy;
  stop(e);
  b.attack = attack;
  b.step = 0;
  b.timer = 0;
  b.hitWall = false;
  e.aimAngle = ctx.angle;
  let telegraph = 0;
  switch (attack) {
    case 'slam': {
      // impact point: the target, pulled in to the slam's reach
      const dx = ctx.target.x - e.x;
      const dy = ctx.target.y - e.y;
      const d = Math.hypot(dx, dy);
      const k = d > BOSS.chainSlam.reach ? BOSS.chainSlam.reach / d : 1;
      b.targetX = e.x + dx * k;
      b.targetY = e.y + dy * k;
      telegraph = BOSS.chainSlam.telegraph;
      break;
    }
    case 'spray':
      telegraph = BOSS.furnaceSpray.telegraph;
      break;
    case 'summon':
      telegraph = BOSS.summon.telegraph;
      break;
    case 'spiral':
      telegraph = BOSS.spiralBurst.telegraph;
      break;
    case 'charge':
      b.angle = ctx.angle; // locked at the start: the red line shows exactly where it will go
      e.aimAngle = b.angle;
      telegraph = BOSS.charge.telegraph;
      break;
  }
  setAction(e, 'windup', telegraph);
  ctx.world.events.push({ type: 'bossAttack', enemyId: e.id, attack, stage: 'telegraph', x: e.x, y: e.y });
}

function finishWindupWhenDone(ctx: AIContext, b: BossRuntime): void {
  const e = ctx.enemy;
  if (e.actionTimer > 0 || !b.attack) return;
  b.step = 0;
  b.timer = 0;
  const { world } = ctx;
  world.events.push({ type: 'bossAttack', enemyId: e.id, attack: b.attack, stage: 'release', x: e.x, y: e.y });
  switch (b.attack) {
    case 'slam': {
      const s = BOSS.chainSlam;
      const r = s.radius + PLAYER_HURT_RADIUS;
      for (const p of world.players.values()) {
        if (p.state === 'alive' && distSq(p.x, p.y, b.targetX, b.targetY) <= r * r) damagePlayer(world, p, s.damage);
      }
      ring(ctx, b.targetX, b.targetY, s.ringBullets, s.ringSpeed, s.ringDamage, s.ringGap);
      setAction(e, 'attack', s.recover);
      break;
    }
    case 'summon': {
      const s = BOSS.summon;
      const summonId = ctx.config.ai.behaviour === 'boss' ? ctx.config.ai.summonId : 'rust_drone';
      for (let i = 0; i < s.count; i++) {
        // try the planned spot, then rotate around the boss; skip the minion if no spot is fair
        for (let t = 0; t < 8; t++) {
          const a = (i / s.count) * Math.PI * 2 + Math.PI / 2 + (t * Math.PI) / 4;
          const x = e.x + Math.cos(a) * s.distance;
          const y = e.y + Math.sin(a) * s.distance;
          if (boxHitsWall(world.grid, x, y, 8, 8) || !farFromPlayers(world, x, y)) continue;
          spawnEnemy(world, summonId, x, y);
          break;
        }
      }
      b.summonTimer = s.every;
      setAction(e, 'attack', s.recover);
      break;
    }
    case 'spray':
      b.angle = e.aimAngle;
      setAction(e, 'attack', 0);
      break;
    case 'spiral':
      b.angle = ctx.angle;
      setAction(e, 'attack', 0);
      break;
    case 'charge':
      setAction(e, 'attack', 0);
      break;
  }
}

/** Sweeps a cone of 12 bullets from one side to the other. */
function runSpray(ctx: AIContext, b: BossRuntime): void {
  const e = ctx.enemy;
  const s = BOSS.furnaceSpray;
  stop(e);
  const half = (s.coneDeg / 2) * DEG_TO_RAD;
  while (b.step < s.bullets && b.timer >= b.step * s.interval) {
    const t = b.step / Math.max(1, s.bullets - 1);
    shoot(ctx, e.x, e.y, b.angle - half + 2 * half * t, s.speed, s.damage);
    b.step++;
  }
  if (b.step >= s.bullets && b.timer >= s.bullets * s.interval + s.recover) endAttack(e, b);
}

/** Rotating spiral of bullets for 3 s. */
function runSpiral(ctx: AIContext, b: BossRuntime): void {
  const e = ctx.enemy;
  const s = BOSS.spiralBurst;
  stop(e);
  const volleys = Math.floor(s.duration / s.interval);
  while (b.step < volleys && b.timer >= b.step * s.interval) {
    // bursts (fire burstOn volleys, skip burstOff) leave walk-through gaps in every arm
    const firing = b.step % (s.burstOn + s.burstOff) < s.burstOn;
    const base = b.angle + b.step * s.turnDeg * DEG_TO_RAD;
    if (firing) for (let arm = 0; arm < s.arms; arm++) shoot(ctx, e.x, e.y, base + (arm / s.arms) * Math.PI * 2, s.speed, s.damage);
    b.step++;
  }
  if (b.step >= volleys && b.timer >= s.duration + s.recover) endAttack(e, b);
}

/** Dash along the locked line; slamming into a wall stuns Gravemaw (damage window). */
function runCharge(ctx: AIContext, b: BossRuntime): void {
  const e = ctx.enemy;
  const s = BOSS.charge;
  if (b.hitWall || b.timer >= s.maxTime) {
    stop(e);
    if (b.timer >= s.maxTime + s.recover || b.hitWall) endAttack(e, b);
    return;
  }
  // after the first step, a big speed loss means we ran into a wall
  if (b.step > 0 && Math.hypot(e.vx, e.vy) < s.speed * 0.5) {
    b.hitWall = true;
    stop(e);
    e.stunTimer = s.wallStun; // self-stun: Gravemaw stands dazed (boss is immune to other stuns)
    ctx.world.events.push({ type: 'bossAttack', enemyId: e.id, attack: 'charge', stage: 'wall', x: e.x, y: e.y });
    return;
  }
  moveAt(e, b.angle, s.speed);
  b.step++;
}

function endAttack(e: EnemyState, b: BossRuntime): void {
  b.lastAttack = b.attack;
  b.attack = null;
  stop(e);
  setAction(e, 'move');
  e.attackTimer = b.phase === 1 ? BOSS.pause[0] : BOSS.pause[1];
}

/** Ring of bullets with `gap` consecutive bullets left out at a seeded random place (always a way through). */
function ring(ctx: AIContext, x: number, y: number, count: number, speed: number, damage: number, gap: number): void {
  const gapStart = ctx.world.rng.int(0, count - 1);
  for (let i = 0; i < count; i++) {
    if ((i - gapStart + count) % count < gap) continue;
    shoot(ctx, x, y, (i / count) * Math.PI * 2, speed, damage);
  }
}

function shoot(ctx: AIContext, x: number, y: number, angle: number, speed: number, damage: number): void {
  spawnBullet(ctx.world, {
    team: 'enemy',
    kind: 'boss',
    ownerId: ctx.enemy.id,
    x,
    y,
    angle,
    speed,
    damage,
    radius: BOSS.bulletRadius,
    lifetime: 5,
  });
}
