import type Phaser from 'phaser';
import type { ChestState, PortalState } from '@alaa/shared';
import { TextureKeys, textureDisplayScale } from '../assets/manifest';

const PORTAL_SPIN = 0.003;
const PORTAL_PULSE = 0.005;

/** Chests (closed / open frame) and the exit portal (spinning, pulsing swirl). */
export class PropViews {
  private readonly chests = new Map<string, Phaser.GameObjects.Image>();
  private portal: Phaser.GameObjects.Image | null = null;
  private portalGlow: Phaser.GameObjects.Ellipse | null = null;

  constructor(
    private readonly scene: Phaser.Scene,
    private readonly chestStates: readonly ChestState[],
    private readonly getPortal: () => PortalState | null,
  ) {
    for (const c of chestStates) {
      const img = scene.add.image(c.x, c.y + 4, TextureKeys.Chest, c.opened ? 1 : 0).setOrigin(0.5, 1).setDepth(c.y + 4).setScale(textureDisplayScale(TextureKeys.Chest));
      this.chests.set(c.id, img);
    }
  }

  /** The portal sprite is created the first time the world has a portal (boss rooms: after the boss dies). */
  private ensurePortal(): void {
    const ps = this.getPortal();
    if (!ps || this.portal) return;
    this.portalGlow = this.scene.add.ellipse(ps.x, ps.y + 2, 26, 10, 0x8a5cff, 0.35).setDepth(-5);
    this.portal = this.scene.add.image(ps.x, ps.y - 4, TextureKeys.Portal).setDepth(ps.y).setScale(0);
    this.scene.tweens.add({ targets: this.portal, scale: textureDisplayScale(TextureKeys.Portal), duration: 500, ease: 'Back.easeOut' });
  }

  render(timeMs: number): void {
    this.ensurePortal();
    for (const c of this.chestStates) this.chests.get(c.id)?.setFrame(c.opened ? 1 : 0);
    if (this.portal) {
      this.portal.setRotation(timeMs * PORTAL_SPIN);
      const s = 1 + Math.sin(timeMs * PORTAL_PULSE) * 0.08;
      if (!this.scene.tweens.isTweening(this.portal)) this.portal.setScale(s * textureDisplayScale(TextureKeys.Portal));
      this.portalGlow?.setAlpha(0.25 + 0.15 * Math.sin(timeMs * PORTAL_PULSE));
    }
  }
}
