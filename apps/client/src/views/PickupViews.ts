import type Phaser from 'phaser';
import { RENDER } from '@alaa/shared';
import type { PickupState } from '@alaa/shared';
import { pickupTexture } from '../assets/entityTextures';
import { TextureKeys } from '../assets/manifest';
import { textureDisplayScale } from '../assets/manifest';

/**
 * Mirrors world.pickups with a pool of images (no allocation while playing).
 * Pickups bob gently; their shadow-less sprites sit just above the floor.
 */
export class PickupViews {
  private readonly free: Phaser.GameObjects.Image[] = [];
  private readonly shown = new Map<string, Phaser.GameObjects.Image>();

  constructor(
    private readonly scene: Phaser.Scene,
    private readonly pickups: ReadonlyMap<string, PickupState>,
  ) {
    for (let i = 0; i < RENDER.pickupPool; i++) this.free.push(this.make());
  }

  render(timeMs: number): void {
    // hide images whose pickup is gone
    for (const [id, img] of this.shown) {
      if (!this.pickups.has(id)) {
        img.setVisible(false);
        this.shown.delete(id);
        this.free.push(img);
      }
    }
    for (const p of this.pickups.values()) {
      let img = this.shown.get(p.id);
      if (!img) {
        img = this.free.pop() ?? this.make();
        const key = pickupTexture(p.kind);
        img.setTexture(key).setScale(textureDisplayScale(key)).setVisible(true);
        this.shown.set(p.id, img);
      }
      const bob = p.targetId ? 0 : Math.sin(timeMs * 0.008 + p.x) * RENDER.pickupBobPx;
      img.setPosition(Math.round(p.x), Math.round(p.y - 3 + bob));
      img.setDepth(p.y);
    }
  }

  private make(): Phaser.GameObjects.Image {
    return this.scene.add.image(0, 0, TextureKeys.Coin).setVisible(false);
  }
}
