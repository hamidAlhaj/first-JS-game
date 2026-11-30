import type { EnemyConfig } from './enemies';

/**
 * Gravemaw, the Rust Colossus — level 9 boss (docs/GAME_DESIGN.md). Its attack numbers are
 * shared by every boss that uses the Gravemaw moveset (Frost Gravemaw, placeholder Banana Ape).
 * HP 26000; phase 2 below 50% (30% faster). Every attack has a telegraph.
 */
export const BOSS = {
  id: 'gravemaw',
  name: 'Gravemaw',
  title: 'the Rust Colossus',
  hp: 26000,
  radius: 14,
  speed: 24,
  phase2At: 0.5,
  phase2SpeedMultiplier: 1.3,
  /** Rest between attacks, s (phase 1 / phase 2). */
  pause: [1.1, 0.8] as const,
  /** Boss stays still and harmless during the intro (name banner + camera pan), s. */
  introTime: 2.2,
  /** Contact damage. */
  contactDamage: 100,

  chainSlam: {
    telegraph: 0.7,
    /** Impact point = target position, but at most this far from Gravemaw. */
    reach: 110,
    /** Red circle radius; players inside take the hit. */
    radius: 30,
    damage: 100,
    /** Shockwave ring of bullets from the impact point. */
    ringBullets: 16,
    /** Consecutive ring bullets left out (a safe gap, at a seeded random place). */
    ringGap: 3,
    ringSpeed: 75,
    ringDamage: 100,
    recover: 0.45,
  },
  furnaceSpray: {
    telegraph: 0.6,
    bullets: 12,
    /** Total sweep width, degrees. */
    coneDeg: 90,
    /** Time between bullets while sweeping, s. */
    interval: 0.05,
    speed: 80,
    damage: 100,
    recover: 0.3,
  },
  summon: {
    telegraph: 0.8,
    count: 3,
    enemyId: 'rust_drone',
    every: 20,
    /** No new summon while this many minions are alive. */
    maxAlive: 3,
    distance: 44,
    recover: 0.3,
  },
  spiralBurst: {
    telegraph: 0.6,
    duration: 3,
    interval: 0.1,
    arms: 3,
    /** Rotation added per volley, degrees. */
    turnDeg: 14,
    speed: 70,
    damage: 100,
    /** Fires in bursts: this many volleys on, then this many off, so every arm has gaps. */
    burstOn: 3,
    burstOff: 2,
    recover: 0.4,
  },
  charge: {
    telegraph: 0.8,
    speed: 220,
    maxTime: 1.2,
    /** Hitting a wall stuns Gravemaw this long (damage window). */
    wallStun: 1.5,
    recover: 0.4,
  },
  bulletRadius: 4,
  /** Coins (and energy) raining out when Gravemaw dies. */
  coinRain: { coins: 30, energy: 10, scatterMultiplier: 2.2 },
} as const;

/** Attacks Gravemaw picks from in each phase (Summon is on its own timer, phase 1 only). */
export const BOSS_ATTACKS = {
  1: ['slam', 'spray'],
  2: ['slam', 'spray', 'spiral', 'charge'],
} as const;

/** Display name and title of each boss (banner, boss bar). */
export interface BossProfile {
  readonly name: string;
  readonly title: string;
}

export const BOSS_PROFILES: Readonly<Record<string, BossProfile>> = {
  gravemaw: { name: 'Gravemaw', title: 'the Rust Colossus' },
  frost_gravemaw: { name: 'Frost Gravemaw', title: 'the Frozen Colossus' },
  banana_ape: { name: 'Banana Ape', title: 'King of the Canopy' },
};

export function getBossProfile(typeId: string): BossProfile {
  return BOSS_PROFILES[typeId] ?? { name: BOSS.name, title: BOSS.title };
}

const BOSS_DROPS = { energyMin: 8, energyMax: 12, coinChance: 0, potionChance: 1 } as const;

/** Level 9 — the final boss. */
export const GRAVEMAW: EnemyConfig = {
  id: BOSS.id,
  name: `${BOSS.name}, ${BOSS.title}`,
  hp: BOSS.hp,
  radius: BOSS.radius,
  contactDamage: BOSS.contactDamage,
  flying: false,
  boss: true,
  drops: BOSS_DROPS,
  spawn: {},
  ai: { behaviour: 'boss', summonId: 'rust_drone' },
};

/** Level 6 — temporary ice boss: Gravemaw with an ice tint and 70% HP. */
export const FROST_GRAVEMAW: EnemyConfig = {
  ...GRAVEMAW,
  id: 'frost_gravemaw',
  name: 'Frost Gravemaw, the Frozen Colossus',
  hp: Math.round(BOSS.hp * 0.7),
  ai: { behaviour: 'boss', summonId: 'cave_bat' },
};

/** Level 3 — PLACEHOLDER: Gravemaw's moveset with the ape art until its own attacks exist (part 2). */
export const BANANA_APE: EnemyConfig = {
  ...GRAVEMAW,
  id: 'banana_ape',
  name: 'Banana Ape, King of the Canopy',
  hp: 12000,
  ai: { behaviour: 'boss', summonId: 'grass_mound' },
};
