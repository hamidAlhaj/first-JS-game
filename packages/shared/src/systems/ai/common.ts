import { ENEMY_BULLET } from '../../config/combat';
import type { EnemyConfig } from '../../config/enemies';
import type { BulletKind } from '../../types/BulletState';
import type { EnemyAttackKind } from '../../types/CombatEvent';
import type { EnemyAction, EnemyState } from '../../types/EnemyState';
import type { PlayerState } from '../../types/PlayerState';
import { DEG_TO_RAD } from '../../util/math';
import { hasLineOfSight } from '../../world/lineOfSight';
import type { World } from '../../world/World';
import { spawnBullet } from '../spawnBullet';

/** Everything a behaviour needs for one step. */
export interface AIContext {
  world: World;
  enemy: EnemyState;
  config: EnemyConfig;
  target: PlayerState;
  dt: number;
  /** Distance and angle to the target. */
  dist: number;
  angle: number;
  /** Clear line from the enemy to the target. */
  canSee: boolean;
}

export type Behaviour<C> = (ctx: AIContext, ai: C) => void;

export function buildContext(world: World, enemy: EnemyState, config: EnemyConfig, target: PlayerState, dt: number): AIContext {
  const dx = target.x - enemy.x;
  const dy = target.y - enemy.y;
  return {
    world,
    enemy,
    config,
    target,
    dt,
    dist: Math.hypot(dx, dy),
    angle: Math.atan2(dy, dx),
    canSee: hasLineOfSight(world.grid, enemy.x, enemy.y, target.x, target.y),
  };
}

export function setAction(e: EnemyState, action: EnemyAction, duration = 0): void {
  e.action = action;
  e.actionTimer = duration;
}

export function stop(e: EnemyState): void {
  e.moveX = 0;
  e.moveY = 0;
}

export function moveAt(e: EnemyState, angle: number, speed: number): void {
  e.moveX = Math.cos(angle) * speed;
  e.moveY = Math.sin(angle) * speed;
}

/** Keep roughly `preferred` px from the target: back off, close in, or hold. */
export function keepDistance(ctx: AIContext, preferred: number, tolerance: number, speed: number): void {
  const { enemy, dist, angle, canSee } = ctx;
  if (!canSee || dist > preferred + tolerance) moveAt(enemy, angle, speed);
  else if (dist < preferred - tolerance) moveAt(enemy, angle + Math.PI, speed);
  else stop(enemy);
}

export function attackEvent(ctx: AIContext, kind: EnemyAttackKind): void {
  ctx.world.events.push({ type: 'enemyAttack', enemyId: ctx.enemy.id, kind, x: ctx.enemy.x, y: ctx.enemy.y });
}

export interface FanShot {
  angle: number;
  count: number;
  /** Total spread in degrees (0 = all on `angle`); for a full ring use 360. */
  spreadDeg: number;
  speed: number;
  damage: number;
  kind: BulletKind;
  radius?: number;
  /** Rings only: this many consecutive bullets are left out (a safe gap) starting at `gapStart`. */
  gap?: number;
  gapStart?: number;
  /** Where the bullets start (default: the enemy's centre). */
  fromX?: number;
  fromY?: number;
  /** Homing turn rate, rad/s. */
  homing?: number;
  lifetime?: number;
}

/** Fires `count` enemy bullets evenly across the spread (a ring when spread is 360°). */
export function fireFan(ctx: AIContext, shot: FanShot): void {
  const { world, enemy } = ctx;
  const ring = shot.spreadDeg >= 360;
  const spread = shot.spreadDeg * DEG_TO_RAD;
  const gap = ring ? Math.min(shot.gap ?? 0, shot.count - 1) : 0;
  const gapStart = shot.gapStart ?? 0;
  for (let i = 0; i < shot.count; i++) {
    if (gap > 0 && (i - gapStart + shot.count) % shot.count < gap) continue;
    let a = shot.angle;
    if (ring) a += (i / shot.count) * Math.PI * 2;
    else if (shot.count > 1) a += -spread / 2 + (spread * i) / (shot.count - 1);
    spawnBullet(world, {
      team: 'enemy',
      kind: shot.kind,
      ownerId: enemy.id,
      x: shot.fromX ?? enemy.x,
      y: shot.fromY ?? enemy.y,
      angle: a,
      speed: shot.speed,
      damage: shot.damage,
      radius: shot.radius ?? ENEMY_BULLET.radius,
      lifetime: shot.lifetime ?? ENEMY_BULLET.lifetime,
      homing: shot.homing ?? 0,
    });
  }
}
