/**
 * Hero skills, data-driven. A skill's `kind` picks the logic in SkillSystem; everything
 * tunable lives here. New heroes add a new entry (and, if needed, a new kind).
 */

/** Dash in a direction, invulnerable, then chain lightning from the landing point. */
export interface DashChainSkill {
  readonly kind: 'dashChain';
  readonly id: string;
  readonly name: string;
  /** Seconds between uses (counted from activation). */
  readonly cooldown: number;
  readonly energyCost: number;
  readonly dashDistance: number;
  readonly dashDuration: number;
  readonly invulnerableDuringDash: boolean;
  /** Max enemies hit by the chain. */
  readonly chainTargets: number;
  /** Max length of each jump (Alaa → first enemy, enemy → next enemy), px. */
  readonly chainRadius: number;
  readonly chainDamage: number;
  /** Seconds the hit enemies are stunned. */
  readonly stunDuration: number;
}

export type SkillConfig = DashChainSkill;
export type SkillKind = SkillConfig['kind'];

/** Alaa's "Golden Surge" — numbers from docs/GAME_DESIGN.md. */
export const GOLDEN_SURGE: DashChainSkill = {
  kind: 'dashChain',
  id: 'golden_surge',
  name: 'Golden Surge',
  cooldown: 8,
  energyCost: 0,
  dashDistance: 64,
  dashDuration: 0.15,
  invulnerableDuringDash: true,
  chainTargets: 4,
  chainRadius: 96,
  chainDamage: 400,
  stunDuration: 0.5,
};

export const SKILLS: Readonly<Record<string, SkillConfig>> = {
  [GOLDEN_SURGE.id]: GOLDEN_SURGE,
};

export function getSkill(id: string | undefined): SkillConfig | undefined {
  return id === undefined ? undefined : SKILLS[id];
}

/** Golden Surge palette (gold/amber only — never blue/cyan). Used by the renderer. */
export const GOLDEN_SURGE_COLORS = {
  core: 0xffd54a,
  glow: 0xff9f1c,
  spark: 0xffffff,
} as const;
