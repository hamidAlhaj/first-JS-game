import { FAIRNESS, PLAYER_HURT_RADIUS } from '../config/combat';
import { ENEMY_SEPARATION_SPEED, KNOCKBACK_DECAY, getEnemy } from '../config/enemies';
import { moveAndCollide } from '../movement/collideBox';
import type { EnemyState } from '../types/EnemyState';
import { distSq } from '../util/math';
import type { World } from '../world/World';
import { archerBehaviour } from './ai/archerAI';
import { batBehaviour } from './ai/batAI';
import { beetleBehaviour } from './ai/beetleAI';
import { buildContext, setAction, stop } from './ai/common';
import type { AIContext } from './ai/common';
import { droneBehaviour } from './ai/droneAI';
import { gravemawBehaviour } from './ai/gravemawAI';
import { pyreFiendBehaviour } from './ai/pyreFiendAI';
import { slimeBehaviour } from './ai/slimeAI';
import { wispBehaviour } from './ai/wispAI';
import { damagePlayer } from './DamageRules';
import { nearestPlayer } from './targeting';

/**
 * Runs every enemy for one fixed step: spawn timer, stun, behaviour (targeting the
 * NEAREST player), movement with knockback and wall collision, separation, contact damage.
 */
export class EnemyAISystem {
  update(world: World, dt: number): void {
    for (const e of world.enemies.values()) {
      if (e.state === 'dead') continue;
      if (e.state === 'spawning') {
        e.spawnTimer -= dt;
        if (e.spawnTimer <= 0) {
          e.spawnTimer = 0;
          e.state = 'alive';
        }
        continue;
      }
      const config = getEnemy(e.typeId);
      if (!config) continue;

      e.attackTimer = Math.max(0, e.attackTimer - dt);
      e.actionTimer = Math.max(0, e.actionTimer - dt);
      e.auxTimer = Math.max(0, e.auxTimer - dt);
      e.contactTimer = Math.max(0, e.contactTimer - dt);

      if (e.stunTimer > 0) {
        e.stunTimer = Math.max(0, e.stunTimer - dt);
        stop(e);
        setAction(e, 'idle');
      } else {
        const target = nearestPlayer(world, e.x, e.y);
        e.targetId = target?.id ?? null;
        if (target) {
          runBehaviour(buildContext(world, e, config, target, dt));
          if (config.ai.behaviour === 'beetle') {
            // the beetle's sprite shows its armor: face where the armor points
            const ax = Math.cos(e.aimAngle);
            if (Math.abs(ax) > 0.05) e.facing = ax < 0 ? -1 : 1;
          } else if (e.action !== 'attack' || config.ai.behaviour !== 'bat') {
            // face the target (bats keep facing their dive direction)
            const dx = target.x - e.x;
            if (Math.abs(dx) > 1) e.facing = dx < 0 ? -1 : 1;
          }
        } else {
          stop(e);
          setAction(e, 'idle');
        }
      }
      this.integrate(world, e, dt);
    }
    this.separate(world, dt);
    this.contactDamage(world);
  }

  private integrate(world: World, e: EnemyState, dt: number): void {
    const startX = e.x;
    const startY = e.y;
    const box = { x: e.x, y: e.y, halfW: e.radius, halfH: e.radius };
    moveAndCollide(world.grid, box, (e.moveX + e.kbX) * dt, (e.moveY + e.kbY) * dt);
    e.x = box.x;
    e.y = box.y;
    e.vx = (e.x - startX) / dt;
    e.vy = (e.y - startY) / dt;
    const decay = Math.exp(-KNOCKBACK_DECAY * dt);
    e.kbX *= decay;
    e.kbY *= decay;
    if (Math.abs(e.kbX) < 1) e.kbX = 0;
    if (Math.abs(e.kbY) < 1) e.kbY = 0;
  }

  /** Gently pushes overlapping enemies apart so groups don't stack into one sprite. */
  private separate(world: World, dt: number): void {
    const list = [...world.enemies.values()].filter((e) => e.state === 'alive');
    for (let i = 0; i < list.length; i++) {
      const a = list[i];
      if (!a) continue;
      for (let j = i + 1; j < list.length; j++) {
        const b = list[j];
        if (!b) continue;
        const r = a.radius + b.radius;
        const d2 = distSq(a.x, a.y, b.x, b.y);
        if (d2 >= r * r) continue;
        const d = Math.sqrt(d2) || 1;
        // identical positions: push along a fixed axis so it stays deterministic
        const nx = d2 === 0 ? 1 : (b.x - a.x) / d;
        const ny = d2 === 0 ? 0 : (b.y - a.y) / d;
        const push = Math.min((r - d) / 2, ENEMY_SEPARATION_SPEED * dt);
        const boxA = { x: a.x, y: a.y, halfW: a.radius, halfH: a.radius };
        const boxB = { x: b.x, y: b.y, halfW: b.radius, halfH: b.radius };
        moveAndCollide(world.grid, boxA, -nx * push, -ny * push);
        moveAndCollide(world.grid, boxB, nx * push, ny * push);
        a.x = boxA.x;
        a.y = boxA.y;
        b.x = boxB.x;
        b.y = boxB.y;
      }
    }
  }

  private contactDamage(world: World): void {
    for (const e of world.enemies.values()) {
      if (e.state !== 'alive' || e.stunTimer > 0 || e.contactTimer > 0) continue;
      const config = getEnemy(e.typeId);
      if (!config || config.contactDamage <= 0) continue;
      for (const p of world.players.values()) {
        if (p.state !== 'alive') continue;
        const r = e.radius + PLAYER_HURT_RADIUS;
        if (distSq(e.x, e.y, p.x, p.y) <= r * r && damagePlayer(world, p, config.contactDamage)) {
          e.contactTimer = FAIRNESS.contactInterval;
        }
      }
    }
  }
}

function runBehaviour(ctx: AIContext): void {
  const ai = ctx.config.ai;
  switch (ai.behaviour) {
    case 'slime':
      slimeBehaviour(ctx, ai);
      break;
    case 'bat':
      batBehaviour(ctx, ai);
      break;
    case 'archer':
      archerBehaviour(ctx, ai);
      break;
    case 'beetle':
      beetleBehaviour(ctx, ai);
      break;
    case 'wisp':
      wispBehaviour(ctx, ai);
      break;
    case 'drone':
      droneBehaviour(ctx, ai);
      break;
    case 'pyreFiend':
      pyreFiendBehaviour(ctx, ai);
      break;
    case 'boss':
      gravemawBehaviour(ctx);
      break;
  }
}
