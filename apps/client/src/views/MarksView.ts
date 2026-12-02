import type Phaser from 'phaser';
import type { MarkState } from '@alaa/shared';

const FLOOR_DEPTH = -4;

/**
 * Floor marks of the pyramid bosses (shared/types/MarkState.ts): glyph traps, falling stars and
 * arrows (shadows), nets, water / venom / time zones, the serpent lane, portals and slam shadows.
 * Redrawn every frame from the logic state, so what you see is where it hits.
 */
export class MarksView {
  private readonly floor: Phaser.GameObjects.Graphics;
  private readonly air: Phaser.GameObjects.Graphics;

  constructor(scene: Phaser.Scene) {
    this.floor = scene.add.graphics().setDepth(FLOOR_DEPTH);
    // above the darkness (levels 12–15, night, sandstorm): a warning is never hidden
    this.air = scene.add.graphics().setDepth(30_001);
  }

  render(marks: readonly MarkState[], timeMs: number): void {
    const g = this.floor.clear();
    const air = this.air.clear();
    const blink = Math.sin(timeMs * 0.03) > -0.2 ? 1 : 0.55;
    for (const m of marks) {
      const k = m.delayTotal > 0 ? 1 - Math.max(0, m.delay) / m.delayTotal : 1;
      const armed = m.delay > 0;
      if (armed && m.style !== 'serpent') air.lineStyle(1, m.style === 'portal' ? 0x38f0ff : 0xff6a3a, 0.75 * blink).strokeCircle(m.x, m.y, m.radius);
      if (armed && m.style === 'serpent') air.lineStyle(1, 0xb05aff, 0.9 * blink).lineBetween(m.x, m.y, m.x2, m.y2);
      switch (m.style) {
        case 'glyph': {
          // a glowing hieroglyph circle written on the floor
          g.fillStyle(0xffd36a, 0.08 + 0.25 * k).fillCircle(m.x, m.y, m.radius);
          g.lineStyle(1, 0xffd36a, 0.9 * blink).strokeCircle(m.x, m.y, m.radius);
          g.lineStyle(1, 0xffe9a0, 0.8).strokeCircle(m.x, m.y, m.radius * k);
          g.lineStyle(1.2, 0xffe9a0, 0.9);
          g.lineBetween(m.x, m.y - m.radius * 0.55, m.x, m.y + m.radius * 0.5);
          g.lineBetween(m.x - m.radius * 0.4, m.y - m.radius * 0.1, m.x + m.radius * 0.4, m.y - m.radius * 0.1);
          g.strokeCircle(m.x, m.y - m.radius * 0.6, m.radius * 0.18);
          break;
        }
        case 'star':
        case 'arrows': {
          // a growing shadow + the falling object above it
          g.fillStyle(0x000000, 0.15 + 0.35 * k).fillEllipse(m.x, m.y, m.radius * 2 * (0.5 + 0.5 * k), m.radius * 1.3 * (0.5 + 0.5 * k));
          g.lineStyle(1, m.style === 'star' ? 0xfff2a0 : 0xff6a3a, 0.7 * blink).strokeEllipse(m.x, m.y, m.radius * 2, m.radius * 1.3);
          if (armed) {
            const h = (1 - k) * 90;
            if (m.style === 'star') {
              air.fillStyle(0xfff2a0, 1).fillCircle(m.x, m.y - h, 3);
              air.fillStyle(0xfff2a0, 0.3).fillCircle(m.x, m.y - h, 7);
              air.lineStyle(1, 0xfff2a0, 0.5).lineBetween(m.x, m.y - h, m.x - 6, m.y - h - 14);
            } else {
              for (const dx of [-4, 0, 4]) air.lineStyle(1, 0xd8dde6, 1).lineBetween(m.x + dx, m.y - h - 10, m.x + dx, m.y - h);
            }
          }
          break;
        }
        case 'net':
          g.fillStyle(0xd8c890, 0.1 + 0.2 * k).fillCircle(m.x, m.y, m.radius);
          g.lineStyle(0.8, 0xd8c890, 0.9 * blink);
          for (let i = -2; i <= 2; i++) {
            g.lineBetween(m.x + i * m.radius * 0.35 - m.radius * 0.7, m.y - m.radius * 0.7, m.x + i * m.radius * 0.35 + m.radius * 0.7, m.y + m.radius * 0.7);
            g.lineBetween(m.x + i * m.radius * 0.35 + m.radius * 0.7, m.y - m.radius * 0.7, m.x + i * m.radius * 0.35 - m.radius * 0.7, m.y + m.radius * 0.7);
          }
          g.strokeCircle(m.x, m.y, m.radius);
          break;
        case 'water':
        case 'venom':
        case 'time': {
          const col = m.style === 'water' ? 0x3a8ad8 : m.style === 'venom' ? 0x5ac83a : 0x9a7aff;
          if (armed) {
            g.lineStyle(1, col, 0.9 * blink).strokeCircle(m.x, m.y, m.radius);
            g.fillStyle(col, 0.1 * k).fillCircle(m.x, m.y, m.radius);
          } else {
            const fade = Math.min(1, m.life / 0.5);
            g.fillStyle(col, 0.32 * fade).fillCircle(m.x, m.y, m.radius);
            g.lineStyle(1, col, 0.7 * fade).strokeCircle(m.x, m.y, m.radius);
            if (m.style === 'time') {
              // a clock face: Thoth's time bubble
              const a = timeMs * 0.002;
              g.lineStyle(1.2, 0xe0d8ff, 0.8 * fade).lineBetween(m.x, m.y, m.x + Math.cos(a) * m.radius * 0.7, m.y + Math.sin(a) * m.radius * 0.7);
              g.lineBetween(m.x, m.y, m.x + Math.cos(a / 12) * m.radius * 0.45, m.y + Math.sin(a / 12) * m.radius * 0.45);
            } else {
              g.fillStyle(0xffffff, 0.25 * fade).fillCircle(m.x + Math.sin(timeMs * 0.003 + m.x) * m.radius * 0.4, m.y + Math.cos(timeMs * 0.002 + m.y) * m.radius * 0.3, 2);
            }
          }
          break;
        }
        case 'serpent': {
          const w = m.radius * 2;
          if (armed) {
            g.lineStyle(w, 0x6a1a8a, 0.15 + 0.25 * k).lineBetween(m.x, m.y, m.x2, m.y2);
            g.lineStyle(1, 0xb05aff, 0.9 * blink).lineBetween(m.x, m.y, m.x2, m.y2);
          } else {
            // the shadow serpent: a thick dark body trailing behind its head
            const t = 1 - Math.max(0, m.life) / Math.max(0.01, m.lifeTotal);
            const hx = m.x + (m.x2 - m.x) * t;
            const hy = m.y + (m.y2 - m.y) * t;
            const len = Math.hypot(m.x2 - m.x, m.y2 - m.y);
            const ux = (m.x2 - m.x) / Math.max(1, len);
            const uy = (m.y2 - m.y) / Math.max(1, len);
            for (let i = 14; i >= 0; i--) {
              const d = i * 7;
              const wob = Math.sin(timeMs * 0.02 - i * 0.7) * 3;
              air.fillStyle(i === 0 ? 0x3a1450 : 0x24102e, 0.92).fillCircle(hx - ux * d - uy * wob, hy - uy * d + ux * wob, m.radius * (i === 0 ? 1 : 0.85 - i * 0.03));
            }
            air.fillStyle(0xff3a5a, 1).fillCircle(hx + ux * 4 - uy * 4, hy + uy * 4 + ux * 4, 2);
            air.fillStyle(0xff3a5a, 1).fillCircle(hx + ux * 4 + uy * 4, hy + uy * 4 - ux * 4, 2);
          }
          break;
        }
        case 'portal':
          g.fillStyle(0x38f0ff, 0.1 + 0.2 * k).fillEllipse(m.x, m.y + 4, m.radius * 2.4, m.radius * 1.2);
          g.lineStyle(1.2, 0x38f0ff, 0.9 * blink).strokeEllipse(m.x, m.y + 4, m.radius * 2.4 * k, m.radius * 1.2 * k);
          g.lineStyle(0.8, 0xffd36a, 0.8).strokeEllipse(m.x, m.y + 4, m.radius * 2.4, m.radius * 1.2);
          break;
        case 'shadow':
          g.fillStyle(0x000000, 0.18 + 0.35 * k).fillCircle(m.x, m.y, m.radius);
          g.lineStyle(1.2, 0xff4a3a, 0.9 * blink).strokeCircle(m.x, m.y, m.radius);
          g.lineStyle(1, 0xff4a3a, 0.7).strokeCircle(m.x, m.y, m.radius * k);
          break;
      }
    }
  }

  destroy(): void {
    this.floor.destroy();
    this.air.destroy();
  }
}
