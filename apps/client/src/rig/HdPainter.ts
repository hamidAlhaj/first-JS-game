/**
 * Smooth vector drawing for the TEMPORARY HD art (no pixels): soft shading, dark outlines,
 * highlights. Works in the image's own coordinates (master px, y down); the canvas is already
 * scaled to the texture resolution. The artist's real PNGs replace these drawings later.
 */
export class HdPainter {
  /** Outline width in master px. */
  lineWidth = 4;

  constructor(readonly ctx: CanvasRenderingContext2D) {}

  // ------------------------------------------------------------ colors

  static shade(hex: string, k: number): string {
    const n = parseInt(hex.replace('#', ''), 16);
    const ch = (v: number): number => Math.max(0, Math.min(255, Math.round(k >= 0 ? v + (255 - v) * k : v * (1 + k))));
    const r = ch((n >> 16) & 255);
    const g = ch((n >> 8) & 255);
    const b = ch(n & 255);
    return `#${((1 << 24) | (r << 16) | (g << 8) | b).toString(16).slice(1)}`;
  }

  /** Soft top-left light → bottom-right shadow over a box. */
  private gradient(color: string, x0: number, y0: number, x1: number, y1: number): CanvasGradient {
    const g = this.ctx.createLinearGradient(x0, y0, x1, y1);
    g.addColorStop(0, HdPainter.shade(color, 0.28));
    g.addColorStop(0.55, color);
    g.addColorStop(1, HdPainter.shade(color, -0.35));
    return g;
  }

  private finish(color: string, box: [number, number, number, number], outline: boolean | string): void {
    const c = this.ctx;
    c.fillStyle = this.gradient(color, box[0], box[1], box[2], box[3]);
    c.fill();
    if (outline !== false) {
      c.lineJoin = 'round';
      c.lineCap = 'round';
      c.lineWidth = this.lineWidth;
      c.strokeStyle = typeof outline === 'string' ? outline : HdPainter.shade(color, -0.62);
      c.stroke();
    }
  }

  // ------------------------------------------------------------ shapes

  ellipse(cx: number, cy: number, rx: number, ry: number, color: string, outline: boolean | string = true): this {
    const c = this.ctx;
    c.beginPath();
    c.ellipse(cx, cy, Math.max(0.1, rx), Math.max(0.1, ry), 0, 0, Math.PI * 2);
    this.finish(color, [cx - rx, cy - ry, cx + rx, cy + ry], outline);
    return this;
  }

  /** Rounded rectangle. */
  rrect(x: number, y: number, w: number, h: number, r: number, color: string, outline: boolean | string = true): this {
    const c = this.ctx;
    const rr = Math.min(r, w / 2, h / 2);
    c.beginPath();
    c.moveTo(x + rr, y);
    c.arcTo(x + w, y, x + w, y + h, rr);
    c.arcTo(x + w, y + h, x, y + h, rr);
    c.arcTo(x, y + h, x, y, rr);
    c.arcTo(x, y, x + w, y, rr);
    c.closePath();
    this.finish(color, [x, y, x + w, y + h], outline);
    return this;
  }

  /** Limb: a rounded bar from (x1,y1) to (x2,y2), `w1`/`w2` wide at the ends. */
  limb(x1: number, y1: number, x2: number, y2: number, w1: number, w2: number, color: string, outline: boolean | string = true): this {
    const c = this.ctx;
    const a = Math.atan2(y2 - y1, x2 - x1);
    const nx = -Math.sin(a);
    const ny = Math.cos(a);
    c.beginPath();
    c.moveTo(x1 + (nx * w1) / 2, y1 + (ny * w1) / 2);
    c.lineTo(x2 + (nx * w2) / 2, y2 + (ny * w2) / 2);
    c.arc(x2, y2, w2 / 2, a + Math.PI / 2, a - Math.PI / 2, true);
    c.lineTo(x1 - (nx * w1) / 2, y1 - (ny * w1) / 2);
    c.arc(x1, y1, w1 / 2, a - Math.PI / 2, a + Math.PI / 2, true);
    c.closePath();
    this.finish(color, [Math.min(x1, x2) - w1, Math.min(y1, y2) - w1, Math.max(x1, x2) + w1, Math.max(y1, y2) + w1], outline);
    return this;
  }

  /** Closed smooth shape through the points (quadratic curves through mid-points). */
  blob(points: readonly (readonly [number, number])[], color: string, outline: boolean | string = true): this {
    const c = this.ctx;
    const n = points.length;
    const mid = (i: number): [number, number] => {
      const p = points[i % n] as readonly [number, number];
      const q = points[(i + 1) % n] as readonly [number, number];
      return [(p[0] + q[0]) / 2, (p[1] + q[1]) / 2];
    };
    c.beginPath();
    const m0 = mid(n - 1);
    c.moveTo(m0[0], m0[1]);
    for (let i = 0; i < n; i++) {
      const p = points[i] as readonly [number, number];
      const m = mid(i);
      c.quadraticCurveTo(p[0], p[1], m[0], m[1]);
    }
    c.closePath();
    const xs = points.map((p) => p[0]);
    const ys = points.map((p) => p[1]);
    this.finish(color, [Math.min(...xs), Math.min(...ys), Math.max(...xs), Math.max(...ys)], outline);
    return this;
  }

