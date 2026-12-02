import type Phaser from 'phaser';

const KEY = 'fx_darkness';
const TEX = 1024;
/** Logic units the mask covers (bigger than the screen at any camera offset). */
const SIZE = 1200;

/**
 * Pyramid darkness (levels 12–15 lower tombs, Nut's night, Set's sandstorm): a black (or sandy)
 * veil over the room with a soft light hole around the local player. Purely visual.
 */
export class Darkness {
  private readonly img: Phaser.GameObjects.Image;
  private alpha = 0;
  private hole = 1;

  constructor(scene: Phaser.Scene) {
    if (!scene.textures.exists(KEY)) {
      const tex = scene.textures.createCanvas(KEY, TEX, TEX);
      const c = tex?.getContext();
      if (tex && c) {
        c.fillStyle = '#000';
        c.fillRect(0, 0, TEX, TEX);
        c.globalCompositeOperation = 'destination-out';
        const g = c.createRadialGradient(TEX / 2, TEX / 2, 34, TEX / 2, TEX / 2, 100);
        g.addColorStop(0, 'rgba(0,0,0,1)');
        g.addColorStop(1, 'rgba(0,0,0,0)');
        c.fillStyle = g;
        c.fillRect(0, 0, TEX, TEX);
        tex.refresh();
      }
    }
    this.img = scene.add.image(0, 0, KEY).setDepth(30_000).setAlpha(0).setDisplaySize(SIZE, SIZE);
  }

  /**
   * `target`: 0..1 darkness; `hole`: light radius factor (1 = normal, smaller = tighter);
   * `tint`: veil colour (black, or sand for the sandstorm).
   */
  update(x: number, y: number, target: number, hole: number, tint: number, dt: number): void {
    const k = 1 - Math.exp(-dt * 3);
    this.alpha += (target - this.alpha) * k;
    this.hole += (hole - this.hole) * k;
    this.img
      .setPosition(x, y)
      .setAlpha(this.alpha)
      .setVisible(this.alpha > 0.01)
      .setTint(tint)
      .setDisplaySize(SIZE * this.hole, SIZE * this.hole);
  }

  destroy(): void {
    this.img.destroy();
  }
}
