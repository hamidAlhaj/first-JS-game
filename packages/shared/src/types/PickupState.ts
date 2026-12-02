import type { EntityState } from './EntityState';

export type PickupKind = 'ammo' | 'coin' | 'potion' | 'armor';

/** A dropped item lying in the world. */
export interface PickupState extends EntityState {
  kind: PickupKind;
  value: number;
  vx: number;
  vy: number;
  /** Player it is flying to (magnet), or null. */
  targetId: string | null;
  /** Current magnet speed, px/s. */
  speed: number;
}
