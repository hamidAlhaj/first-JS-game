import type { BulletKind } from '../types/BulletState';
import { BANANA_APE } from './ape';
import { GRAVEMAW } from './boss';
import type { LevelNumber } from './levels';
/**
 * Enemy definitions — docs/GAME_DESIGN.md is the source of truth for HP and behaviour.
 * Behaviour-specific numbers live in each enemy's `ai` block.
 * RULE: every biome uses ONLY the monsters our artist sends for it (Forest: the five below).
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

/** Hops toward the nearest player: squash (telegraph) → hop → rest. */
export interface HopperAI {
  readonly behaviour: 'hopper';
  readonly hopInterval: number;
  readonly hopWindup: number;
  readonly hopDuration: number;
  readonly hopSpeed: number;
}

/**
 * Hidden mine: buried and untargetable until a player comes within `triggerRadius`, then bursts
 * out for `burstDamage` (unavoidable by design — the one exception to the fairness rules) and
 * afterwards hops slowly like a hopper. It never buries again.
 */
export interface MineAI {
  readonly behaviour: 'mine';
  readonly triggerRadius: number;
  readonly burstDamage: number;
  /** Pop-out animation time before it starts hopping, s. */
  readonly burstTime: number;
  readonly hop: Omit<HopperAI, 'behaviour'>;
}

/** Keeps its distance and throws one projectile every `fireInterval`. */
export interface ShooterAI {
  readonly behaviour: 'shooter';
  readonly speed: number;
  readonly preferredDistance: number;
  readonly distanceTolerance: number;
  readonly fireInterval: number;
  readonly windup: number;
  readonly bulletSpeed: number;
  readonly bulletDamage: number;
  readonly bulletKind: BulletKind;
  readonly range: number;
}

/** Walks slowly toward the nearest player; stops, its core glows (telegraph), fires a fan from its arm. */
export interface GolemAI {
  readonly behaviour: 'golem';
  readonly speed: number;
  /** Stops walking when this close, px. */
  readonly holdDistance: number;
  readonly fireInterval: number;
  readonly windup: number;
  readonly fanCount: number;
  readonly fanSpreadDeg: number;
  readonly bulletSpeed: number;
  readonly bulletDamage: number;
  readonly bulletKind: BulletKind;
  readonly range: number;
  /** Where the seeds leave the branch arm, relative to the body centre (x follows facing), px. */
  readonly muzzleX: number;
  readonly muzzleY: number;
}

/** Rooted: rings of orbs (with a gap) and a close-range double root slash. */
export interface TreeAI {
  readonly behaviour: 'tree';
  readonly ringInterval: number;
  readonly ringWindup: number;
  readonly ringCount: number;
  readonly ringGap: number;
  readonly bulletSpeed: number;
  readonly bulletDamage: number;
  readonly bulletKind: BulletKind;
  readonly ringRange: number;
  /** A player this close triggers the root slash, px. */
  readonly slashTrigger: number;
  /** Roots glow this long before slashing (shorter than the usual 0.5 s, by design), s. */
  readonly slashWindup: number;
  /** Slash reach from the trunk, px. */
  readonly slashRange: number;
  /** Each root slashes a cone this wide, one centred on the left and one on the right, degrees. */
  readonly slashArcDeg: number;
  readonly slashDamage: number;
  readonly slashCooldown: number;
}

/** Gravemaw (level 9) — numbers in config/boss.ts. */
export interface BossAI {
  readonly behaviour: 'boss';
}

/** Banana Ape (level 3) — numbers in config/ape.ts. */
export interface ApeAI {
  readonly behaviour: 'ape';
}

export type EnemyAIConfig = HopperAI | MineAI | ShooterAI | GolemAI | TreeAI | BossAI | ApeAI;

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
  /** Never moves (no knockback either). */
  readonly rooted?: boolean;
  /** Bosses ignore knockback and stuns. */
  readonly boss?: boolean;
  readonly drops: DropTable;
  /** Level number → spawn rule. Missing level = never spawns there. */
  readonly spawn: Readonly<Partial<Record<LevelNumber, SpawnRule>>>;
  readonly ai: EnemyAIConfig;
}

const STANDARD_DROPS: DropTable = { energyMin: 1, energyMax: 3, coinChance: 0.5, potionChance: 0.05 };

/** A normal enemy hit (contact, bullet) — the health scale is in hundreds. */
const HIT = 100;

// ---------------------------------------------------------------- Forest (levels 1–2)

