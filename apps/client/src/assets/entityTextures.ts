import {
  BONE_ARCHER,
  CAVE_BAT,
  EMBER_WISP,
  GRAVEMAW,
  IRON_SWORD,
  MINI_SLIME,
  MOSS_SLIME,
  OLD_PISTOL,
  PYRE_FIEND,
  RUST_DRONE,
  SHIELD_BEETLE,
} from '@alaa/shared';
import type { BulletKind, PickupKind } from '@alaa/shared';
import { TextureKeys, textureDisplayScale } from './manifest';
import type { TextureKey } from './manifest';

/** Gameplay ids (shared) → texture keys (client). Unknown ids fall back to something visible. */
const WEAPON_TEXTURES: Readonly<Record<string, TextureKey>> = {
  [OLD_PISTOL.id]: TextureKeys.OldPistol,
  [IRON_SWORD.id]: TextureKeys.IronSword,
};

interface EnemyVisual {
  key: TextureKey;
  /** Extra scale on top of the manifest display scale (mini slime reuses the slime art). */
  scale: number;
}

const ENEMY_VISUALS: Readonly<Record<string, EnemyVisual>> = {
  [MOSS_SLIME.id]: { key: TextureKeys.MossSlime, scale: 1 },
  [MINI_SLIME.id]: { key: TextureKeys.MossSlime, scale: 0.6 },
  [CAVE_BAT.id]: { key: TextureKeys.CaveBat, scale: 1 },
  [BONE_ARCHER.id]: { key: TextureKeys.BoneArcher, scale: 1 },
  [SHIELD_BEETLE.id]: { key: TextureKeys.ShieldBeetle, scale: 1 },
  [EMBER_WISP.id]: { key: TextureKeys.EmberWisp, scale: 1 },
  [RUST_DRONE.id]: { key: TextureKeys.RustDrone, scale: 1 },
  [PYRE_FIEND.id]: { key: TextureKeys.PyreFiend, scale: 1 },
  [GRAVEMAW.id]: { key: TextureKeys.Gravemaw, scale: 1 },
};

const BULLET_TEXTURES: Readonly<Record<BulletKind, TextureKey>> = {
  pistol: TextureKeys.BulletPlayer,
  enemy: TextureKeys.BulletEnemy,
  arrow: TextureKeys.BulletArrow,
  fireball: TextureKeys.BulletFireball,
  ember: TextureKeys.BulletEmber,
  boss: TextureKeys.BulletBoss,
};

const PICKUP_TEXTURES: Readonly<Record<PickupKind, TextureKey>> = {
  energy: TextureKeys.EnergyOrb,
  coin: TextureKeys.Coin,
  potion: TextureKeys.Potion,
};

export function weaponTexture(weaponId: string | undefined): TextureKey {
  return (weaponId && WEAPON_TEXTURES[weaponId]) || TextureKeys.OldPistol;
}

/** Texture and final draw scale for an enemy type. */
export function enemyVisual(typeId: string): { key: TextureKey; scale: number } {
  const v = ENEMY_VISUALS[typeId] ?? { key: TextureKeys.MossSlime, scale: 1 };
  return { key: v.key, scale: v.scale * textureDisplayScale(v.key) };
}

export function bulletTexture(kind: BulletKind): TextureKey {
  return BULLET_TEXTURES[kind];
}

export function pickupTexture(kind: PickupKind): TextureKey {
  return PICKUP_TEXTURES[kind];
}
