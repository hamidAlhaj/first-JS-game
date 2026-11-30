import { APE } from '../../config/ape';
import { PLAYER_HURT_RADIUS } from '../../config/combat';
import type { BossAttack, BossRuntime, EnemyState } from '../../types/EnemyState';
import { DEG_TO_RAD, angleDiff, distSq } from '../../util/math';
import { rayToWall } from '../../world/lineOfSight';
import type { World } from '../../world/World';
import { damagePlayer } from '../DamageRules';
import { spawnBullet } from '../spawnBullet';
import { moveAt, setAction, stop } from './common';
import type { AIContext } from './common';

/**
 * Banana Ape state machine (level 3 boss, fights alone).
 *   move (walk toward the nearest player) → windup (telegraph) → attack → move ...
 * Phase 1: Punch Combo (2 telegraphed punches), Ground Pound (shadow on the landing spot).
 * Phase 2 (< 50% HP): Banana Draw (transition), then Banana Swing (cone, knock-back to the
 * arena edge) and a slightly faster Ground Pound.
 *
 * BossRuntime use: `step` = punch number / sub-stage, `timer` = clock inside the attack,
 * `targetX/Y` = pound landing spot or punch impact point, `angle` = locked swing/punch direction.
 */
export function apeBehaviour(ctx: AIContext): void {
  const e = ctx.enemy;
  const b = e.boss;
  if (!b) return;
  b.timer += ctx.dt;

  // phase change: interrupts whatever he is doing and draws the banana
  if (b.phase === 1 && e.hp <= e.maxHp * APE.phase2At) {
    b.phase = 2;
    e.enraged = true;
    ctx.world.events.push({ type: 'bossPhase', enemyId: e.id, phase: 2, x: e.x, y: e.y });
    begin(ctx, b, 'draw', APE.draw.duration, 'attack');
    return;
  }

  if (b.attack === null) {
    walk(ctx, b);
    if (e.attackTimer > 0) return;
    startAttack(ctx, b, choose(ctx, b));
    return;
  }

  switch (b.attack) {
    case 'punch':
      return runPunch(ctx, b);
    case 'pound':
      return runPound(ctx, b);
    case 'swing':
      return runSwing(ctx, b);
    case 'draw':
      stop(e);
      if (e.actionTimer <= 0) end(e, b);
      return;
    default:
      end(e, b);
  }
}

function walk(ctx: AIContext, b: BossRuntime): void {
  const e = ctx.enemy;
  setAction(e, 'move');
  const speed = APE.speed * (b.phase === 2 ? APE.phase2SpeedMultiplier : 1);
  if (ctx.dist > 30) moveAt(e, ctx.angle, speed);
  else stop(e);
}

function choose(ctx: AIContext, b: BossRuntime): BossAttack {
  const near = ctx.dist;
  if (b.phase === 1) {
    if (near <= APE.punch.useWithin && b.lastAttack !== 'punch') return 'punch';
    return b.lastAttack === 'pound' && near <= APE.punch.useWithin * 1.5 ? 'punch' : 'pound';
  }
  if (near <= APE.swing.useWithin && b.lastAttack !== 'swing') return 'swing';
  return b.lastAttack === 'pound' ? 'swing' : 'pound';
}

function startAttack(ctx: AIContext, b: BossRuntime, attack: BossAttack): void {
  const e = ctx.enemy;
  switch (attack) {
    case 'punch':
      aimPunch(ctx, b);
      begin(ctx, b, 'punch', APE.punch.telegraph, 'windup');
      break;
    case 'pound': {
      const dx = ctx.target.x - e.x;
      const dy = ctx.target.y - e.y;
      const d = Math.hypot(dx, dy);
      const k = d > APE.pound.reach ? APE.pound.reach / d : 1;
      b.targetX = e.x + dx * k;
      b.targetY = e.y + dy * k;
      begin(ctx, b, 'pound', b.phase === 1 ? APE.pound.telegraph[0] : APE.pound.telegraph[1], 'windup');
      break;
    }
    case 'swing':
      b.angle = ctx.angle; // locked: the cone shows exactly where it will hit
      e.aimAngle = b.angle;
      begin(ctx, b, 'swing', APE.swing.telegraph, 'windup');
      break;
    default:
      break;
  }
}

function begin(ctx: AIContext, b: BossRuntime, attack: BossAttack, duration: number, action: 'windup' | 'attack'): void {
  const e = ctx.enemy;
  stop(e);
  b.attack = attack;
  b.step = 0;
  b.timer = 0;
  setAction(e, action, duration);
  ctx.world.events.push({ type: 'bossAttack', enemyId: e.id, attack, stage: 'telegraph', x: e.x, y: e.y });
}

/** Locks the next punch: direction and the impact circle in front of the ape. */
function aimPunch(ctx: AIContext, b: BossRuntime): void {
  const e = ctx.enemy;
  b.angle = ctx.angle;
  e.aimAngle = b.angle;
  b.targetX = e.x + Math.cos(b.angle) * APE.punch.reach;
  b.targetY = e.y + Math.sin(b.angle) * APE.punch.reach;
}

