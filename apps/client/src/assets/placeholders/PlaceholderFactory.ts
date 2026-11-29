import type Phaser from 'phaser';
import type { TextureEntry } from '../manifest';
import { DRAWERS } from './drawers';
import { Painter } from './Painter';

/**
 * Generates a runtime texture for a manifest entry, with the same key, frame size
 * and numbered frames (0..n-1) that the real sprite sheet will have.
 */
export function createPlaceholderTexture(textures: Phaser.Textures.TextureManager, entry: TextureEntry): void {
  if (textures.exists(entry.key)) return;

  const { frameWidth: fw, frameHeight: fh, frames } = entry;
  const texture = textures.createCanvas(entry.key, fw * frames, fh);
  if (!texture) {
    throw new Error(`Could not create placeholder texture "${entry.key}"`);
  }
  const ctx = texture.getContext();
  ctx.imageSmoothingEnabled = false;
  const draw = DRAWERS[entry.placeholder.kind];

  for (let i = 0; i < frames; i++) {
    draw(new Painter(ctx, i * fw, 0, fw, fh, entry.placeholder.palette), i);
    texture.add(i, 0, i * fw, 0, fw, fh);
  }
  texture.refresh();
}
