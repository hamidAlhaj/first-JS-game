import { getLevel } from '@alaa/shared';
import type { Biome } from '@alaa/shared';
import { TextureKeys } from '../assets/manifest';
import type { TextureKey } from '../assets/manifest';
import type { MusicTrackId } from '../audio/music';

/** Tileset per biome (Forest 1–3, Ice 4–6, Lava 7–9). */
const BIOME_TILESETS: Readonly<Record<Biome, TextureKey>> = {
  forest: TextureKeys.TilesForest,
  ice: TextureKeys.TilesIce,
  lava: TextureKeys.TilesLava,
  pyramid: TextureKeys.TilesPyramid,
};

/** Camera background (outside the walls) per biome. */
const BIOME_BACKGROUNDS: Readonly<Record<Biome, string>> = {
  forest: '#0d150c',
  ice: '#0c1620',
  lava: '#160808',
  pyramid: '#140e06',
};

/** Accent color per biome (level select, banners). */
export const BIOME_COLORS: Readonly<Record<Biome, string>> = {
  forest: '#9be37b',
  ice: '#8fd3ff',
  lava: '#ff8a5c',
  pyramid: '#ffd36a',
};

/** Music per biome (the three level tracks from step 9). */
const BIOME_MUSIC: Readonly<Record<Biome, MusicTrackId>> = {
  forest: 'level1',
  ice: 'level2',
  lava: 'level3',
  pyramid: 'boss',
};

export function levelMusic(level: number): MusicTrackId {
  return BIOME_MUSIC[getLevel(level).biome];
}

export function levelTileset(level: number): TextureKey {
  return BIOME_TILESETS[getLevel(level).biome];
}

export function levelBackground(level: number): string {
  return BIOME_BACKGROUNDS[getLevel(level).biome];
}
