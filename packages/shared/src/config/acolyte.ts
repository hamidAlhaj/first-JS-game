import type { EnemyConfig } from './enemies';

/**
 * Frost Acolyte — level 6 boss, a weak human mage (docs/GAME_DESIGN.md). Stages (BossRuntime.stage):
 *  0 shielded  — behind a frost shield while his 3 guardians live (cannot be hit)
 *  1 fight     — shoots an enemy Old Pistol
 *  2 flee      — at 75% HP runs through the maze to the final room
 *  3 waiting   — in the final room until a player comes in (doors lock)
 *  4 fight     — pistol again
 *  5 flee      — at 25% HP runs away inside the final room
 *  6 caught    — touched or brought to 0: stops, says his last words, dies
 */
export const ACOLYTE = {
  id: 'frost_acolyte',
  hp: 6000,
  radius: 6,
  /** Slightly slower than the player (90). */
  runSpeed: 80,
  strafeSpeed: 40,
  keepDistance: 90,
  introTime: 2.2,
  guardians: ['frost_eye_guardian', 'ice_crystal_guardian', 'ice_cube_guardian'] as const,
  /** Guardian spots around the arena centre, px. */
  guardianDistance: 48,
  fleeAt: [0.75, 0.25] as const,
  pistol: {
    /** Aim telegraph (muzzle glows) before each burst, s. */
    telegraph: 0.5,
    shots: 3,
    shotInterval: 0.18,
    /** Rest after a burst, s. */
    rest: 0.7,
    damage: 100,
    speed: 80,
    spreadDeg: 4,
    radius: 3,
  },
  /** Distance at which a player catches him while he flees in the final room, px. */
  catchDistance: 12,
  /** He stands still this long after being caught, then dies (the client shows his last words). */
  caughtTime: 0.6,
  coinRain: { coins: 30, energy: 10, scatterMultiplier: 2.2 },
} as const;

export const FROST_ACOLYTE: EnemyConfig = {
  id: ACOLYTE.id,
  name: 'Frost Acolyte',
  hp: ACOLYTE.hp,
  radius: ACOLYTE.radius,
  contactDamage: 0,
  flying: false,
  boss: true,
  surrenders: true,
  drops: { energyMin: 8, energyMax: 12, coinChance: 0, potionChance: 1 },
  spawn: {},
  ai: { behaviour: 'acolyte' },
};
