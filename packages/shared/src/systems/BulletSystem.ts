import { isHittable } from '../types/EnemyState';
import { PLAYER_HURT_RADIUS } from '../config/combat';
import { BULLET_KNOCKBACK } from '../config/enemies';
import { distSq } from '../util/math';
import { pointInWall } from '../world/lineOfSight';
import type { World } from '../world/World';
import { damageEnemy, damagePlayer } from './DamageRules';

/**
 * Moves every active bullet, then resolves walls, enemies (player bullets)
 * and players (enemy bullets). Pure logic on the World.
 */
export class BulletSystem {
  update(world: World, dt: number): void {
    for (const b of world.bullets.items) {
      if (!b.active) continue;

      b.ttl -= dt;
      if (b.ttl <= 0) {
        world.bullets.release(b);
        continue;
      }
      b.x += b.vx * dt;
      b.y += b.vy * dt;

      if (pointInWall(world.grid, b.x, b.y)) {
        world.events.push({ type: 'bulletWall', x: b.x, y: b.y });
        world.bullets.release(b);
        continue;
      }

      if (b.team === 'player') {
        for (const e of world.enemies.values()) {
          if (!isHittable(e)) continue;
          const r = e.radius + b.radius;
          if (distSq(b.x, b.y, e.x, e.y) > r * r) continue;
          const angle = Math.atan2(b.vy, b.vx);
          damageEnemy(world, e, b.damage, angle, BULLET_KNOCKBACK);
          world.bullets.release(b);
          break;
        }
      } else {
        for (const p of world.players.values()) {
          if (p.state !== 'alive') continue;
          const r = PLAYER_HURT_RADIUS + b.radius;
          if (distSq(b.x, b.y, p.x, p.y) <= r * r) {
            // An invulnerable player lets bullets pass through (they are not consumed).
            if (damagePlayer(world, p, b.damage)) world.bullets.release(b);
            break;
          }
        }
      }
    }
  }
}
