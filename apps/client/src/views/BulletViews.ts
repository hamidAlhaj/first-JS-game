import type Phaser from 'phaser';
import { RENDER } from '@alaa/shared';
import type { BulletPool } from '@alaa/shared';
import { bulletRotates, bulletTexture } from '../assets/entityTextures';
import { textureDisplayScale } from '../assets/manifest';
import { TextureKeys } from '../assets/manifest';

/**
 * Sprite pool mirroring the logic BulletPool: one pre-created image per slot,
 * shown/hidden as slots become active. No allocation while playing.
 */
export class BulletViews {
  /** Added to every bullet's depth (pyramid darkness: shots must stay visible above it). */
  depthBoost = 0;
  private readonly images: Phaser.GameObjects.Image[];
  private readonly prevX: Float32Array;
  private readonly prevY: Float32Array;
  private readonly shownIds: string[];

  constructor(
    scene: Phaser.Scene,
    private readonly pool: BulletPool,
  ) {
    const n = pool.items.length;
    this.images = Array.from({ length: n }, () =>
      scene.add.image(0, 0, TextureKeys.BulletPlayer).setVisible(false).setActive(false),
    );
    this.prevX = new Float32Array(n);
    this.prevY = new Float32Array(n);
    this.shownIds = new Array<string>(n).fill('');
  }

  capturePrevious(): void {
    const items = this.pool.items;
    for (let i = 0; i < items.length; i++) {
      const b = items[i];
      if (!b?.active) continue;
      this.prevX[i] = b.x;
      this.prevY[i] = b.y;
    }
  }

  render(alpha: number): void {
    const items = this.pool.items;
    for (let i = 0; i < items.length; i++) {
      const b = items[i];
      const img = this.images[i];
      if (!b || !img) continue;
      if (!b.active) {
        if (img.visible) img.setVisible(false);
        this.shownIds[i] = '';
        continue;
      }
      if (this.shownIds[i] !== b.id) {
        // freshly spawned in this slot: no previous position to interpolate from
        this.shownIds[i] = b.id;
        this.prevX[i] = b.x;
        this.prevY[i] = b.y;
        const key = bulletTexture(b.kind);
        img.setTexture(key).setScale(textureDisplayScale(key));
        img.setVisible(true);
      }
      // leaves, seeds, arrows point along their flight (homing ones turn); round bullets don't need rotating
      img.setRotation(bulletRotates(b.kind) ? Math.atan2(b.vy, b.vx) : 0);
      const px = this.prevX[i] ?? b.x;
      const py = this.prevY[i] ?? b.y;
      const x = px + (b.x - px) * alpha;
      const y = py + (b.y - py) * alpha;
      img.setPosition(x, y - RENDER.bulletLift);
      img.setDepth(y + 1 + this.depthBoost);
    }
  }
}
