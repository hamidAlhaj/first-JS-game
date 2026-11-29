import { GRAVEMAW } from './boss';
/**
 * Enemy definitions — docs/GAME_DESIGN.md is the source of truth for HP and behaviour.
 * Behaviour-specific numbers live in each enemy's `ai` block.
 */

export interface DropTable {
  /** Energy orbs dropped: uniform integer in [min, max]. */
  readonly energyMin: number;
  readonly energyMax: number;
  /** Chance (0..1) of dropping one coin. */
  readonly coinChance: number;
  /** Chance (0..1) of dropping a small potion. */
  readonly potionChance: number;
}

/** Where an enemy may appear (used by the room/wave spawner in steps 5 and 7). */
export interface SpawnRule {
  /** Relative pick weight inside a wave (1 = normal, < 1 = rare). */
  readonly weight: number;
  /** Hard cap per wave (omit = no cap). */
  readonly maxPerWave?: number;
}

export interface SlimeAI {
  readonly behaviour: 'slime';
  readonly hopInterval: number;
  /** Squash telegraph before each hop, s. */
  readonly hopWindup: number;
  readonly hopDuration: number;
  readonly hopSpeed: number;
  /** Enemy id spawned on death (omit = no split). */
  readonly splitInto?: string;
  readonly splitCount?: number;
}

export interface BatAI {
  readonly behaviour: 'bat';
  readonly cruiseSpeed: number;
  /** How often the erratic flight picks a new wobble direction, s. */
  readonly wobbleInterval: number;
  readonly diveInterval: number;
  /** Hover-and-shake telegraph before a dive, s. */
  readonly diveWindup: number;
  readonly diveSpeed: number;
  readonly diveDuration: number;
  readonly diveRange: number;
}

export interface ArcherAI {
  readonly behaviour: 'archer';
  readonly speed: number;
  readonly preferredDistance: number;
  readonly distanceTolerance: number;
  readonly fireInterval: number;
  readonly windup: number;
  readonly arrowSpeed: number;
  readonly arrowDamage: number;
  readonly range: number;
}

export interface BeetleAI {
  readonly behaviour: 'beetle';
  readonly speed: number;
  /** How fast it turns its armored front toward the target, rad/s. */
  readonly turnRate: number;
  /** Width of the armored front, degrees. Bullets hitting inside it deal 0. */
  readonly armorArcDeg: number;
}

export interface WispAI {
  readonly behaviour: 'wisp';
  readonly driftSpeed: number;
  readonly driftChangeInterval: number;
  readonly ringInterval: number;
  readonly windup: number;
  readonly ringCount: number;
  readonly bulletSpeed: number;
  readonly bulletDamage: number;
}

export interface DroneAI {
  readonly behaviour: 'drone';
  readonly speed: number;
  readonly preferredDistance: number;
  readonly cooldown: number;
  /** Telegraph: the red aim line is shown this long, then the laser fires. */
  readonly chargeTime: number;
  readonly beamTime: number;
  readonly beamLength: number;
  readonly beamDamage: number;
  readonly range: number;
}

export interface PyreFiendAI {
  readonly behaviour: 'pyreFiend';
  readonly speed: number;
  readonly fireInterval: number;
  /** It stops walking for this long before firing (telegraph). */
  readonly windup: number;
  readonly fanCount: number;
  readonly fanSpreadDeg: number;
  readonly bulletSpeed: number;
  readonly bulletDamage: number;
  readonly range: number;
  /** Enrage below this HP fraction. */
  readonly enrageAt: number;
  readonly enragedSpeedMultiplier: number;
  readonly enragedFanCount: number;
}

/** The level 3 boss (see config/boss.ts for its numbers). */
export interface BossAI {
  readonly behaviour: 'boss';
}

export type EnemyAIConfig = SlimeAI | BatAI | ArcherAI | BeetleAI | WispAI | DroneAI | PyreFiendAI | BossAI;

export interface EnemyConfig {
  readonly id: string;
  readonly name: string;
  readonly hp: number;
  /** Body radius in px (hits, collision box, auto-aim). */
  readonly radius: number;
  /** Damage dealt by touching the player (0 = harmless to touch). */
  readonly contactDamage: number;
  /** Flies over hazards; drawn hovering above its shadow. */
  readonly flying: boolean;
  /** Bosses ignore knockback and stuns. */
  readonly boss?: boolean;
  readonly drops: DropTable;
  /** Level number → spawn rule. Missing level = never spawns there. */
  readonly spawn: Readonly<Partial<Record<1 | 2 | 3, SpawnRule>>>;
  readonly ai: EnemyAIConfig;
}

const STANDARD_DROPS: DropTable = { energyMin: 1, energyMax: 3, coinChance: 0.5, potionChance: 0.05 };

export const MOSS_SLIME: EnemyConfig = {
  id: 'moss_slime',
  name: 'Moss Slime',
  hp: 6,
  radius: 5,
  contactDamage: 1,
  flying: false,
  drops: STANDARD_DROPS,
  spawn: { 1: { weight: 1 }, 2: { weight: 1 } },
  ai: {
    behaviour: 'slime',
    hopInterval: 1.2,
    hopWindup: 0.25,
    hopDuration: 0.35,
    hopSpeed: 70,
    splitInto: 'mini_slime',
    splitCount: 2,
  },
};

/** Spawned only by a dying Moss Slime. */
export const MINI_SLIME: EnemyConfig = {
  id: 'mini_slime',
  name: 'Mini Slime',
  hp: 2,
  radius: 3,
  contactDamage: 1,
  flying: false,
  drops: { energyMin: 0, energyMax: 1, coinChance: 0.2, potionChance: 0 },
  spawn: {},
  ai: { behaviour: 'slime', hopInterval: 0.9, hopWindup: 0.2, hopDuration: 0.3, hopSpeed: 80 },
};

