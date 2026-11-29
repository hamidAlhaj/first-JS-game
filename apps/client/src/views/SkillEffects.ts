import type Phaser from 'phaser';
import { GOLDEN_SURGE_COLORS, SURGE_FX } from '@alaa/shared';

interface Bolt {
  /** Fixed end points of each link (caster → enemy → enemy ...). */
  anchors: { x: number; y: number }[];
  /** Current jagged polyline per link, regenerated for flicker. */
  paths: { x: number; y: number }[][];
  born: number;
  life: number;
  lastJag: number;
  width: number;
}

/**
 * Golden Surge visuals — gold/amber only (core #FFD54A, glow #FF9F1C, white sparks):
 * a crackling lightning trail along the dash, fading golden afterimages of Alaa,
 * and chain-lightning bolts between the enemies hit. Purely cosmetic (Math.random is fine).
 */
export class SkillEffects {
  private readonly g: Phaser.GameObjects.Graphics;
  private readonly bolts: Bolt[] = [];
  private readonly ghosts: Phaser.GameObjects.Image[] = [];
  private nextGhost = 0;

  constructor(private readonly scene: Phaser.Scene) {
    this.g = scene.add.graphics().setDepth(9_400).setBlendMode('ADD');
    for (let i = 0; i < SURGE_FX.ghostPool; i++) {
      this.ghosts.push(scene.add.image(0, 0, '__WHITE').setOrigin(0.5, 1).setVisible(false).setDepth(0));
    }
  }

  /** One segment of the dash trail (logic positions, feet level). */
  addTrail(x0: number, y0: number, x1: number, y1: number): void {
    if (x0 === x1 && y0 === y1) return;
    this.addBolt([{ x: x0, y: y0 - SURGE_FX.lift }, { x: x1, y: y1 - SURGE_FX.lift }], SURGE_FX.trailLifeMs, 2);
  }

  /** Chain lightning through the given points (caster first). */
  addChain(points: readonly { x: number; y: number }[]): void {
    if (points.length < 2) return;
    this.addBolt(points.map((p) => ({ x: p.x, y: p.y - SURGE_FX.lift })), SURGE_FX.boltLifeMs, 3);
  }

  /** Golden afterimage of the dashing hero. */
  addGhost(sprite: Phaser.GameObjects.Sprite): void {
    const g = this.ghosts[this.nextGhost];
    this.nextGhost = (this.nextGhost + 1) % this.ghosts.length;
    if (!g) return;
    this.scene.tweens.killTweensOf(g);
    g.setTexture(sprite.texture.key, sprite.frame.name)
      .setPosition(sprite.x, sprite.y)
      .setFlipX(sprite.flipX)
      .setDepth(sprite.depth - 0.1)
      .setTintFill(GOLDEN_SURGE_COLORS.core)
      .setAlpha(0.55)
      .setVisible(true);
    this.scene.tweens.add({ targets: g, alpha: 0, duration: SURGE_FX.ghostLifeMs, onComplete: () => g.setVisible(false) });
  }

  render(timeMs: number): void {
    const g = this.g.clear();
    for (let i = this.bolts.length - 1; i >= 0; i--) {
      const b = this.bolts[i];
      if (!b) continue;
      const t = (timeMs - b.born) / b.life;
      if (t >= 1) {
        this.bolts.splice(i, 1);
        continue;
      }
      if (timeMs - b.lastJag > SURGE_FX.flickerMs) {
        b.paths = jagLinks(b.anchors);
        b.lastJag = timeMs;
      }
      const a = 1 - t;
      for (const path of b.paths) {
        strokePath(g, path, b.width + 2, GOLDEN_SURGE_COLORS.glow, 0.55 * a);
        strokePath(g, path, b.width - 1, GOLDEN_SURGE_COLORS.core, a);
      }
      // white sparks at the anchors (hit points)
      g.fillStyle(GOLDEN_SURGE_COLORS.spark, a);
      for (const p of b.anchors) g.fillCircle(p.x + rand(-1, 1), p.y + rand(-1, 1), 1 + a * 1.5);
    }
  }

  private addBolt(anchors: { x: number; y: number }[], life: number, width: number): void {
    const now = this.scene.time.now;
    this.bolts.push({ anchors, paths: jagLinks(anchors), born: now, life, lastJag: now, width });
  }
}

function jagLinks(anchors: readonly { x: number; y: number }[]): { x: number; y: number }[][] {
  const out: { x: number; y: number }[][] = [];
  for (let i = 0; i < anchors.length - 1; i++) {
    const a = anchors[i];
    const b = anchors[i + 1];
    if (a && b) out.push(jag(a, b));
  }
  return out;
}

/** A jagged line from a to b: fixed ends, random sideways offsets in between. */
function jag(a: { x: number; y: number }, b: { x: number; y: number }): { x: number; y: number }[] {
  const dx = b.x - a.x;
  const dy = b.y - a.y;
  const len = Math.hypot(dx, dy);
  const n = Math.max(2, Math.round(len / SURGE_FX.segment));
  const nx = -dy / (len || 1);
  const ny = dx / (len || 1);
  const pts = [{ x: a.x, y: a.y }];
  for (let i = 1; i < n; i++) {
    const t = i / n;
    const off = rand(-SURGE_FX.jitter, SURGE_FX.jitter);
    pts.push({ x: a.x + dx * t + nx * off, y: a.y + dy * t + ny * off });
  }
  pts.push({ x: b.x, y: b.y });
  return pts;
}

function strokePath(g: Phaser.GameObjects.Graphics, pts: readonly { x: number; y: number }[], width: number, color: number, alpha: number): void {
  if (width <= 0 || alpha <= 0) return;
  g.lineStyle(width, color, alpha);
  g.beginPath();
  pts.forEach((p, i) => (i === 0 ? g.moveTo(p.x, p.y) : g.lineTo(p.x, p.y)));
  g.strokePath();
}

function rand(min: number, max: number): number {
  return min + Math.random() * (max - min);
}
