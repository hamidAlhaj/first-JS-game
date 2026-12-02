/** Hero stats — values from docs/GAME_DESIGN.md. */

export interface HeroConfig {
  readonly id: string;
  readonly name: string;
  readonly maxHealth: number;
  readonly maxShield: number;
  readonly maxAmmo: number;
  /** Movement speed in px/s. */
  readonly speed: number;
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
  maxAmmo: 200,
  speed: 90,
  hitInvulnerability: 0.6,
  hitboxWidth: 10,
  hitboxHeight: 8,
  skillId: 'golden_surge',
};

export const HEROES: Readonly<Record<string, HeroConfig>> = {
  [HERO_ALAA.id]: HERO_ALAA,
};
