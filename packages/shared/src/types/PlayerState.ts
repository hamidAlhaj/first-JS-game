import type { EntityState } from './EntityState';
import type { HeroConfig } from '../config/player';

export type PlayerLifeState = 'alive' | 'dead';

/** Serializable player state. Rendering reads this; only logic writes it. */
export interface PlayerState extends EntityState {
  heroId: string;
  /** Velocity of the last logic step (px/s). */
  vx: number;
  vy: number;
  /** Final aim (after auto-aim), radians. */
  aimAngle: number;
  /** True when the aim is locked on an enemy by auto-aim. */
  autoAimTargetId: string | null;
  /** 1 = facing right, -1 = facing left. */
  facing: 1 | -1;
  moving: boolean;
  hp: number;
  maxHp: number;
  shield: number;
  maxShield: number;
  energy: number;
  maxEnergy: number;
  coins: number;
  state: PlayerLifeState;

  /** Weapon ids per slot. */
  weapons: string[];
  activeSlot: number;
  /** Seconds until the active weapon may attack again. */
  attackCooldown: number;
  /** Seconds left of the current melee slash (0 = none). */
  meleeTimer: number;
  /** Direction of the current melee slash. */
  meleeAngle: number;

  /** Seconds of invulnerability left (blink). */
  invulnTimer: number;
  /** Seconds since the last damage taken (drives shield regen). */
  timeSinceHit: number;
  /** Fractional shield regen accumulated towards the next point. */
  shieldRegenProgress: number;

  /** Skill id (from the hero). */
  skillId: string;
  /** Seconds until the skill can be used again (0 = ready). */
  skillCooldown: number;
  /** Seconds left of the skill's active phase (e.g. the dash). Movement and attacks wait. */
  skillTimer: number;
  /** Direction of the active skill (unit vector). */
  skillDirX: number;
  skillDirY: number;
  /** Damage is ignored while true (Golden Surge dash). */
  skillInvulnerable: boolean;
  /** Seconds spent on lava since the last burn (level 3 hazard). */
  lavaTimer: number;
  /** Forced slide (Banana Swing knock-back): velocity px/s and seconds left; input is ignored meanwhile. */
  pushX: number;
  pushY: number;
  pushTimer: number;
  /** Frost aura slow: seconds left and how much slower (0..1) while it lasts. */
  slowTimer: number;
  slowAmount: number;
  /** Wadjet's Stone Gaze: turned to stone, cannot move, shoot or use the skill. */
  stoneTimer: number;
  /** Neith's net: cannot move or dash (can still shoot). */
  rootTimer: number;
}

export function createPlayerState(
  id: string,
  hero: HeroConfig,
  x: number,
  y: number,
  loadout: readonly string[],
): PlayerState {
  return {
    id,
    heroId: hero.id,
    x,
    y,
    vx: 0,
    vy: 0,
    aimAngle: 0,
    autoAimTargetId: null,
    facing: 1,
    moving: false,
    hp: hero.maxHealth,
    maxHp: hero.maxHealth,
    shield: hero.maxShield,
    maxShield: hero.maxShield,
    energy: hero.maxEnergy,
    maxEnergy: hero.maxEnergy,
    coins: 0,
    state: 'alive',
    weapons: [...loadout],
    activeSlot: 0,
    attackCooldown: 0,
    meleeTimer: 0,
    meleeAngle: 0,
    invulnTimer: 0,
    timeSinceHit: 0,
    shieldRegenProgress: 0,
    skillId: hero.skillId,
    skillCooldown: 0,
    skillTimer: 0,
    skillDirX: 1,
    skillDirY: 0,
    skillInvulnerable: false,
    lavaTimer: 0,
    pushX: 0,
    pushY: 0,
    pushTimer: 0,
    slowTimer: 0,
    slowAmount: 0,
    stoneTimer: 0,
    rootTimer: 0,
  };
}
