import type Phaser from 'phaser';
import { GAME_WIDTH } from '@alaa/shared';
import { SaveManager } from '../save/SaveManager';

/**
 * HD rendering (docs/ART_PIPELINE_2D.md §2 / step A1). Game logic still works in 480×270
 * logic units; only the canvas gets bigger and every camera zooms by RENDER_SCALE.
 *   HD 1080p  → 1920×1080 canvas, zoom 4
 *   Standard  → 1280×720 canvas,  zoom 2.667 (weaker phones)
 * The quality setting is read once at start (changing it reloads the game).
 */
export type GraphicsQuality = 'hd' | 'standard';

export const QUALITY_SIZES: Readonly<Record<GraphicsQuality, { width: number; height: number; label: string }>> = {
  hd: { width: 1920, height: 1080, label: 'HD 1080p' },
  standard: { width: 1280, height: 720, label: 'Standard 720p' },
};

export const GRAPHICS_QUALITY: GraphicsQuality = SaveManager.get().settings.graphics === 'standard' ? 'standard' : 'hd';
export const CANVAS_WIDTH = QUALITY_SIZES[GRAPHICS_QUALITY].width;
export const CANVAS_HEIGHT = QUALITY_SIZES[GRAPHICS_QUALITY].height;

/** Screen pixels per logic unit. */
export const RENDER_SCALE = CANVAS_WIDTH / GAME_WIDTH;

/** HD textures drawn in code use this many texture pixels per logic unit (then shown at 1/HD_TEXTURE_RES). */
export const HD_TEXTURE_RES = 4;

/** UI / menu scenes: lay out in 480×270 logic units, shown zoomed to the canvas (top-left origin). */
export function fitCamera(scene: Phaser.Scene): void {
  scene.cameras.main.setOrigin(0, 0).setZoom(RENDER_SCALE);
}
