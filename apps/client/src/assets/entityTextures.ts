import { GRAVEMAW, IRON_SWORD, OLD_PISTOL, SCATTER_GUN } from '@alaa/shared';
import type { BulletKind, PickupKind } from '@alaa/shared';
import { TextureKeys, textureDisplayScale } from './manifest';
import type { TextureKey } from './manifest';

/** Gameplay ids (shared) → texture keys (client). Characters are puppets (src/rig), not textures. */
const WEAPON_TEXTURES: Readonly<Record<string, TextureKey>> = {
  [OLD_PISTOL.id]: TextureKeys.OldPistol,
  [IRON_SWORD.id]: TextureKeys.IronSword,
  [SCATTER_GUN.id]: TextureKeys.ScatterGun,
};

/** Sprite-based enemies (only Gravemaw is left; everything else is a puppet). */
const SPRITE_ENEMIES: Readonly<Record<string, TextureKey>> = {
  [GRAVEMAW.id]: TextureKeys.Gravemaw,
};

const BULLET_TEXTURES: Readonly<Record<BulletKind, TextureKey>> = {
  pistol: TextureKeys.BulletPlayer,
  enemy: TextureKeys.BulletEnemy,
  boss: TextureKeys.BulletBoss,
  leaf: TextureKeys.BulletLeaf,
  seed: TextureKeys.BulletSeed,
  orb: TextureKeys.BulletOrb,
  shockwave: TextureKeys.BulletShockwave,
  shard: TextureKeys.BulletShard,
  frostLeaf: TextureKeys.BulletFrostLeaf,
  arrow: TextureKeys.BulletArrow,
  feather: TextureKeys.BulletFeather,
  magic: TextureKeys.BulletMagic,
  venom: TextureKeys.BulletVenom,
  sound: TextureKeys.BulletSound,
};

const PICKUP_TEXTURES: Readonly<Record<PickupKind, TextureKey>> = {
  ammo: TextureKeys.AmmoBox,
  coin: TextureKeys.Coin,
  potion: TextureKeys.Potion,
  armor: TextureKeys.ArmorPiece,
};

export function weaponTexture(weaponId: string | undefined): TextureKey {
  return (weaponId && WEAPON_TEXTURES[weaponId]) || TextureKeys.OldPistol;
}

/** Texture and draw scale for a sprite-based enemy (Gravemaw). */
export function enemyVisual(typeId: string): { key: TextureKey; scale: number } {
  const key = SPRITE_ENEMIES[typeId] ?? TextureKeys.Gravemaw;
  return { key, scale: textureDisplayScale(key) };
}

export function bulletTexture(kind: BulletKind): TextureKey {
  return BULLET_TEXTURES[kind];
}

/** Bullets that point along their flight (the rest are round). */
export function bulletRotates(kind: BulletKind): boolean {
  return kind === 'leaf' || kind === 'seed' || kind === 'shard' || kind === 'frostLeaf' || kind === 'arrow' || kind === 'feather';
}

export function pickupTexture(kind: PickupKind): TextureKey {
  return PICKUP_TEXTURES[kind];
}
