import type { EnemyConfig } from './enemies';

/**
 * Ashfang, Gravemaw's crazed hound — level 8 final room (docs/GAME_DESIGN.md). The hardest fight
 * so far on purpose: highest HP, hits ignore the shield, a random move every 0.8–1.6 s (never the
 * same twice), short 0.25–0.35 s telegraphs. All randomness from the world's SEEDED rng.
 */
export type AshfangMove = 'zigzag' | 'pounce' | 'circle' | 'feint' | 'bite' | 'breath' | 'howl';

export const ASHFANG = {
  id: 'ashfang',
  hp: 32000,
  radius: 12,
  speed: 55,
  introTime: 2.2,
  contactDamage: 100,
  moves: ['zigzag', 'pounce', 'circle', 'feint', 'bite', 'breath', 'howl'] as readonly AshfangMove[],
  /** Rest between moves, random in [min, max] s; berserk multiplies it. */
  pause: [0.8, 1.6] as const,
  telegraph: [0.25, 0.35] as const,
  berserkAt: 0.5,
  berserkSpeed: 1.25,
  berserkPause: 0.6,

  zigzag: { time: [0.7, 1.1] as const, speed: 200, weave: 0.8, weaveRate: [9, 15] as const, damage: 200 },
  pounce: { reach: [80, 140] as const, time: 0.45, radius: 22, damage: 220 },
  circle: { time: [0.9, 1.6] as const, radius: [50, 75] as const, speed: 150, lungeSpeed: 260, lungeTime: 0.4, damage: 200 },
  feint: { retreat: [0.35, 0.7] as const, retreatSpeed: 120, chargeSpeed: 280, chargeTime: 0.5, damage: 220 },
  bite: { hits: 3, gap: [0.22, 0.32] as const, reach: 18, radius: 16, lunge: 140, damage: 250 },
  breath: { coneDeg: [60, 85] as const, range: 80, damage: 150 },
  howl: { boost: 1.3, time: 4 },

  coinRain: { coins: 40, energy: 12, scatterMultiplier: 2.2 },
} as const;

export const ASHFANG_HOUND: EnemyConfig = {
  id: ASHFANG.id,
  name: "Ashfang, Gravemaw's Hound",
  hp: ASHFANG.hp,
  radius: ASHFANG.radius,
  contactDamage: ASHFANG.contactDamage,
  flying: false,
  boss: true,
  ignoresShield: true,
  drops: { energyMin: 10, energyMax: 14, coinChance: 0, potionChance: 1 },
  spawn: {},
  ai: { behaviour: 'ashfang' },
};
