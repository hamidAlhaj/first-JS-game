import type { EntityState } from './EntityState';
import type { HeroConfig } from '../config/player';

export type PlayerLifeState = 'alive' | 'dead';

/** Serializable player state. Rendering reads this; only logic writes it. */
export interface PlayerState extends EntityState {
  heroId: string;
  /** Velocity of the last logic step (px/s). */
  vx: number;
  vy: number;
  aimAngle: number;
  /** 1 = facing right, -1 = facing left. */
  facing: 1 | -1;
  moving: boolean;
  hp: number;
  shield: number;
  energy: number;
  state: PlayerLifeState;
}

export function createPlayerState(id: string, hero: HeroConfig, x: number, y: number): PlayerState {
  return {
    id,
    heroId: hero.id,
    x,
    y,
    vx: 0,
    vy: 0,
    aimAngle: 0,
    facing: 1,
    moving: false,
    hp: hero.maxHealth,
    shield: hero.maxShield,
    energy: hero.maxEnergy,
    state: 'alive',
  };
}
