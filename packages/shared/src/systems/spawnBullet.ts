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
  b.vx = Math.cos(s.angle) * s.speed;
  b.vy = Math.sin(s.angle) * s.speed;
  b.damage = s.damage;
  b.radius = s.radius;
  b.ttl = s.lifetime;
  return b;
}