/** windup (fist raised, circle shown) → hit + lunge → next punch → recover. */
function runPunch(ctx: AIContext, b: BossRuntime): void {
  const e = ctx.enemy;
  const p = APE.punch;
  if (e.action === 'windup') {
    stop(e);
    if (e.actionTimer > 0) return;
    // impact: the circle moves with the lunge, so hit where it is now
    hitCircle(ctx.world, b.targetX, b.targetY, p.radius, p.damage);
    ctx.world.events.push({ type: 'bossAttack', enemyId: e.id, attack: 'punch', stage: 'release', x: b.targetX, y: b.targetY });
    moveAt(e, b.angle, p.lungeSpeed);
    setAction(e, 'attack', p.lungeTime);
    b.step++;
    return;
  }
  // after a punch
  if (e.actionTimer > 0) return;
  stop(e);
  if (b.step < p.hits) {
    aimPunch(ctx, b);
    setAction(e, 'windup', p.telegraph);
    ctx.world.events.push({ type: 'bossAttack', enemyId: e.id, attack: 'punch', stage: 'telegraph', x: e.x, y: e.y });
    return;
  }
  if (b.step === p.hits) {
    b.step++;
    setAction(e, 'cooldown', p.recover);
    return;
  }
  end(e, b);
}

/** Jumps to the locked spot during the telegraph (shadow shown there), lands: hit + shockwave ring. */
function runPound(ctx: AIContext, b: BossRuntime): void {
  const e = ctx.enemy;
  const p = APE.pound;
  if (e.action === 'windup') {
    // airborne: glide toward the landing spot so he arrives as the telegraph ends
    const left = Math.max(e.actionTimer, ctx.dt);
    const dx = b.targetX - e.x;
    const dy = b.targetY - e.y;
    e.moveX = dx / left;
    e.moveY = dy / left;
    if (e.actionTimer > 0) return;
    stop(e);
    hitCircle(ctx.world, e.x, e.y, p.radius, p.damage);
    ring(ctx, e.x, e.y, p.ringBullets, p.ringGap, p.ringSpeed, p.ringDamage);
    ctx.world.events.push({ type: 'bossAttack', enemyId: e.id, attack: 'pound', stage: 'release', x: e.x, y: e.y });
    setAction(e, 'cooldown', p.recover);
    return;
  }
  stop(e);
  if (e.actionTimer <= 0) end(e, b);
}

/** Cone in front (locked angle): damage and a knock-back slide toward the arena edge. */
function runSwing(ctx: AIContext, b: BossRuntime): void {
  const e = ctx.enemy;
  const s = APE.swing;
  stop(e);
  if (e.action === 'windup') {
    if (e.actionTimer > 0) return;
    const reach = s.range + PLAYER_HURT_RADIUS;
    const half = (s.coneDeg / 2) * DEG_TO_RAD;
    for (const pl of ctx.world.players.values()) {
      if (pl.state !== 'alive' || distSq(e.x, e.y, pl.x, pl.y) > reach * reach) continue;
      const a = Math.atan2(pl.y - e.y, pl.x - e.x);
      if (Math.abs(angleDiff(a, b.angle)) > half) continue;
      if (!damagePlayer(ctx.world, pl, s.damage)) continue;
      // knock-back: slide away from the ape until a wall (or pushMax) stops it
      const dist = rayToWall(ctx.world.grid, pl.x, pl.y, a, s.pushMax);
      pl.pushX = Math.cos(a) * s.pushSpeed;
      pl.pushY = Math.sin(a) * s.pushSpeed;
      pl.pushTimer = Math.max(0, dist - 6) / s.pushSpeed;
    }
    ctx.world.events.push({ type: 'bossAttack', enemyId: e.id, attack: 'swing', stage: 'release', x: e.x, y: e.y });
    setAction(e, 'cooldown', s.recover);
    return;
  }
  if (e.actionTimer <= 0) end(e, b);
}

function hitCircle(world: World, x: number, y: number, radius: number, damage: number): void {
  const r = radius + PLAYER_HURT_RADIUS;
  for (const p of world.players.values()) {
    if (p.state === 'alive' && distSq(p.x, p.y, x, y) <= r * r) damagePlayer(world, p, damage);
  }
}

/** Ring with `gap` bullets left out at a seeded random place (always a way through). */
function ring(ctx: AIContext, x: number, y: number, count: number, gap: number, speed: number, damage: number): void {
  const gapStart = ctx.world.rng.int(0, count - 1);
  for (let i = 0; i < count; i++) {
    if ((i - gapStart + count) % count < gap) continue;
    spawnBullet(ctx.world, {
      team: 'enemy',
      kind: 'shockwave',
      ownerId: ctx.enemy.id,
      x,
      y,
      angle: (i / count) * Math.PI * 2,
      speed,
      damage,
      radius: APE.bulletRadius,
      lifetime: 5,
    });
  }
}

function end(e: EnemyState, b: BossRuntime): void {
  b.lastAttack = b.attack;
  b.attack = null;
  stop(e);
  setAction(e, 'move');
  e.attackTimer = b.phase === 1 ? APE.pause[0] : APE.pause[1];
}
