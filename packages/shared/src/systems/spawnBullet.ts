import { ENEMY_BULLET } from '../config/combat';
import type { BulletKind, BulletState, Team } from '../types/BulletState';
import type { World } from '../world/World';

export interface BulletSpawn {
  team: Team;
  kind: BulletKind;
  ownerId: string;
  x: number;
  y: number;
  angle: number;
  speed: number;
  damage: number;
  radius: number;
  lifetime: number;
  /** Turn rate toward the nearest player, rad/s. */
  homing?: number;
}

/** Takes a slot from the pool. Returns null if the pool is full (the shot is dropped). */
export function spawnBullet(world: World, s: BulletSpawn): BulletState | null {
  const b = world.bullets.acquire(world.ids.next('bullet'));
  if (!b) return null;
  b.team = s.team;
  b.kind = s.kind;
  b.ownerId = s.ownerId;
  b.x = s.x;
  b.y = s.y;
  // fairness: enemy shots are always slower than the player
  const speed = s.team === 'enemy' ? Math.min(s.speed, ENEMY_BULLET.maxSpeed) : s.speed;
  b.vx = Math.cos(s.angle) * speed;
  b.vy = Math.sin(s.angle) * speed;
  b.damage = s.damage;
  b.radius = s.radius;
  b.ttl = s.lifetime;
  b.homing = s.homing ?? 0;
  return b;
}
