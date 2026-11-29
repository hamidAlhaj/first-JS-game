import { BULLET_POOL_SIZE } from '../config/combat';
import { createInactiveBullet } from '../types/BulletState';
import type { BulletState } from '../types/BulletState';

/**
 * Fixed-size bullet pool: no allocation while playing. Renderers can mirror it
 * with one sprite per slot.
 */
export class BulletPool {
  readonly items: BulletState[];
  private cursor = 0;

  constructor(size: number = BULLET_POOL_SIZE) {
    this.items = Array.from({ length: size }, createInactiveBullet);
  }

  /** Returns a free slot (marked active) or null when the pool is full. */
  acquire(id: string): BulletState | null {
    const n = this.items.length;
    for (let i = 0; i < n; i++) {
      const index = (this.cursor + i) % n;
      const b = this.items[index];
      if (b && !b.active) {
        this.cursor = (index + 1) % n;
        b.active = true;
        b.id = id;
        return b;
      }
    }
    return null;
  }

  release(b: BulletState): void {
    b.active = false;
  }

  get activeCount(): number {
    let n = 0;
    for (const b of this.items) if (b.active) n++;
    return n;
  }

  clear(): void {
    for (const b of this.items) b.active = false;
    this.cursor = 0;
  }
}
