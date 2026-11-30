import type { EnemyConfig } from './enemies';

/**
 * Banana Ape, King of the Canopy — level 3 boss (docs/GAME_DESIGN.md). Fights alone (no summons).
 * Phase 1 (fists): Punch Combo, Ground Pound.
 * Phase 2 (< 50% HP): draws the giant banana from his back → Banana Swing, faster Ground Pound.
 * Every attack is telegraphed; numbers are on the ×100 health scale.
 */
export const APE = {
  id: 'banana_ape',
  hp: 18000,
  radius: 14,
  speed: 30,
  phase2At: 0.5,
  phase2SpeedMultiplier: 1.15,
  /** Rest between attacks, s (phase 1 / phase 2). */
  pause: [1.0, 0.8] as const,
  introTime: 2.2,
  contactDamage: 100,

  punch: {
    /** Fist raised, impact circle shown, before each punch, s. */
    telegraph: 0.5,
    hits: 2,
    damage: 150,
    /** Impact circle: this far in front of the ape, this big, px. */
    reach: 22,
    radius: 18,
    /** Small lunge with each punch. */
    lungeSpeed: 110,
    lungeTime: 0.12,
    recover: 0.5,
    /** Prefers punching when the player is closer than this, px. */
    useWithin: 70,
  },
  pound: {
    /** Shadow on the landing spot before he lands, s (phase 1 / phase 2). */
    telegraph: [0.7, 0.6] as const,
    /** Landing spot = the player, at most this far from the ape, px. */
    reach: 110,
    radius: 26,
    damage: 100,
    ringBullets: 16,
    ringGap: 3,
    ringSpeed: 70,
    ringDamage: 100,
    recover: 0.6,
  },
  draw: {
    /** Pulls the banana from his back (phase-2 transition), s. */
    duration: 1.2,
  },
  swing: {
    telegraph: 0.6,
    coneDeg: 140,
    range: 64,
    damage: 100,
    /** Knock-back slide toward the arena edge (stops at walls), px/s and max distance, px. */
    pushSpeed: 320,
    pushMax: 220,
    recover: 0.6,
    useWithin: 80,
  },
  bulletRadius: 4,
  coinRain: { coins: 30, energy: 10, scatterMultiplier: 2.2 },
} as const;

export const BANANA_APE: EnemyConfig = {
  id: APE.id,
  name: 'Banana Ape, King of the Canopy',
  hp: APE.hp,
  radius: APE.radius,
  contactDamage: APE.contactDamage,
  flying: false,
  boss: true,
  drops: { energyMin: 8, energyMax: 12, coinChance: 0, potionChance: 1 },
  spawn: {},
  ai: { behaviour: 'ape' },
};
