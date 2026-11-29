import type Phaser from 'phaser';
import type { ChestState, PortalState } from '@alaa/shared';
import { TextureKeys } from '../assets/manifest';

const PORTAL_SPIN = 0.003;
const PORTAL_PULSE = 0.005;

/** Chests (closed / open frame) and the exit portal (spinning, pulsing swirl). */
export class PropViews {
  private readonly chests = new Map<string, Phaser.GameObjects.Image>();
  private readonly portal: Phaser.GameObjects.Image | null = null;
  private readonly portalGlow: Phaser.GameObjects.Ellipse | null = null;

  constructor(
    scene: Phaser.Scene,
    private readonly chestStates: readonly ChestState[],
    portalState: PortalState | null,
  ) {
    for (const c of chestStates) {
      const img = scene.add.image(c.x, c.y + 4, TextureKeys.Chest, c.opened ? 1 : 0).setOrigin(0.5, 1).setDepth(c.y + 4);
      this.chests.set(c.id, img);
    }
    if (portalState) {
      this.portalGlow = scene.add.ellipse(portalState.x, portalState.y + 2, 26, 10, 0x8a5cff, 0.35).setDepth(-5);
      this.portal = scene.add.image(portalState.x, portalState.y - 4, TextureKeys.Portal).setDepth(portalState.y);
    }
  }

  render(timeMs: number): void {
    for (const c of this.chestStates) this.chests.get(c.id)?.setFrame(c.opened ? 1 : 0);
    if (this.portal) {
      this.portal.setRotation(timeMs * PORTAL_SPIN);
      const s = 1 + Math.sin(timeMs * PORTAL_PULSE) * 0.08;
      this.portal.setScale(s);
      this.portalGlow?.setAlpha(0.25 + 0.15 * Math.sin(timeMs * PORTAL_PULSE));
    }
  }
}
