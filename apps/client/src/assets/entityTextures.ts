import {
  BANANA_APE,
  DIRT_MOUND,
  ELDER_TREE,
  FROST_GRAVEMAW,
  GRASS_MOUND,
  SAPLING,
  WOOD_GOLEM,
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
  /** Color tint (Frost Gravemaw reuses Gravemaw's art in ice colors). */
  tint?: number;
  /** Bosses: texture shown in phase 2 (Banana Ape's big banana). */
  phase2Key?: TextureKey;
}

const ENEMY_VISUALS: Readonly<Record<string, EnemyVisual>> = {
  [GRASS_MOUND.id]: { key: TextureKeys.GrassMound, scale: 1 },
  [DIRT_MOUND.id]: { key: TextureKeys.DirtMound, scale: 1 },
  [SAPLING.id]: { key: TextureKeys.Sapling, scale: 1 },
  [WOOD_GOLEM.id]: { key: TextureKeys.WoodGolem, scale: 1 },
  [ELDER_TREE.id]: { key: TextureKeys.ElderTree, scale: 1 },
  [MOSS_SLIME.id]: { key: TextureKeys.MossSlime, scale: 1 },
  [MINI_SLIME.id]: { key: TextureKeys.MossSlime, scale: 0.6 },
  [CAVE_BAT.id]: { key: TextureKeys.CaveBat, scale: 1 },
  [BONE_ARCHER.id]: { key: TextureKeys.BoneArcher, scale: 1 },
  [SHIELD_BEETLE.id]: { key: TextureKeys.ShieldBeetle, scale: 1 },
  [EMBER_WISP.id]: { key: TextureKeys.EmberWisp, scale: 1 },
  [RUST_DRONE.id]: { key: TextureKeys.RustDrone, scale: 1 },
  [PYRE_FIEND.id]: { key: TextureKeys.PyreFiend, scale: 1 },
  [GRAVEMAW.id]: { key: TextureKeys.Gravemaw, scale: 1 },
  [FROST_GRAVEMAW.id]: { key: TextureKeys.Gravemaw, scale: 1, tint: 0x9fdcff },
  [BANANA_APE.id]: { key: TextureKeys.BananaApe, scale: 1, phase2Key: TextureKeys.BananaApePhase2 },
};

const BULLET_TEXTURES: Readonly<Record<BulletKind, TextureKey>> = {
  pistol: TextureKeys.BulletPlayer,
  enemy: TextureKeys.BulletEnemy,
  arrow: TextureKeys.BulletArrow,
  fireball: TextureKeys.BulletFireball,
  ember: TextureKeys.BulletEmber,
  boss: TextureKeys.BulletBoss,
  leaf: TextureKeys.BulletLeaf,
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
export function enemyVisual(typeId: string): EnemyVisual {
  const v = ENEMY_VISUALS[typeId] ?? { key: TextureKeys.MossSlime, scale: 1 };
  return { ...v, scale: v.scale * textureDisplayScale(v.key) };
}

export function bulletTexture(kind: BulletKind): TextureKey {
  return BULLET_TEXTURES[kind];
}

export function pickupTexture(kind: PickupKind): TextureKey {
  return PICKUP_TEXTURES[kind];
}
