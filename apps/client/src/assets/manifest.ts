import type { HdKind } from './placeholders/hdDrawers';

/**
 * THE single list of game textures (characters are NOT here: they are puppets — see
 * src/rig/rigRegistry.ts and docs/ART_PIPELINE_2D.md).
 *
 * To swap in real art for an entry:
 *   1. drop the file(s) into apps/client/public/assets/<file>
 *   2. set `useFile: true` on that entry (and adjust frame sizes if needed)
 * Nothing else in the game needs to change — every sprite refers to `TextureKeys`.
 *
 * HD entries (`hd`) are drawn in code as smooth vector art at 4 px per logic unit and shown at
 * 1/4 scale; a real file for them must also be 4 px per logic unit (e.g. an 8×8 coin → 32×32 PNG).
 * The only PIXEL entry left is Gravemaw's sprite (nearest-neighbor filtering).
 */

export const TextureKeys = {
  // bosses (the only old art that stays: Gravemaw, level 9)
  Gravemaw: 'gravemaw',
  // weapons
  OldPistol: 'old_pistol',
  ScatterGun: 'scatter_gun',
  IronSword: 'iron_sword',
  // projectiles
  BulletPlayer: 'bullet_player',
  BulletEnemy: 'bullet_enemy',
  BulletBoss: 'bullet_boss',
  BulletLeaf: 'bullet_leaf',
  BulletSeed: 'bullet_seed',
  BulletOrb: 'bullet_orb',
  BulletShockwave: 'bullet_shockwave',
  BulletShard: 'bullet_shard',
  BulletFrostLeaf: 'bullet_frost_leaf',
  BulletArrow: 'bullet_arrow',
  BulletFeather: 'bullet_feather',
  BulletMagic: 'bullet_magic',
  BulletVenom: 'bullet_venom',
  BulletSound: 'bullet_sound',
  // pickups & props
  Coin: 'pickup_coin',
  AmmoBox: 'pickup_ammo',
  Potion: 'pickup_potion',
  ArmorPiece: 'pickup_armor',
  Chest: 'chest',
  Portal: 'portal',
  // tiles
  TilesForest: 'tiles_forest',
  TilesIce: 'tiles_ice',
  TilesLava: 'tiles_lava',
  TilesPyramid: 'tiles_pyramid',
  // ui
  IconSkill: 'icon_skill',
  IconSwap: 'icon_swap',
  JoystickBase: 'joystick_base',
  JoystickThumb: 'joystick_thumb',
} as const;

export type TextureKey = (typeof TextureKeys)[keyof typeof TextureKeys];

/** How the real file is loaded once `useFile` is true. */
export type AssetFormat =
  /** single PNG */
  | 'image'
  /** PNG grid of equal frames */
  | 'spritesheet';

/** Which PIXEL placeholder drawing to use (only for the non-HD entries). */
export type PlaceholderKind = 'boss';

export interface TextureEntry {
  readonly key: TextureKey;
  /** Path relative to public/assets/ (PNG). */
  readonly file: string;
  readonly format: AssetFormat;
  /** Frame size in LOGIC units (the texture is 4× larger for HD entries). */
  readonly frameWidth: number;
  readonly frameHeight: number;
  /** Placeholder frame count (laid out left → right). */
  readonly frames: number;
  /** false = generate a placeholder; true = load `file` from public/assets. */
  readonly useFile: boolean;
  /** Drawn at this scale (default 1); HD entries get 1/4. */
  readonly displayScale?: number;
  /** HD vector placeholder (Forest look); otherwise `placeholder` is a pixel drawing. */
  readonly hd?: HdKind;
  readonly placeholder?: {
    readonly kind: PlaceholderKind;
    /** Colors used by the placeholder drawing, in drawing-specific order. */
    readonly palette: readonly string[];
  };
}

/** Tileset frame indices (placeholder layout; real tilesets must keep this order). */
export const TileFrame = {
  Floor: 0,
  FloorAlt: 1,
  Wall: 2,
  WallTop: 3,
  Hazard: 4,
  Barrier: 5,
  /** Pyramid only: stairs between rooms, wall faces with hieroglyph paintings / a torch. */
  Stairs: 6,
  WallPainted: 7,
  WallTorch: 8,
} as const;

const TILESET_FRAMES = 9;

/** Texture pixels per logic unit for HD entries. */
const HD_RES = 4;

function hd(key: TextureKey, file: string, size: readonly [number, number], kind: HdKind, frames = 1, format: AssetFormat = 'image'): TextureEntry {
  return { key, file, format, frameWidth: size[0], frameHeight: size[1], frames, useFile: false, displayScale: 1 / HD_RES, hd: kind };
}

function pixel(
  key: TextureKey,
  file: string,
  size: readonly [number, number],
  kind: PlaceholderKind,
  palette: readonly string[],
  frames = 1,
  format: AssetFormat = 'image',
): TextureEntry {
  return { key, file, format, frameWidth: size[0], frameHeight: size[1], frames, useFile: false, placeholder: { kind, palette } };
}

const OUTLINE = '#14121c';

