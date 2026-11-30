/** Hero stats — values from docs/GAME_DESIGN.md. */

export interface HeroConfig {
  readonly id: string;
  readonly name: string;
  readonly maxHealth: number;
  readonly maxShield: number;
  readonly maxEnergy: number;
  /** Movement speed in px/s. */
  readonly speed: number;
  /** Shield regenerates after this many seconds without damage. */
  readonly shieldRegenDelay: number;
  /** Shield points regenerated per second. */
  readonly shieldRegenPerSecond: number;
  /** Invulnerability after taking a hit, in seconds. */
  readonly hitInvulnerability: number;
  /** Collision box around the feet (px). The entity position is the centre of this box. */
  readonly hitboxWidth: number;
  readonly hitboxHeight: number;
  /** Active skill (see config/skills.ts). */
  readonly skillId: string;
}

export const HERO_ALAA: HeroConfig = {
  id: 'alaa',
  name: 'Alaa',
  maxHealth: 700,
  maxShield: 400,
  maxEnergy: 200,
  speed: 90,
  shieldRegenDelay: 3,
  shieldRegenPerSecond: 100,
  hitInvulnerability: 0.6,
  hitboxWidth: 10,
  hitboxHeight: 8,
  skillId: 'golden_surge',
};

export const HEROES: Readonly<Record<string, HeroConfig>> = {
  [HERO_ALAA.id]: HERO_ALAA,
};
