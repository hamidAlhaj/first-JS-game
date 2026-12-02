import type { EnemyConfig } from './enemies';

/**
 * The Lava monsters (levels 7–8) from our artist's sketches (art-source/sketches/lava/).
 * Numbers on the ×100 health scale. Level 7: all four (Burning Skull rare, max 1 per wave);
 * level 8: all four, more Burning Skulls, harder waves.
 */
const STRONG = { energyMin: 2, energyMax: 5, coinChance: 0.8, potionChance: 0.1 } as const;

export const CINDER_DROP: EnemyConfig = {
  id: 'cinder_drop',
  name: 'Cinder Drop',
  hp: 300,
  radius: 5,
  contactDamage: 0, // it explodes instead
  flying: false,
  drops: { energyMin: 0, energyMax: 1, coinChance: 0.3, potionChance: 0 },
  spawn: { 7: { weight: 1 }, 8: { weight: 1 } },
  ai: { behaviour: 'bomber', speed: 85, trigger: 18, fuse: 0.4, radius: 30, damage: 200 },
};

/** Spawned by a dying Lava Golem. */
export const LAVA_BLOB: EnemyConfig = {
  id: 'lava_blob',
  name: 'Lava Blob',
  hp: 400,
  radius: 5,
  contactDamage: 100,
  flying: false,
  drops: { energyMin: 0, energyMax: 1, coinChance: 0.2, potionChance: 0 },
  spawn: {},
  ai: { behaviour: 'hopper', hopInterval: 0.9, hopWindup: 0.5, hopDuration: 0.35, hopSpeed: 75 },
};

export const LAVA_GOLEM: EnemyConfig = {
  id: 'lava_golem',
  name: 'Lava Golem',
  hp: 2500,
  radius: 10,
  contactDamage: 100,
  flying: false,
  drops: STRONG,
  splitInto: { id: LAVA_BLOB.id, count: 3 },
  spawn: { 7: { weight: 0.8, maxPerWave: 2 }, 8: { weight: 1, maxPerWave: 3 } },
  ai: { behaviour: 'slammer', speed: 20, range: 34, windup: 0.6, reach: 18, radius: 26, damage: 200, recover: 0.8 },
};

export const FURNACE_BOT: EnemyConfig = {
  id: 'furnace_bot',
  name: 'Furnace Bot',
  hp: 1600,
  radius: 8,
  contactDamage: 100,
  flying: false,
  drops: STRONG,
  spawn: { 7: { weight: 0.7, maxPerWave: 2 }, 8: { weight: 0.9, maxPerWave: 2 } },
  ai: {
    behaviour: 'lobber',
    speed: 22,
    preferredDistance: 120,
    interval: 2.6,
    // the hatch opens and glows
    windup: 0.5,
    flightTime: 0.7,
    maxRange: 190,
    splashRadius: 22,
    splashDamage: 150,
    spawnId: CINDER_DROP.id,
    spawnEvery: 8,
    spawnMaxAlive: 3,
  },
};

export const BURNING_SKULL: EnemyConfig = {
  id: 'burning_skull',
  name: 'Burning Skull',
  hp: 2200,
  radius: 9,
  contactDamage: 100,
  flying: true,
  drops: { energyMin: 3, energyMax: 6, coinChance: 1, potionChance: 0.15 },
  spawn: { 7: { weight: 0.25, maxPerWave: 1 }, 8: { weight: 0.6, maxPerWave: 2 } },
  ai: {
    behaviour: 'breather',
    speed: 16,
    preferredDistance: 90,
    interval: 3,
    windup: 0.8,
    duration: 2.2,
    /** Max sweep speed toward the player while breathing, degrees per second (slow: you can step out). */
    sweepDegPerSec: 22,
    tickInterval: 0.2,
    tickDamage: 60,
    halfWidth: 4,
    range: 400,
  },
};

export const LAVA_ENEMIES: readonly EnemyConfig[] = [CINDER_DROP, LAVA_GOLEM, LAVA_BLOB, FURNACE_BOT, BURNING_SKULL];
