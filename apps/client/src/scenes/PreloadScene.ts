import Phaser from 'phaser';
import { GAME_HEIGHT, GAME_WIDTH } from '@alaa/shared';
import { TEXTURE_MANIFEST, assetUrl, textureRes } from '../assets/manifest';
import type { TextureEntry } from '../assets/manifest';
import { createPlaceholderTexture } from '../assets/placeholders/PlaceholderFactory';
import { fitCamera } from '../config/display';
import { Theme } from '../config/theme';
import { generateMissingParts, queueRealParts } from '../rig/rigRegistry';
import { SceneKeys } from './SceneKeys';

/** Loads real art listed in the manifest and generates placeholders for everything else. */
export class PreloadScene extends Phaser.Scene {
  constructor() {
    super(SceneKeys.Preload);
  }

  preload(): void {
    fitCamera(this);
    const barW = 160;
    const barX = (GAME_WIDTH - barW) / 2;
    const barY = GAME_HEIGHT / 2;
    this.add.rectangle(GAME_WIDTH / 2, barY, barW + 2, 8, 0x000000).setStrokeStyle(1, 0xffffff, 0.4);
    const fill = this.add
      .rectangle(barX, barY, 0, 6, Phaser.Display.Color.HexStringToColor(Theme.accent).color)
      .setOrigin(0, 0.5);
    this.load.on(Phaser.Loader.Events.PROGRESS, (value: number) => {
      fill.width = barW * value;
    });

    for (const entry of TEXTURE_MANIFEST) {
      if (entry.useFile) this.queueFile(entry);
    }
    queueRealParts(this.load); // the artist's puppet parts that exist (src/assets/rigs/<rig>/images)
  }

  async create(): Promise<void> {
    // the bundled Cairo font (Arabic story text) must be loaded before Text objects measure it
    await Promise.all([document.fonts.load('600 16px Cairo', 'أب'), document.fonts.load('700 16px Cairo', 'أب')]).catch(() => undefined);
    for (const entry of TEXTURE_MANIFEST) {
      // Skips keys that loaded from file; a file that failed to load falls back to its placeholder.
      createPlaceholderTexture(this.textures, entry);
    }
    generateMissingParts(this.textures); // temporary HD parts for every puppet image without a PNG
    this.scene.start(SceneKeys.Menu);
  }

  private queueFile(entry: TextureEntry): void {
    const url = assetUrl(entry.file);
    switch (entry.format) {
      case 'image':
        this.load.image(entry.key, url);
        break;
      case 'spritesheet': {
        const res = textureRes(entry.key);
        this.load.spritesheet(entry.key, url, { frameWidth: entry.frameWidth * res, frameHeight: entry.frameHeight * res });
        break;
      }
    }
  }
}
