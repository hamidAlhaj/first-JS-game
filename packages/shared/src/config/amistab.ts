import type { EnemyConfig } from './enemies';
import type { PharaohSpec } from './pyramid';

/**
 * Amistab, the Pharaoh of Africa — a sorcerer pharaoh (golden mask, khopesh, magic) who fights in
 * his human form and then in his GOLDEN ARMOR, a giant Egyptian war-mech. Original design.
 *  - Level 11 (Throne Hall, `amistab_throne`): human form down to 50% → the CHOICE → "No" → armor
 *    (immune, non-lethal) overwhelms the player for ~20 s → final slam = the scripted defeat
 *    (not a game over: Alaa falls to the bottom of the pyramid, level 12 starts there).
 *  - Level 15 (top, `amistab`): human 30000 → armor 60000 (only damaged while the ankh core is open,
 *    3 s after each slam) → the armor breaks → a short human duel (8000) → death.
 */
export const AMISTAB_FORM = {
  human: 0,
  /** Level 11: waiting for the player's answer (world.choice). */
  choice: 1,
  /** Putting the armor on (immune, still). */
  arming: 2,
  /** Level 11 armor: immune, overwhelms for `overwhelm` s, then the final slam. */
  armorScripted: 3,
  /** Level 11: the slam landed, the fight is over. */
  done: 4,
  /** Level 15 armor: damage only while the core is open. */
  armor: 5,
  /** Level 15: the armor breaks apart. */
  breaking: 6,
  /** Level 15: the last human duel. */
  duel: 7,
} as const;

export const AMISTAB = {
  radiusHuman: 7,
  radiusArmor: 24,
  humanHp: 30000,
  armorHp: 60000,
  duelHp: 8000,
  /** Level 11: the choice comes at this share of HP. */
  choiceAt: 0.5,
  armTime: 1.8,
  breakTime: 1.6,
  /** Level 11: seconds the armor overwhelms the player before the final slam. */
  overwhelm: 20,
  finalSlam: { tele: 1.2, radius: 60, damage: 0 },
  /** Level 15: the ankh core stays open this long after each slam. */
  coreOpen: 3,
  intro: 2.5,
  coinRain: { coins: 60, energy: 20, scatterMultiplier: 2.4 },

  human: {
    speed: 70, keep: 60, rest: [0.6, 1.0],
    moves: [
      { kind: 'melee', tele: 0.45, hits: 3, gap: 0.3, reach: 20, radius: 14, damage: 190, lunge: 120 },
      { kind: 'homing', tele: 0.55, count: 4, speed: 50, turn: 1.4, damage: 150, bullet: 'magic', life: 4.5 },
      { kind: 'teleport', tele: 0.6, to: 'near', thrust: { tele: 0.4, reach: 20, radius: 14, damage: 180 } },
      { kind: 'fan', tele: 0.55, count: 6, spreadDeg: 60, speed: 80, damage: 130, bullet: 'magic', volleys: 2, every: 0.4 },
    ],
  } satisfies PharaohSpec,

  /** Level 15 human: same moves, faster combos and shorter rests. */
  humanFinal: {
    speed: 80, keep: 55, rest: [0.4, 0.75],
    moves: [
      { kind: 'melee', tele: 0.4, hits: 4, gap: 0.26, reach: 20, radius: 14, damage: 190, lunge: 130 },
      { kind: 'homing', tele: 0.5, count: 5, speed: 52, turn: 1.5, damage: 150, bullet: 'magic', life: 4.5 },
      { kind: 'teleport', tele: 0.55, to: 'near', thrust: { tele: 0.38, reach: 20, radius: 14, damage: 190 } },
      { kind: 'fan', tele: 0.5, count: 7, spreadDeg: 70, speed: 82, damage: 130, bullet: 'magic', volleys: 3, every: 0.35 },
    ],
  } satisfies PharaohSpec,

  /** The golden armor (both levels). Hits ignore nothing special; its slams open the core (level 15). */
  armor: {
    speed: 45, keep: 70, rest: [0.6, 1.0],
    moves: [
      { kind: 'slam', tele: 0.8, reach: 60, radius: 36, damage: 260 },
      { kind: 'fan', tele: 0.6, count: 9, spreadDeg: 90, speed: 80, damage: 150, bullet: 'magic', volleys: 3, every: 0.4 },
      { kind: 'melee', tele: 0.55, hits: 2, gap: 0.45, reach: 40, radius: 28, damage: 230, lunge: 70 },
      { kind: 'ring', tele: 0.6, count: 28, gap: 5, speed: 60, damage: 150, bullet: 'magic', rings: 3, every: 0.6 },
      { kind: 'charge', tele: 0.8, speed: 180, time: 0.8, damage: 250 },
      // listed twice: slams come often (each one opens the core on level 15)
      { kind: 'slam', tele: 0.9, reach: 80, radius: 40, damage: 260 },
    ],
  } satisfies PharaohSpec,

  duel: {
    speed: 80, keep: 50, rest: [0.5, 0.9],
    moves: [
      { kind: 'melee', tele: 0.45, hits: 3, gap: 0.3, reach: 20, radius: 14, damage: 180, lunge: 120 },
      { kind: 'homing', tele: 0.55, count: 3, speed: 50, turn: 1.4, damage: 140, bullet: 'magic', life: 4.5 },
    ],
  } satisfies PharaohSpec,
} as const;

/** Ai block: `script` picks the level 11 throne story or the level 15 final fight. */
export interface AmistabAI {
  readonly behaviour: 'amistab';
  readonly script: 'throne' | 'final';
}

const base = {
  radius: AMISTAB.radiusHuman,
  contactDamage: 100,
  flying: false,
  boss: true,
  drops: { energyMin: 10, energyMax: 14, coinChance: 0, potionChance: 1 },
  spawn: {},
} as const;

export const AMISTAB_THRONE: EnemyConfig = { ...base, id: 'amistab_throne', name: 'Amistab, the Pharaoh of Africa', hp: AMISTAB.humanHp, ai: { behaviour: 'amistab', script: 'throne' } };
export const AMISTAB_FINAL: EnemyConfig = { ...base, id: 'amistab', name: 'Amistab, the Pharaoh of Africa', hp: AMISTAB.humanHp, ai: { behaviour: 'amistab', script: 'final' } };
