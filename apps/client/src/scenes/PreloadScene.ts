import Phaser from 'phaser';
import { GAME_HEIGHT, GAME_WIDTH } from '@alaa/shared';
import { TEXTURE_MANIFEST, assetUrl } from '../assets/manifest';
import type { TextureEntry } from '../assets/manifest';
import { createPlaceholderTexture } from '../assets/placeholders/PlaceholderFactory';
import { Theme } from '../config/theme';
import { SceneKeys } from './SceneKeys';

/** Loads real art listed in the manifest and generates placeholders for everything else. */
export class PreloadScene extends Phaser.Scene {
  constructor() {
    super(SceneKeys.Preload);
  }

  preload(): void {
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
  }

  create(): void {
    for (const entry of TEXTURE_MANIFEST) {
      // Skips keys that loaded from file; a file that failed to load falls back to its placeholder.
      createPlaceholderTexture(this.textures, entry);
    }
    this.scene.start(SceneKeys.Menu);
  }

  private queueFile(entry: TextureEntry): void {
    const url = assetUrl(entry.file);
    switch (entry.format) {
      case 'image':
        this.load.image(entry.key, url);
        break;
      case 'spritesheet':
        this.load.spritesheet(entry.key, url, { frameWidth: entry.frameWidth, frameHeight: entry.frameHeight });
        break;
      case 'aseprite':
        this.load.aseprite(entry.key, url, url.replace(/\.png$/, '.json'));
        break;
    }
  }
}
