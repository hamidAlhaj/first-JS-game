import { IRON_SWORD, OLD_PISTOL, TRAINING_DUMMY } from '@alaa/shared';
import { TextureKeys } from './manifest';
import type { TextureKey } from './manifest';

/** Gameplay ids (shared) → texture keys (client). Unknown ids fall back to something visible. */
const WEAPON_TEXTURES: Readonly<Record<string, TextureKey>> = {
  [OLD_PISTOL.id]: TextureKeys.OldPistol,
  [IRON_SWORD.id]: TextureKeys.IronSword,
};

const ENEMY_TEXTURES: Readonly<Record<string, TextureKey>> = {
  [TRAINING_DUMMY.id]: TextureKeys.TrainingDummy,
};

export function weaponTexture(weaponId: string | undefined): TextureKey {
  return (weaponId && WEAPON_TEXTURES[weaponId]) || TextureKeys.OldPistol;
}

export function enemyTexture(typeId: string): TextureKey {
  return ENEMY_TEXTURES[typeId] ?? TextureKeys.MossSlime;
}