export const CAVE_BAT: EnemyConfig = {
  id: 'cave_bat',
  name: 'Cave Bat',
  hp: 4,
  radius: 5,
  contactDamage: 1,
  flying: true,
  drops: STANDARD_DROPS,
  spawn: { 1: { weight: 1 }, 2: { weight: 1 }, 3: { weight: 1 } },
  ai: {
    behaviour: 'bat',
    cruiseSpeed: 55,
    wobbleInterval: 0.35,
    diveInterval: 2.2,
    diveWindup: 0.35,
    diveSpeed: 160,
    diveDuration: 0.45,
    diveRange: 110,
  },
};

export const BONE_ARCHER: EnemyConfig = {
  id: 'bone_archer',
  name: 'Bone Archer',
  hp: 8,
  radius: 6,
  contactDamage: 0,
  flying: false,
  drops: STANDARD_DROPS,
  spawn: { 1: { weight: 1 }, 2: { weight: 1 }, 3: { weight: 1 } },
  ai: {
    behaviour: 'archer',
    speed: 35,
    preferredDistance: 120,
    distanceTolerance: 6,
    fireInterval: 1.5,
    windup: 0.35,
    arrowSpeed: 75,
    arrowDamage: 1,
    range: 220,
  },
};

export const SHIELD_BEETLE: EnemyConfig = {
  id: 'shield_beetle',
  name: 'Shield Beetle',
  hp: 14,
  radius: 8,
  contactDamage: 1,
  flying: false,
  drops: STANDARD_DROPS,
  spawn: { 2: { weight: 1 }, 3: { weight: 1 } },
  ai: { behaviour: 'beetle', speed: 28, turnRate: 1.5, armorArcDeg: 120 },
};

export const EMBER_WISP: EnemyConfig = {
  id: 'ember_wisp',
  name: 'Ember Wisp',
  hp: 7,
  radius: 7,
  contactDamage: 0,
  flying: true,
  drops: STANDARD_DROPS,
  spawn: { 3: { weight: 1 } },
  ai: {
    behaviour: 'wisp',
    driftSpeed: 18,
    driftChangeInterval: 1.5,
    ringInterval: 3,
    windup: 0.6,
    ringCount: 8,
    bulletSpeed: 55,
    bulletDamage: 1,
  },
};

export const RUST_DRONE: EnemyConfig = {
  id: 'rust_drone',
  name: 'Rust Drone',
  hp: 10,
  radius: 7,
  contactDamage: 0,
  flying: true,
  drops: STANDARD_DROPS,
  spawn: { 3: { weight: 1 } },
  ai: {
    behaviour: 'drone',
    speed: 32,
    preferredDistance: 110,
    cooldown: 2.5,
    chargeTime: 0.8,
    beamTime: 0.15,
    beamLength: 240,
    beamDamage: 1,
    range: 200,
  },
};

export const PYRE_FIEND: EnemyConfig = {
  id: 'pyre_fiend',
  name: 'Pyre Fiend',
  hp: 16,
  radius: 8,
  contactDamage: 1,
  flying: false,
  drops: { energyMin: 2, energyMax: 6, coinChance: 0.8, potionChance: 0.05 },
  spawn: { 2: { weight: 0.12, maxPerWave: 1 }, 3: { weight: 1 } },
  ai: {
    behaviour: 'pyreFiend',
    speed: 32,
    fireInterval: 2,
    windup: 0.35,
    fanCount: 3,
    fanSpreadDeg: 30,
    bulletSpeed: 65,
    bulletDamage: 1,
    range: 220,
    enrageAt: 0.5,
    enragedSpeedMultiplier: 1.4,
    enragedFanCount: 5,
  },
};

export const ENEMIES: Readonly<Record<string, EnemyConfig>> = {
  [MOSS_SLIME.id]: MOSS_SLIME,
  [MINI_SLIME.id]: MINI_SLIME,
  [CAVE_BAT.id]: CAVE_BAT,
  [BONE_ARCHER.id]: BONE_ARCHER,
  [SHIELD_BEETLE.id]: SHIELD_BEETLE,
  [EMBER_WISP.id]: EMBER_WISP,
  [RUST_DRONE.id]: RUST_DRONE,
  [PYRE_FIEND.id]: PYRE_FIEND,
  [GRAVEMAW.id]: GRAVEMAW,
};

/** The 7 spawnable enemy types, in GAME_DESIGN order (debug spawner cycles through these). */
export const ENEMY_ROSTER: readonly string[] = [
  MOSS_SLIME.id,
  CAVE_BAT.id,
  BONE_ARCHER.id,
  SHIELD_BEETLE.id,
  EMBER_WISP.id,
  RUST_DRONE.id,
  PYRE_FIEND.id,
];

/** Elite variant (L2+): stronger and richer. */
export const ELITE = {
  chance: 0.1,
  hpMultiplier: 2,
  dropMultiplier: 2,
  minLevel: 2,
} as const;

/** Seconds an enemy is shown spawning (untargetable, harmless) before it acts. */
export const ENEMY_SPAWN_TIME = 0.5;

/** Separation push between overlapping enemies, px/s. */
export const ENEMY_SEPARATION_SPEED = 40;

/** Knockback decays with this rate (1/s); total push distance = impulse / rate. */
export const KNOCKBACK_DECAY = 12;

/** Small push from a pistol bullet hit, px. */
export const BULLET_KNOCKBACK = 3;

export function getEnemy(id: string): EnemyConfig | undefined {
  return ENEMIES[id];
}
