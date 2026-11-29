import type Phaser from 'phaser';
import { PARTICLES } from '@alaa/shared';

interface Particle {
  obj: Phaser.GameObjects.Rectangle;
  alive: boolean;
  x: number;
  y: number;
  vx: number;
  vy: number;
  /** Fake height above the ground, so bits can "fall" back down. */
  z: number;
  vz: number;
  life: number;
  age: number;
  fade: boolean;
}

export interface BurstOptions {
  count: number;
  color: number;
  /** px/s range. */
  speed: readonly [number, number];
  /** s range. */
  life: readonly [number, number];
  size?: number;
  /** Upward kick (z velocity) range, px/s. 0 = flat puff. */
  lift?: readonly [number, number];
  /** Spread around this direction (radians); omit = all around. */
  angle?: number;
  spread?: number;
  /** Fade out (dust) or pop at the end (debris). */
  fade?: boolean;
  /** Start height above ground (px). */
  z?: number;
}

/**
 * Pooled square particles, updated by hand each frame (no tweens, no allocation while playing).
 * Used for hit sparks, debris, footstep dust, death bursts.
 */
export class Particles {
  private readonly pool: Particle[] = [];
  private next = 0;

  constructor(scene: Phaser.Scene) {
    for (let i = 0; i < PARTICLES.poolSize; i++) {
      this.pool.push({
        obj: scene.add.rectangle(0, 0, 1, 1, 0xffffff).setVisible(false),
        alive: false,
        x: 0,
        y: 0,
        vx: 0,
        vy: 0,
        z: 0,
        vz: 0,
        life: 0,
        age: 0,
        fade: true,
      });
    }
  }

  get activeCount(): number {
    let n = 0;
    for (const p of this.pool) if (p.alive) n++;
    return n;
  }

  get capacity(): number {
    return this.pool.length;
  }

  burst(x: number, y: number, o: BurstOptions): void {
    for (let i = 0; i < o.count; i++) {
      // ring buffer: when full, the oldest particle is recycled
      const p = this.pool[this.next];
      this.next = (this.next + 1) % this.pool.length;
      if (!p) continue;
      const a = o.angle === undefined ? Math.random() * Math.PI * 2 : o.angle + (Math.random() - 0.5) * (o.spread ?? 1);
      const sp = o.speed[0] + Math.random() * (o.speed[1] - o.speed[0]);
      p.alive = true;
      p.x = x;
      p.y = y;
      p.vx = Math.cos(a) * sp;
      p.vy = Math.sin(a) * sp * 0.6; // top-down: flatten vertically
      p.z = o.z ?? 0;
      p.vz = o.lift ? o.lift[0] + Math.random() * (o.lift[1] - o.lift[0]) : 0;
      p.life = o.life[0] + Math.random() * (o.life[1] - o.life[0]);
      p.age = 0;
      p.fade = o.fade ?? true;
      const size = o.size ?? 1;
      p.obj.setSize(size, size).setFillStyle(o.color, 1).setAlpha(1).setVisible(true);
    }
  }

  /** Advance and draw; `dt` in seconds. */
  update(dt: number): void {
    for (const p of this.pool) {
      if (!p.alive) continue;
      p.age += dt;
      if (p.age >= p.life) {
        p.alive = false;
        p.obj.setVisible(false);
        continue;
      }
      const drag = Math.exp(-PARTICLES.drag * dt);
      p.vx *= drag;
      p.vy *= drag;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      if (p.vz !== 0 || p.z > 0) {
        p.vz -= PARTICLES.gravity * dt;
        p.z = Math.max(0, p.z + p.vz * dt);
        if (p.z === 0) p.vz = 0;
      }
      const k = p.age / p.life;
      p.obj.setPosition(Math.round(p.x), Math.round(p.y - p.z)).setDepth(p.y + 0.2);
      p.obj.setAlpha(p.fade ? 1 - k : k > 0.8 ? 0 : 1);
    }
  }
}
