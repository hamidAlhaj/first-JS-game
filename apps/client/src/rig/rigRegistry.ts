import type Phaser from 'phaser';
import { HdPainter } from './HdPainter';
import type { RigDef } from './RigBuilder';
import { RIG_UNITS_PER_LOGIC } from './SpineJson';
import { buildAlaaRig } from './rigs/alaa';
import { buildApeRig } from './rigs/ape';
import { buildAncientTreeRig, buildDirtMoundRig, buildGrassMoundRig, buildSaplingRig, buildWoodGolemRig } from './rigs/forest';
import { RENDER_SCALE } from '../config/display';
import {
  buildAcolyteRig,
  buildFrostEyeRig,
  buildGuardianCrystalRig,
  buildGuardianCubeRig,
  buildGuardianEyeRig,
  buildIceCrystalRig,
  buildIceCubeRig,
  buildIcePebbleRig,
  buildRollingSnowballRig,
  buildSnowmanRig,
  buildSnowPuffRig,
} from './rigs/ice';
import { GOD_BUILDERS, PYRAMID_HELPER_BUILDERS } from './rigs/pyramid';
import { buildAmistabArmorRig, buildAmistabHumanRig } from './rigs/amistab';
import { buildAshfangRig, buildBurningSkullRig, buildCinderDropRig, buildFurnaceBotRig, buildLavaBlobRig, buildLavaGolemRig } from './rigs/lava';

/**
 * Every puppet rig in the game. Rig name = enemy type id (or 'alaa').
 *
 * REAL ART: drop the artist's part PNGs into
 *   apps/client/src/assets/rigs/<rig>/images/<image>.png
 * (image names as in docs/ART_PIPELINE_2D.md §6, any resolution — they are scaled to the rig size).
 * Vite picks them up at build time and they replace the temporary drawn parts. No code changes.
 */
const BUILDERS: Readonly<Record<string, () => RigDef>> = {
  alaa: buildAlaaRig,
  grass_mound: buildGrassMoundRig,
  dirt_mound: buildDirtMoundRig,
  sapling: buildSaplingRig,
  wood_golem: buildWoodGolemRig,
  ancient_tree: buildAncientTreeRig,
  banana_ape: buildApeRig,
  ice_pebble: buildIcePebbleRig,
  snow_puff: buildSnowPuffRig,
  ice_crystal: () => buildIceCrystalRig(),
  ice_cube: () => buildIceCubeRig(),
  rolling_snowball: buildRollingSnowballRig,
  frost_eye: () => buildFrostEyeRig(),
  snowman: buildSnowmanRig,
  frost_eye_guardian: buildGuardianEyeRig,
  ice_crystal_guardian: buildGuardianCrystalRig,
  ice_cube_guardian: buildGuardianCubeRig,
  frost_acolyte: buildAcolyteRig,
  cinder_drop: buildCinderDropRig,
  lava_golem: buildLavaGolemRig,
  lava_blob: buildLavaBlobRig,
  furnace_bot: buildFurnaceBotRig,
  burning_skull: buildBurningSkullRig,
  ashfang: buildAshfangRig,
  ...GOD_BUILDERS,
  ...PYRAMID_HELPER_BUILDERS,
  amistab_human: buildAmistabHumanRig,
  amistab_armor: buildAmistabArmorRig,
};

const REAL_PARTS = import.meta.glob('../assets/rigs/*/images/*.png', { eager: true, query: '?url', import: 'default' }) as Record<string, string>;

const cache = new Map<string, RigDef>();

export function hasRig(name: string): boolean {
  return name in BUILDERS;
}

export function getRig(name: string): RigDef {
  let rig = cache.get(name);
  if (!rig) {
    const build = BUILDERS[name];
    if (!build) throw new Error(`Unknown rig "${name}"`);
    rig = build();
    cache.set(name, rig);
  }
  return rig;
}

export function allRigNames(): string[] {
  return Object.keys(BUILDERS);
}

export function partTextureKey(rig: string, image: string): string {
  return `rig:${rig}:${image}`;
}

function realPartUrl(rig: string, image: string): string | undefined {
  return REAL_PARTS[`../assets/rigs/${rig}/images/${image}.png`];
}

/** PreloadScene.preload: queue the artist's real part PNGs that exist. */
export function queueRealParts(load: Phaser.Loader.LoaderPlugin): number {
  let n = 0;
  for (const name of allRigNames()) {
    for (const img of getRig(name).images) {
      const url = realPartUrl(name, img.name);
      if (url) {
        load.image(partTextureKey(name, img.name), url);
        n++;
      }
    }
  }
  return n;
}

/** Texture pixels per master-art pixel, matching the screen (1080p → 0.5, 720p → 0.33). */
export function partTextureScale(): number {
  return RENDER_SCALE / RIG_UNITS_PER_LOGIC;
}

/** PreloadScene.create: draw the temporary HD part for every image that has no real PNG. */
export function generateMissingParts(textures: Phaser.Textures.TextureManager): void {
  const k = partTextureScale();
  for (const name of allRigNames()) {
    for (const img of getRig(name).images) {
      const key = partTextureKey(name, img.name);
      if (textures.exists(key)) continue;
      const w = Math.max(2, Math.ceil(img.width * k));
      const h = Math.max(2, Math.ceil(img.height * k));
      const tex = textures.createCanvas(key, w, h);
      if (!tex) continue;
      const ctx = tex.getContext();
      ctx.imageSmoothingEnabled = true;
      ctx.save();
      ctx.scale(w / img.width, h / img.height);
      img.paint(new HdPainter(ctx), img.width, img.height);
      ctx.restore();
      tex.refresh();
    }
  }
}
