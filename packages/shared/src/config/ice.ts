import type { EnemyConfig, SpawnRule } from './enemies';

/**
 * The seven Ice monsters (levels 4–5) and the three guardians of the level 6 arena, from our artist's
 * sketches (art-source/sketches/ice/). Numbers on the ×100 health scale; every attack is telegraphed.
 */
const DROPS = { energyMin: 1, energyMax: 3, coinChance: 0.5, potionChance: 0.05 } as const;
const STRONG_DROPS = { energyMin: 2, energyMax: 4, coinChance: 0.7, potionChance: 0.08 } as const;
const HIT = 100;

/** Level 4 = all seven mixed; level 5 = harder, the strong ones more often. */
const L4L5 = (l4: number, l5: number, max?: number): Partial<Record<4 | 5, SpawnRule>> => ({
  4: { weight: l4, ...(max ? { maxPerWave: max } : {}) },
  5: { weight: l5, ...(max ? { maxPerWave: max + 1 } : {}) },
});

export const ICE_PEBBLE: EnemyConfig = {
  id: 'ice_pebble',
  name: 'Ice Pebble',
  hp: 400,
  radius: 5,
  contactDamage: HIT,
  flying: false,
  drops: DROPS,
  spawn: L4L5(1, 0.8),
  ai: { behaviour: 'roller', speed: 75 },
};

export const SNOW_PUFF: EnemyConfig = {
  id: 'snow_puff',
  name: 'Snow Puff',
  hp: 700,
  radius: 8,
  contactDamage: HIT,
  flying: true,
  drops: DROPS,
  spawn: L4L5(0.8, 0.9, 2),
  ai: { behaviour: 'puff', speed: 20, auraRadius: 40, slow: 0.4 },
};

export const ICE_CRYSTAL: EnemyConfig = {
  id: 'ice_crystal',
  name: 'Ice Crystal',
  hp: 800,
  radius: 7,
  contactDamage: HIT,
  flying: true,
  drops: DROPS,
  spawn: L4L5(0.9, 1),
  ai: {
    behaviour: 'dasher',
    speed: 30,
    preferredDistance: 100,
    interval: 2.4,
    windup: 0.6,
    dashSpeed: 210,
    dashTime: 0.55,
    shards: 3,
    shardSpreadDeg: 50,
    shardSpeed: 75,
    shardDamage: HIT,
    range: 170,
  },
};

export const ICE_CUBE: EnemyConfig = {
  id: 'ice_cube',
  name: 'Ice Cube',
  hp: 1200,
  radius: 9,
  contactDamage: HIT,
  flying: false,
  drops: STRONG_DROPS,
  spawn: L4L5(0.6, 1, 2),
  ai: { behaviour: 'charger', speed: 18, interval: 2.6, windup: 0.6, chargeSpeed: 190, chargeTime: 1.2, chargeDamage: 150, wallStun: 1, range: 160 },
};

export const ROLLING_SNOWBALL: EnemyConfig = {
  id: 'rolling_snowball',
  name: 'Rolling Snowball',
  hp: 600,
  radius: 7,
  contactDamage: HIT,
  flying: false,
  drops: DROPS,
  spawn: L4L5(0.8, 0.8),
  ai: { behaviour: 'bouncer', speed: 70 },
};

export const FROST_EYE: EnemyConfig = {
  id: 'frost_eye',
  name: 'Frost Eye',
  hp: 1400,
  radius: 10,
  contactDamage: HIT,
  flying: false,
  rooted: true,
  drops: STRONG_DROPS,
  spawn: L4L5(0.5, 0.9, 1),
  ai: { behaviour: 'turret', interval: 2.6, windup: 0.5, count: 6, spreadDeg: 60, bulletSpeed: 70, bulletDamage: HIT, bulletKind: 'frostLeaf', range: 230 },
};

export const SNOWMAN: EnemyConfig = {
  id: 'snowman',
  name: 'Snowman',
  hp: 1100,
  radius: 8,
  contactDamage: HIT,
  flying: false,
  drops: STRONG_DROPS,
  // ONLY levels 4 and 5
  spawn: L4L5(0.6, 1, 1),
  ai: {
    behaviour: 'lobber',
    speed: 26,
    preferredDistance: 120,
    interval: 2.4,
    windup: 0.4,
    flightTime: 0.7,
    maxRange: 180,
    splashRadius: 20,
    splashDamage: 120,
  },
};

/** Level 6 arena guardians: ×2 HP and their own look (they protect the Frost Acolyte). */
function guardian(base: EnemyConfig, name: string): EnemyConfig {
  return { ...base, id: `${base.id}_guardian`, name, hp: base.hp * 2, spawn: {}, drops: STRONG_DROPS };
}

export const FROST_EYE_GUARDIAN = guardian(FROST_EYE, 'Guardian Eye');
export const ICE_CRYSTAL_GUARDIAN = guardian(ICE_CRYSTAL, 'Guardian Crystal');
export const ICE_CUBE_GUARDIAN = guardian(ICE_CUBE, 'Guardian Cube');

export const ICE_ENEMIES: readonly EnemyConfig[] = [
  ICE_PEBBLE,
  SNOW_PUFF,
  ICE_CRYSTAL,
  ICE_CUBE,
  ROLLING_SNOWBALL,
  FROST_EYE,
  SNOWMAN,
  FROST_EYE_GUARDIAN,
  ICE_CRYSTAL_GUARDIAN,
  ICE_CUBE_GUARDIAN,
];