  /** Closed polygon with straight edges (sharp shapes: blades, teeth, leaves' tips). */
  poly(points: readonly (readonly [number, number])[], color: string, outline: boolean | string = true): this {
    const c = this.ctx;
    c.beginPath();
    points.forEach(([x, y], i) => (i === 0 ? c.moveTo(x, y) : c.lineTo(x, y)));
    c.closePath();
    const xs = points.map((p) => p[0]);
    const ys = points.map((p) => p[1]);
    this.finish(color, [Math.min(...xs), Math.min(...ys), Math.max(...xs), Math.max(...ys)], outline);
    return this;
  }

  /** A leaf: pointed ellipse from (x1,y1) to (x2,y2), `w` wide, with a midrib. */
  leaf(x1: number, y1: number, x2: number, y2: number, w: number, color: string): this {
    const c = this.ctx;
    const a = Math.atan2(y2 - y1, x2 - x1);
    const len = Math.hypot(x2 - x1, y2 - y1);
    c.save();
    c.translate(x1, y1);
    c.rotate(a);
    c.beginPath();
    c.moveTo(0, 0);
    c.quadraticCurveTo(len * 0.45, -w, len, 0);
    c.quadraticCurveTo(len * 0.45, w, 0, 0);
    c.closePath();
    this.finish(color, [0, -w / 2, len, w / 2], true);
    c.beginPath();
    c.moveTo(len * 0.08, 0);
    c.lineTo(len * 0.85, 0);
    c.lineWidth = Math.max(1, this.lineWidth * 0.45);
    c.strokeStyle = HdPainter.shade(color, -0.45);
    c.stroke();
    c.restore();
    return this;
  }

  /** Open stroke through the points (eyebrows, mouths, stitches, bark lines). */
  stroke(points: readonly (readonly [number, number])[], width: number, color: string, smooth = true): this {
    const c = this.ctx;
    c.beginPath();
    points.forEach(([x, y], i) => {
      if (i === 0) c.moveTo(x, y);
      else if (smooth && i < points.length - 1) {
        const n = points[i + 1] as readonly [number, number];
        c.quadraticCurveTo(x, y, (x + n[0]) / 2, (y + n[1]) / 2);
      } else c.lineTo(x, y);
    });
    c.lineWidth = width;
    c.lineCap = 'round';
    c.lineJoin = 'round';
    c.strokeStyle = color;
    c.stroke();
    return this;
  }

  /** Soft radial glow (no outline). */
  glow(cx: number, cy: number, r: number, color: string, alpha = 1): this {
    const c = this.ctx;
    const g = c.createRadialGradient(cx, cy, 0, cx, cy, r);
    g.addColorStop(0, HdPainter.shade(color, 0.6));
    g.addColorStop(0.35, color);
    g.addColorStop(1, 'rgba(0,0,0,0)');
    c.save();
    c.globalAlpha = alpha;
    c.fillStyle = g;
    c.beginPath();
    c.arc(cx, cy, r, 0, Math.PI * 2);
    c.fill();
    c.restore();
    return this;
  }

  /** Glossy highlight spot. */
  shine(cx: number, cy: number, rx: number, ry: number, alpha = 0.45): this {
    const c = this.ctx;
    c.save();
    c.globalAlpha = alpha;
    c.fillStyle = '#ffffff';
    c.beginPath();
    c.ellipse(cx, cy, rx, ry, -0.5, 0, Math.PI * 2);
    c.fill();
    c.restore();
    return this;
  }

  /** Cartoon eye: white, iris, pupil, glint. `look` shifts the pupil (-1..1). */
  eye(cx: number, cy: number, r: number, iris = '#2a2018', look = 0.25): this {
    this.ellipse(cx, cy, r, r * 1.08, '#fbfbf4', '#1d1712');
    this.ellipse(cx + r * look * 0.5, cy + r * 0.05, r * 0.55, r * 0.6, iris, false);
    this.ellipse(cx + r * look * 0.55, cy + r * 0.08, r * 0.28, r * 0.3, '#0c0a08', false);
    this.shine(cx + r * look * 0.3 - r * 0.2, cy - r * 0.25, r * 0.16, r * 0.16, 0.95);
    return this;
  }

  /** Clip all following drawing to an ellipse (call `unclip` after). */
  clipEllipse(cx: number, cy: number, rx: number, ry: number): this {
    const c = this.ctx;
    c.save();
    c.beginPath();
    c.ellipse(cx, cy, rx, ry, 0, 0, Math.PI * 2);
    c.clip();
    return this;
  }

  unclip(): this {
    this.ctx.restore();
    return this;
  }
}
