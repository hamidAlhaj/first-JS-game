import Phaser from 'phaser';
import { HdPainter } from '../../rig/HdPainter';
import type { TextureEntry } from '../manifest';
import { textureRes } from '../manifest';
import { DRAWERS } from './drawers';
import { HD_DRAWERS } from './hdDrawers';
import { Painter } from './Painter';

/** Master-art px per logic unit (HD drawers paint in these coordinates). */
const MASTER = 8;

/**
 * Generates a runtime texture for a manifest entry, with the same key, frame size and numbered
 * frames (0..n-1) that the real file will have. HD entries are smooth vector drawings at
 * 4 px per logic unit; the remaining pixel entries are pixel drawings with nearest filtering.
 */
export function createPlaceholderTexture(textures: Phaser.Textures.TextureManager, entry: TextureEntry): void {
  if (textures.exists(entry.key)) {
    if (!entry.hd) textures.get(entry.key).setFilter(Phaser.Textures.FilterMode.NEAREST);
    return;
  }
  const res = textureRes(entry.key);
  const fw = entry.frameWidth * res;
  const fh = entry.frameHeight * res;
  const texture = textures.createCanvas(entry.key, fw * entry.frames, fh);
  if (!texture) throw new Error(`Could not create placeholder texture "${entry.key}"`);
  const ctx = texture.getContext();

  for (let i = 0; i < entry.frames; i++) {
    if (entry.hd) {
      ctx.imageSmoothingEnabled = true;
      ctx.save();
      ctx.translate(i * fw, 0);
      ctx.beginPath();
      ctx.rect(0, 0, fw, fh);
      ctx.clip();
      ctx.scale(res / MASTER, res / MASTER);
      HD_DRAWERS[entry.hd](new HdPainter(ctx), entry.frameWidth * MASTER, entry.frameHeight * MASTER, i);
      ctx.restore();
    } else if (entry.placeholder) {
      ctx.imageSmoothingEnabled = false;
      DRAWERS[entry.placeholder.kind](new Painter(ctx, i * fw, 0, fw, fh, entry.placeholder.palette), i);
    }
    texture.add(i, 0, i * fw, 0, fw, fh);
  }
  texture.refresh();
  if (!entry.hd) texture.setFilter(Phaser.Textures.FilterMode.NEAREST);
}