export const TEXTURE_MANIFEST: readonly TextureEntry[] = [
  // REAL ART: Gravemaw boss (level 9) — user's own design, 96×96 file drawn at 48×48
  {
    ...pixel(TextureKeys.Gravemaw, 'bosses/crimson_boss.png', [96, 96], 'boss', [OUTLINE, '#2b2a2e', '#8b1a1a', '#ff3b3b', '#f2f2f2']),
    useFile: true,
    displayScale: 0.5,
  },

  hd(TextureKeys.OldPistol, 'weapons/old_pistol.png', [16, 8], 'pistol'),
  hd(TextureKeys.ScatterGun, 'weapons/scatter_gun.png', [18, 8], 'scatterGun'),
  hd(TextureKeys.IronSword, 'weapons/iron_sword.png', [24, 12], 'sword'),

  hd(TextureKeys.BulletPlayer, 'fx/bullet_player.png', [6, 6], 'orbGold'),
  hd(TextureKeys.BulletEnemy, 'fx/bullet_enemy.png', [8, 8], 'orbMagenta'),
  hd(TextureKeys.BulletBoss, 'fx/bullet_boss.png', [8, 8], 'orbRed'),
  hd(TextureKeys.BulletLeaf, 'fx/bullet_leaf.png', [10, 6], 'leafShot'),
  hd(TextureKeys.BulletSeed, 'fx/bullet_seed.png', [8, 8], 'seedShot'),
  hd(TextureKeys.BulletOrb, 'fx/bullet_orb.png', [9, 9], 'orbGreen'),
  hd(TextureKeys.BulletShockwave, 'fx/bullet_shockwave.png', [9, 9], 'dustShot'),
  hd(TextureKeys.BulletShard, 'fx/bullet_shard.png', [10, 6], 'shardShot'),
  hd(TextureKeys.BulletFrostLeaf, 'fx/bullet_frost_leaf.png', [10, 7], 'frostLeafShot'),
  hd(TextureKeys.BulletArrow, 'fx/bullet_arrow.png', [12, 5], 'arrowShot'),
  hd(TextureKeys.BulletFeather, 'fx/bullet_feather.png', [11, 6], 'featherShot'),
  hd(TextureKeys.BulletMagic, 'fx/bullet_magic.png', [9, 9], 'orbViolet'),
  hd(TextureKeys.BulletVenom, 'fx/bullet_venom.png', [8, 8], 'orbVenom'),
  hd(TextureKeys.BulletSound, 'fx/bullet_sound.png', [10, 10], 'soundShot'),

  hd(TextureKeys.Coin, 'pickups/coin.png', [8, 8], 'coin'),
  hd(TextureKeys.AmmoBox, 'pickups/ammo_box.png', [8, 8], 'ammo'),
  hd(TextureKeys.Potion, 'pickups/potion.png', [8, 8], 'potion'),
  hd(TextureKeys.ArmorPiece, 'pickups/armor_piece.png', [8, 8], 'armorPiece'),
  hd(TextureKeys.Chest, 'props/chest.png', [16, 16], 'chest', 2, 'spritesheet'),
  hd(TextureKeys.Portal, 'fx/portal.png', [24, 24], 'portal'),

  // tileset frames: floor, floorAlt, wall, wallTop, hazard, barrier
  // Forest (levels 1–3): HD grass floor, log walls, hedge tops
  hd(TextureKeys.TilesForest, 'tiles/tiles_forest.png', [16, 16], 'tilesForest', TILESET_FRAMES, 'spritesheet'),
  // Ice (levels 4–6): HD snow floor, slippery ice patches, ice-block walls
  hd(TextureKeys.TilesIce, 'tiles/tiles_ice.png', [16, 16], 'tilesIce', TILESET_FRAMES, 'spritesheet'),
  // Lava (levels 7–9): HD basalt floor, glowing cracks, lava pools, obsidian walls
  hd(TextureKeys.TilesLava, 'tiles/tiles_lava.png', [16, 16], 'tilesLava', TILESET_FRAMES, 'spritesheet'),
  // Pyramid Palace (levels 10–15): sandstone floor, hieroglyph walls with gold trims, torches, stairs
  hd(TextureKeys.TilesPyramid, 'tiles/tiles_pyramid.png', [16, 16], 'tilesPyramid', TILESET_FRAMES, 'spritesheet'),

  hd(TextureKeys.IconSkill, 'ui/icon_skill.png', [32, 32], 'iconSkill'),
  hd(TextureKeys.IconSwap, 'ui/icon_swap.png', [32, 32], 'iconSwap'),
  hd(TextureKeys.JoystickBase, 'ui/joystick_base.png', [48, 48], 'joyBase'),
  hd(TextureKeys.JoystickThumb, 'ui/joystick_thumb.png', [24, 24], 'joyThumb'),
];

/** Public URL of an asset file (relative base works on web hosts and in Capacitor). */
export function assetUrl(file: string): string {
  return `assets/${file}`;
}

/** Entry lookup by key. */
export function getTextureEntry(key: string): TextureEntry | undefined {
  return TEXTURE_MANIFEST.find((e) => e.key === key);
}

/** Scale to draw a texture at so it appears at game size (see `displayScale`). */
export function textureDisplayScale(key: string): number {
  return getTextureEntry(key)?.displayScale ?? 1;
}

/** Texture pixels per logic unit of an entry's frames (HD entries: 4). */
export function textureRes(key: string): number {
  return getTextureEntry(key)?.hd ? HD_RES : 1;
}
