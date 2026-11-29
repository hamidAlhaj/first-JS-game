import type { LevelNumber } from '@alaa/shared';
import { TextureKeys } from '../assets/manifest';
import type { TextureKey } from '../assets/manifest';

/** Tileset per level (palettes per GAME_DESIGN; refined in step 7). */
export const LEVEL_TILESETS: Readonly<Record<LevelNumber, TextureKey>> = {
  1: TextureKeys.TilesLevel1,
  2: TextureKeys.TilesLevel2,
  3: TextureKeys.TilesLevel3,
};

/** Camera background (outside the walls) per level. */
export const LEVEL_BACKGROUNDS: Readonly<Record<LevelNumber, string>> = {
  1: '#101411',
  2: '#0c1620',
  3: '#160808',
};
