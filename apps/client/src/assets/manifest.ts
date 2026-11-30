/**
 * THE single list of game textures.
 *
 * To swap in real art for an entry:
 *   1. drop the file(s) into apps/client/public/assets/<file>
 *   2. set `useFile: true` on that entry (and adjust frame sizes if needed)
 * Nothing else in the game needs to change — every sprite refers to `TextureKeys`.
 *
 * Until then a placeholder with the same key and size is generated at runtime
 * (see PlaceholderFactory.ts).
 */

export const TextureKeys = {
  // characters
  Alaa: 'alaa',
  // enemies — forest (real art)
  GrassMound: 'grass_mound',
  DirtMound: 'dirt_mound',
  Sapling: 'sapling',
  WoodGolem: 'wood_golem',
  ElderTree: 'elder_tree',
  // enemies — ice / lava
  MossSlime: 'moss_slime',
  CaveBat: 'cave_bat',
  BoneArcher: 'bone_archer',
  ShieldBeetle: 'shield_beetle',
  EmberWisp: 'ember_wisp',
  RustDrone: 'rust_drone',
  PyreFiend: 'pyre_fiend',
  // bosses
  Gravemaw: 'gravemaw',
  BananaApe: 'banana_ape',
  BananaApePhase2: 'banana_ape_phase2',
  // weapons
  OldPistol: 'old_pistol',
  IronSword: 'iron_sword',
  // projectiles
  BulletPlayer: 'bullet_player',
  BulletEnemy: 'bullet_enemy',
  BulletArrow: 'bullet_arrow',
  BulletFireball: 'bullet_fireball',
  BulletEmber: 'bullet_ember',
  BulletBoss: 'bullet_boss',
  BulletLeaf: 'bullet_leaf',
  // pickups & props
  Coin: 'pickup_coin',
  EnergyOrb: 'pickup_energy',
  Potion: 'pickup_potion',
  Chest: 'chest',
  // fx
  GoldenSurge: 'golden_surge',
  Portal: 'portal',
  // tiles
  TilesForest: 'tiles_forest',
  TilesCrypt: 'level1_crypt',
  TilesIce: 'tiles_ice',
  TilesLava: 'tiles_lava',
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
  | 'spritesheet'
  /** PNG + Aseprite JSON export (array, by rows, tags = animation names) */
  | 'aseprite';

/** Which placeholder drawing to use while there is no real art. */
export type PlaceholderKind =
  | 'hero'
  | 'slime'
  | 'bat'
  | 'archer'
  | 'beetle'
  | 'wisp'
  | 'drone'
  | 'boss'
  | 'pistol'
  | 'sword'
  | 'bullet'
  | 'coin'
  | 'energyOrb'
  | 'potion'
  | 'chest'
  | 'lightning'
  | 'tilesetCrypt'
  | 'tilesetIce'
  | 'tilesetForge'
  | 'iconSkill'
  | 'iconSwap'
  | 'joystickBase'
  | 'joystickThumb'
  | 'pyreFiend'
  | 'arrow'
  | 'portal';

export interface TextureEntry {
  readonly key: TextureKey;
  /** Path relative to public/assets/ (PNG). The Aseprite JSON uses the same name with .json. */
  readonly file: string;
  readonly format: AssetFormat;
  readonly frameWidth: number;
  readonly frameHeight: number;
  /** Placeholder frame count (laid out left → right). */
  readonly frames: number;
  /** false = generate a placeholder; true = load `file` from public/assets. */
  readonly useFile: boolean;
  /**
   * Drawn at this scale (default 1). Lets art be authored at 2× and shown at game size
   * with nearest-neighbor filtering, e.g. a 48×48 file shown as a 24×24 enemy.
   */
  readonly displayScale?: number;
  readonly placeholder: {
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
} as const;

const TILESET_FRAMES = 6;

function entry(
  key: TextureKey,
  file: string,
  format: AssetFormat,
  size: readonly [number, number],
  kind: PlaceholderKind,
  palette: readonly string[],
  frames = 1,
): TextureEntry {
  return {
    key,
    file,
    format,
    frameWidth: size[0],
    frameHeight: size[1],
    frames,
    useFile: false,
    placeholder: { kind, palette },
  };
}

const OUTLINE = '#14121c';

/** Real art authored at 2× (48×48 / 64×64 / 96×96 files) shown at game size with nearest-neighbor. */
function realArt(e: TextureEntry): TextureEntry {
  return { ...e, useFile: true, displayScale: 0.5 };
}

export const TEXTURE_MANIFEST: readonly TextureEntry[] = [
  // hooded wanderer: cloak, hood, skin, goggles, scarf, legs
  entry(TextureKeys.Alaa, 'characters/alaa.png', 'aseprite', [16, 24], 'hero', [
    OUTLINE, '#2a9d8f', '#1f776d', '#e9c49a', '#c08a3e', '#ffb703', '#3d2c2e',
  ]),

  // REAL ART: forest enemies by our artist (placeholder only used if a file fails to load)
  realArt(entry(TextureKeys.GrassMound, 'enemies/forest/e1_grass_mound.png', 'image', [48, 48], 'slime', [OUTLINE, '#3f9b3a', '#8fd16a'])),
  realArt(entry(TextureKeys.DirtMound, 'enemies/forest/e1_dirt_mound.png', 'image', [48, 48], 'slime', [OUTLINE, '#8a5a32', '#b07a4a'])),
  realArt(entry(TextureKeys.Sapling, 'enemies/forest/e2_sapling.png', 'image', [48, 48], 'archer', [OUTLINE, '#7a4b2a', '#5fbf3a'])),
  realArt(entry(TextureKeys.WoodGolem, 'enemies/forest/e3_wood_golem.png', 'image', [48, 48], 'pyreFiend', [
    OUTLINE, '#8a5a32', '#6b3f20', '#4a2a14', '#7cff5a', '#a8774a',
  ])),
  realArt(entry(TextureKeys.ElderTree, 'enemies/forest/e4_tree.png', 'image', [64, 64], 'wisp', [OUTLINE, '#2f7d32', '#7a4b2a'])),

  entry(TextureKeys.MossSlime, 'enemies/moss_slime.png', 'aseprite', [16, 16], 'slime', [OUTLINE, '#6bbf3b', '#a6e36b']),
  entry(TextureKeys.CaveBat, 'enemies/cave_bat.png', 'aseprite', [16, 16], 'bat', [OUTLINE, '#6c4f8f', '#ff4d6d']),
  entry(TextureKeys.BoneArcher, 'enemies/bone_archer.png', 'aseprite', [24, 24], 'archer', [OUTLINE, '#e8e2cf', '#8a6a43']),
  entry(TextureKeys.ShieldBeetle, 'enemies/shield_beetle.png', 'aseprite', [24, 24], 'beetle', [OUTLINE, '#7a4b2a', '#9fa7b0']),
  entry(TextureKeys.EmberWisp, 'enemies/ember_wisp.png', 'aseprite', [24, 24], 'wisp', [OUTLINE, '#ff7b25', '#ffe08a']),
  entry(TextureKeys.RustDrone, 'enemies/rust_drone.png', 'aseprite', [24, 24], 'drone', [OUTLINE, '#8d6e63', '#ff2e2e']),
  // REAL ART: 48×48 original sprite shown at 24×24 (placeholder only used if the file fails to load)
  {
    ...entry(TextureKeys.PyreFiend, 'enemies/pyre_fiend.png', 'image', [48, 48], 'pyreFiend', [
      OUTLINE, '#ece8e1', '#c8283a', '#7a1a28', '#4fc3ff', '#b9b3ad',
    ]),
    useFile: true,
    displayScale: 0.5,
  },

  // REAL ART: Gravemaw boss — user's own design, 96×96 file drawn at 48×48 (placeholder only if the file fails to load)
  {
    ...entry(TextureKeys.Gravemaw, 'bosses/crimson_boss.png', 'image', [96, 96], 'boss', [
      OUTLINE, '#2b2a2e', '#8b1a1a', '#ff3b3b', '#f2f2f2',
    ]),
    useFile: true,
    displayScale: 0.5,
  },

  // REAL ART: Banana Ape (level 3 boss) — phase 1 and phase 2 (big banana)
  realArt(entry(TextureKeys.BananaApe, 'bosses/banana_ape_phase1.png', 'image', [96, 96], 'boss', [OUTLINE, '#5a3a22', '#c79a6a', '#ffd23f', '#f2f2f2'])),
  realArt(entry(TextureKeys.BananaApePhase2, 'bosses/banana_ape_phase2.png', 'image', [96, 96], 'boss', [OUTLINE, '#5a3a22', '#c79a6a', '#ffd23f', '#f2f2f2'])),

  entry(TextureKeys.OldPistol, 'weapons/old_pistol.png', 'image', [16, 8], 'pistol', [OUTLINE, '#7d7f86', '#6b4423']),
  entry(TextureKeys.IronSword, 'weapons/iron_sword.png', 'image', [24, 12], 'sword', [OUTLINE, '#cfd6dd', '#6b4423']),

  entry(TextureKeys.BulletPlayer, 'fx/bullet_player.png', 'image', [6, 6], 'bullet', [OUTLINE, '#fff6a8', '#ffffff']),
  entry(TextureKeys.BulletEnemy, 'fx/bullet_enemy.png', 'image', [8, 8], 'bullet', [OUTLINE, '#ff3df2', '#ffffff']),
  entry(TextureKeys.BulletArrow, 'fx/bullet_arrow.png', 'image', [10, 4], 'arrow', [OUTLINE, '#f4f1e6', '#ff5ad1']),
  entry(TextureKeys.BulletFireball, 'fx/bullet_fireball.png', 'image', [8, 8], 'bullet', [OUTLINE, '#ff4a1c', '#ffd27a']),
  entry(TextureKeys.BulletBoss, 'fx/bullet_boss.png', 'image', [8, 8], 'bullet', [OUTLINE, '#ff2a4a', '#ffffff']),
  entry(TextureKeys.BulletLeaf, 'fx/bullet_leaf.png', 'image', [8, 8], 'bullet', [OUTLINE, '#4fbf3a', '#d6ff9a']),
  entry(TextureKeys.BulletEmber, 'fx/bullet_ember.png', 'image', [8, 8], 'bullet', [OUTLINE, '#ffb21c', '#fff6c2']),

  entry(TextureKeys.Coin, 'pickups/coin.png', 'image', [8, 8], 'coin', [OUTLINE, '#ffcc33', '#fff2a8']),
  entry(TextureKeys.EnergyOrb, 'pickups/energy_orb.png', 'image', [8, 8], 'energyOrb', [OUTLINE, '#3d8bff', '#bfe0ff']),
  entry(TextureKeys.Potion, 'pickups/potion.png', 'image', [8, 8], 'potion', [OUTLINE, '#e63946', '#d9d9d9']),
  entry(TextureKeys.Chest, 'props/chest.png', 'spritesheet', [16, 16], 'chest', [OUTLINE, '#8b5a2b', '#ffcc33'], 2),

  // exit portal: swirl (the game rotates and pulses it)
  entry(TextureKeys.Portal, 'fx/portal.png', 'image', [24, 24], 'portal', ['#3b1f6e', '#8a5cff', '#d9c7ff', '#ffffff']),
  entry(TextureKeys.GoldenSurge, 'fx/golden_surge.png', 'spritesheet', [32, 16], 'lightning', ['#ff9f1c', '#ffd54a', '#ffffff'], 4),

  // floor, floorAlt, wall, wallTop, hazard, barrier
  // [floor, floorAlt, wall, wallTop, hazard, barrier, accent, hazardDark]
  // Forest (levels 1–3): grass floor, dark hedge/bark walls (drawn with the crypt drawer, forest palette)
  entry(TextureKeys.TilesForest, 'tiles/tiles_forest.png', 'spritesheet', [16, 16], 'tilesetCrypt', [
    '#3f6b34', '#44733a', '#2a2418', '#3d5a2a', '#4f7d3a', '#c9a227', '#6faa48', '#24401c',
  ], TILESET_FRAMES),
  // (old Mossy Crypt tileset, kept for reuse)
  entry(TextureKeys.TilesCrypt, 'tiles/level1_crypt.png', 'spritesheet', [16, 16], 'tilesetCrypt', [
    '#4a4f4a', '#4d524b', '#2f3330', '#666b64', '#4f7d3a', '#c9a227', '#5f8f3e', '#2f4a24',
  ], TILESET_FRAMES),
  // Ice (levels 4–6) — Frozen Halls: icy blue, white
  entry(TextureKeys.TilesIce, 'tiles/level2_ice.png', 'spritesheet', [16, 16], 'tilesetIce', [
    '#7fa9c4', '#86b0ca', '#3e5c75', '#cfe3ef', '#c9ecff', '#c9a227', '#f4fbff', '#8fc3e0',
  ], TILESET_FRAMES),
  // Lava (levels 7–9) — Ember Forge: dark red, orange lava cracks
  entry(TextureKeys.TilesLava, 'tiles/level3_forge.png', 'spritesheet', [16, 16], 'tilesetForge', [
    '#3a1e1e', '#3d2020', '#1e0f0f', '#5e2a22', '#ff6a00', '#c9a227', '#ff8a2a', '#7a1f0a',
  ], TILESET_FRAMES),

  entry(TextureKeys.IconSkill, 'ui/icon_skill.png', 'image', [32, 32], 'iconSkill', [OUTLINE, '#ffd54a', '#ff9f1c']),
  entry(TextureKeys.IconSwap, 'ui/icon_swap.png', 'image', [32, 32], 'iconSwap', [OUTLINE, '#e0e0e0', '#3a3a4a']),
  entry(TextureKeys.JoystickBase, 'ui/joystick_base.png', 'image', [48, 48], 'joystickBase', ['#ffffff', '#000000']),
  entry(TextureKeys.JoystickThumb, 'ui/joystick_thumb.png', 'image', [24, 24], 'joystickThumb', ['#ffffff', '#000000']),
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
