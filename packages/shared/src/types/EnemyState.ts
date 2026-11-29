import type { EntityState } from './EntityState';
import type { EnemyConfig } from '../config/enemies';

export type EnemyLifeState = 'alive' | 'dead';

/** Serializable enemy state (step 4 adds AI fields). */
export interface EnemyState extends EntityState {
  typeId: string;
  hp: number;
  maxHp: number;
  radius: number;
  state: EnemyLifeState;
}

export function createEnemyState(id: string, config: EnemyConfig, x: number, y: number, hpMultiplier = 1): EnemyState {
  const hp = Math.round(config.hp * hpMultiplier);
  return { id, typeId: config.id, x, y, hp, maxHp: hp, radius: config.radius, state: 'alive' };
}
