export type Team = 'player' | 'enemy';

/** One slot of the bullet pool. Inactive slots are reused. */
export interface BulletState {
  /** Unique per spawn (a reused slot gets a new id). */
  id: string;
  active: boolean;
  team: Team;
  ownerId: string;
  x: number;
  y: number;
  vx: number;
  vy: number;
  damage: number;
  radius: number;
  /** Seconds left before it disappears. */
  ttl: number;
}

export function createInactiveBullet(): BulletState {
  return { id: '', active: false, team: 'player', ownerId: '', x: 0, y: 0, vx: 0, vy: 0, damage: 0, radius: 0, ttl: 0 };
}