export const GRASS_MOUND: EnemyConfig = {
  id: 'grass_mound',
  name: 'Grass Mound',
  hp: 600,
  radius: 7,
  contactDamage: HIT,
  flying: false,
  drops: STANDARD_DROPS,
  spawn: { 1: { weight: 1 }, 2: { weight: 1 } },
  ai: { behaviour: 'hopper', hopInterval: 1.1, hopWindup: 0.5, hopDuration: 0.35, hopSpeed: 70 },
};

export const DIRT_MOUND: EnemyConfig = {
  id: 'dirt_mound',
  name: 'Dirt Mound',
  hp: 400,
  radius: 7,
  contactDamage: HIT,
  flying: false,
  drops: STANDARD_DROPS,
  spawn: { 1: { weight: 0.6, maxPerWave: 2 }, 2: { weight: 0.8, maxPerWave: 2 } },
  ai: {
    behaviour: 'mine',
    triggerRadius: 20,
    burstDamage: 50,
    burstTime: 0.45,
    hop: { hopInterval: 1.6, hopWindup: 0.5, hopDuration: 0.45, hopSpeed: 40 },
  },
};

export const SAPLING: EnemyConfig = {
  id: 'sapling',
  name: 'Sapling',
  hp: 800,
  radius: 6,
  contactDamage: 0,
  flying: false,
  drops: STANDARD_DROPS,
  spawn: { 1: { weight: 0.7 }, 2: { weight: 1 } },
  ai: {
    behaviour: 'shooter',
    speed: 30,
    preferredDistance: 110,
    distanceTolerance: 8,
    fireInterval: 1.5,
    windup: 0.5,
    bulletSpeed: 70,
    bulletDamage: HIT,
    bulletKind: 'leaf',
    range: 200,
  },
};

export const WOOD_GOLEM: EnemyConfig = {
  id: 'wood_golem',
  name: 'Wood Golem',
  hp: 1000,
  radius: 8,
  contactDamage: HIT,
  flying: false,
  drops: { energyMin: 2, energyMax: 4, coinChance: 0.7, potionChance: 0.05 },
  spawn: { 2: { weight: 0.5, maxPerWave: 1 } },
  ai: {
    behaviour: 'golem',
    speed: 22,
    holdDistance: 70,
    fireInterval: 2,
    windup: 0.6,
    fanCount: 3,
    fanSpreadDeg: 30,
    bulletSpeed: 65,
    bulletDamage: HIT,
    bulletKind: 'seed',
    range: 200,
    muzzleX: 10,
    muzzleY: -8,
  },
};

export const ANCIENT_TREE: EnemyConfig = {
  id: 'ancient_tree',
  name: 'Ancient Tree',
  hp: 1800,
  radius: 10,
  contactDamage: HIT,
  flying: false,
  rooted: true,
  drops: { energyMin: 2, energyMax: 5, coinChance: 0.8, potionChance: 0.1 },
  spawn: { 2: { weight: 0.35, maxPerWave: 1 } },
  ai: {
    behaviour: 'tree',
    ringInterval: 3,
    ringWindup: 0.8,
    ringCount: 12,
    ringGap: 2,
    bulletSpeed: 50,
    bulletDamage: HIT,
    bulletKind: 'orb',
    ringRange: 240,
    slashTrigger: 40,
    slashWindup: 0.4,
    slashRange: 44,
    slashArcDeg: 120,
    slashDamage: 150,
    slashCooldown: 1.5,
  },
};

export const ENEMIES: Readonly<Record<string, EnemyConfig>> = {
  [GRASS_MOUND.id]: GRASS_MOUND,
  [DIRT_MOUND.id]: DIRT_MOUND,
  [SAPLING.id]: SAPLING,
  [WOOD_GOLEM.id]: WOOD_GOLEM,
  [ANCIENT_TREE.id]: ANCIENT_TREE,
  [BANANA_APE.id]: BANANA_APE,
  [GRAVEMAW.id]: GRAVEMAW,
};

/** Wave enemies (the wave picker and the debug spawner use these). */
export const ENEMY_ROSTER: readonly string[] = [GRASS_MOUND.id, DIRT_MOUND.id, SAPLING.id, WOOD_GOLEM.id, ANCIENT_TREE.id];

/** Elite variant: stronger and richer. The chance per level is `eliteChance` in config/levels.ts. */
export const ELITE = {
  hpMultiplier: 2,
  dropMultiplier: 2,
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
