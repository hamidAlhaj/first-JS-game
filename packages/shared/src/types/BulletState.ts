export type Team = 'player' | 'enemy';

/** Visual/gameplay flavour of a bullet (picks its texture). */
export type BulletKind = 'pistol' | 'enemy' | 'boss' | 'leaf' | 'seed' | 'orb' | 'shockwave' | 'shard' | 'frostLeaf' | 'arrow' | 'feather' | 'magic' | 'venom' | 'sound';

/** One slot of the bullet pool. Inactive slots are reused. */
export interface BulletState {
  /** Unique per spawn (a reused slot gets a new id). */
  id: string;
  active: boolean;
  team: Team;
  kind: BulletKind;
  ownerId: string;
  x: number;
  y: number;
  vx: number;
  vy: number;
  damage: number;
  radius: number;
  /** Seconds left before it disappears. */
  ttl: number;
  /** Homing turn rate toward the nearest player, rad/s (0 = flies straight). */
  homing: number;
}

export function createInactiveBullet(): BulletState {
  return {
    id: '',
    active: false,
    team: 'player',
    kind: 'pistol',
    ownerId: '',
    x: 0,
    y: 0,
    vx: 0,
    vy: 0,
    damage: 0,
    radius: 0,
    ttl: 0,
    homing: 0,
  };
}
