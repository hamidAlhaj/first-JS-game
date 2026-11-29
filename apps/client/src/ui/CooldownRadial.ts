import type Phaser from 'phaser';
import { GOLDEN_SURGE_COLORS } from '@alaa/shared';

const SHADE = 0x000000;
const SHADE_ALPHA = 0.6;
const READY_FLASH_MS = 250;

/**
 * Radial cooldown overlay: a dark pie covering the part of the cooldown still left,
 * shrinking clockwise from 12 o'clock, plus a gold rim that fills as it recharges.
 * Flashes briefly when the skill becomes ready.
 */
export class CooldownRadial {
  private readonly g: Phaser.GameObjects.Graphics;
  private lastFraction = -1;
  private readyAt = -Infinity;

  constructor(
    private readonly scene: Phaser.Scene,
    private readonly x: number,
    private readonly y: number,
    private readonly radius: number,
    container?: Phaser.GameObjects.Container,
  ) {
    this.g = scene.add.graphics();
    if (container) container.add(this.g);
  }

  /** `left` = fraction of the cooldown remaining (0 = ready, 1 = just used). */
  set(left: number): void {
    const f = Math.max(0, Math.min(1, left));
    const now = this.scene.time.now;
    if (this.lastFraction > 0 && f === 0) this.readyAt = now;
    const flashing = now - this.readyAt < READY_FLASH_MS;
    if (f === this.lastFraction && !flashing) return;
    this.lastFraction = f;

    const g = this.g.clear();
    if (f > 0) {
      const start = -Math.PI / 2;
      const end = start + Math.PI * 2 * f;
      g.fillStyle(SHADE, SHADE_ALPHA);
      g.slice(this.x, this.y, this.radius, start, end, false);
      g.fillPath();
      // charged part of the rim
      g.lineStyle(2, GOLDEN_SURGE_COLORS.core, 0.9);
      g.beginPath();
      g.arc(this.x, this.y, this.radius - 1, end, start + Math.PI * 2, false);
      g.strokePath();
    } else if (flashing) {
      const a = 1 - (now - this.readyAt) / READY_FLASH_MS;
      g.fillStyle(GOLDEN_SURGE_COLORS.core, 0.5 * a).fillCircle(this.x, this.y, this.radius);
    }
  }
}
