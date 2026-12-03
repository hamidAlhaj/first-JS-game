/**
 * Data-driven weapons (docs/GAME_DESIGN.md). Add new weapons here only —
 * Guns spend `ammoCost` ammo per attack, the sword none. The weapon `id` doubles as its texture key.
 */

interface WeaponBase {
  readonly id: string;
  readonly name: string;
  readonly damage: number;
  /** Attacks per second. */
  readonly fireRate: number;
  /** Ammo spent per attack (0 = free, e.g. the sword). */
  readonly ammoCost: number;
}

export interface RangedWeaponConfig extends WeaponBase {
  readonly kind: 'ranged';
  /** px/s */
  readonly bulletSpeed: number;
  /** Total spread cone in degrees (each shot deviates up to half of this). */
  readonly spreadDeg: number;
  /** Bullet lifetime in seconds (range = speed × lifetime). */
  readonly bulletLifetime: number;
  /** Collision radius of the bullet in px. */
  readonly bulletRadius: number;
  /** Bullets per shot (shotguns later). */
  readonly pellets: number;
  /** Distance from the player centre where bullets appear. */
  readonly muzzleOffset: number;
}

export interface MeleeWeaponConfig extends WeaponBase {
  readonly kind: 'melee';
  /** Width of the slash in degrees, centred on the aim direction. */
  readonly arcDeg: number;
  /** Reach from the player centre in px. */
  readonly range: number;
  /** Push distance applied to hit enemies, in px. */
  readonly knockback: number;
  /** The slash deletes enemy bullets it touches. */
  readonly destroysBullets: boolean;
  /** How long the slash stays active (cutting bullets), in seconds. */
  readonly activeTime: number;
}

export type WeaponConfig = RangedWeaponConfig | MeleeWeaponConfig;

export const OLD_PISTOL: RangedWeaponConfig = {
  id: 'old_pistol',
  name: 'Old Pistol',
  kind: 'ranged',
  damage: 300,
  fireRate: 4,
  ammoCost: 1,
  bulletSpeed: 260,
  spreadDeg: 3,
  bulletLifetime: 1.2,
  bulletRadius: 3,
  pellets: 1,
  muzzleOffset: 10,
};

export const IRON_SWORD: MeleeWeaponConfig = {
  id: 'iron_sword',
  name: 'Iron Sword',
  kind: 'melee',
  damage: 500,
  fireRate: 2.5,
  ammoCost: 0,
  arcDeg: 100,
  range: 28,
  knockback: 8,
  destroysBullets: true,
  activeTime: 0.12,
};


/** Weapon slots every hero starts with (slot 0 is active). */
/** Bought in the shop: a short-range spread of pellets, 2 ammo per shot. */
export const SCATTER_GUN: RangedWeaponConfig = {
  id: 'scatter_gun',
  name: 'Scatter Gun',
  kind: 'ranged',
  damage: 160,
  fireRate: 2,
  ammoCost: 2,
  bulletSpeed: 240,
  spreadDeg: 26,
  bulletLifetime: 0.45,
  bulletRadius: 2.5,
  pellets: 5,
  muzzleOffset: 11,
};

export const WEAPONS: Readonly<Record<string, WeaponConfig>> = {
  [OLD_PISTOL.id]: OLD_PISTOL,
  [IRON_SWORD.id]: IRON_SWORD,
  [SCATTER_GUN.id]: SCATTER_GUN,
};

export const STARTING_LOADOUT: readonly string[] = [OLD_PISTOL.id, IRON_SWORD.id];

export const WEAPON_SLOTS = 3;

export function getWeapon(id: string | undefined): WeaponConfig | undefined {
  return id === undefined ? undefined : WEAPONS[id];
}
