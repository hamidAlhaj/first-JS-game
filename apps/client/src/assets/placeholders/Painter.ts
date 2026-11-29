/** Tiny pixel-exact drawing helper over a 2D canvas, offset to one frame. */
export class Painter {
  constructor(
    private readonly ctx: CanvasRenderingContext2D,
    private readonly ox: number,
    private readonly oy: number,
    readonly width: number,
    readonly height: number,
    private readonly palette: readonly string[],
  ) {}

  /** Palette color by index (magenta if missing, so mistakes are obvious). */
  c(index: number): string {
    return this.palette[index] ?? '#ff00ff';
  }

  rect(color: string, x: number, y: number, w: number, h: number): void {
    this.ctx.fillStyle = color;
    this.ctx.fillRect(this.ox + Math.round(x), this.oy + Math.round(y), Math.round(w), Math.round(h));
  }

  /** Rect with a 1 px outline around it. */
  outlinedRect(outline: string, fill: string, x: number, y: number, w: number, h: number): void {
    this.rect(outline, x - 1, y - 1, w + 2, h + 2);
    this.rect(fill, x, y, w, h);
  }

  pixel(color: string, x: number, y: number): void {
    this.rect(color, x, y, 1, 1);
  }

  /** Filled pixel ellipse centred on (cx, cy). */
  ellipse(color: string, cx: number, cy: number, rx: number, ry: number): void {
    this.ctx.fillStyle = color;
    for (let y = -ry; y <= ry; y++) {
      const span = Math.round(rx * Math.sqrt(Math.max(0, 1 - (y * y) / (ry * ry || 1))));
      this.ctx.fillRect(this.ox + Math.round(cx - span), this.oy + Math.round(cy + y), span * 2 + 1, 1);
    }
  }

  /** Ellipse with a 1 px outline. */
  outlinedEllipse(outline: string, fill: string, cx: number, cy: number, rx: number, ry: number): void {
    this.ellipse(outline, cx, cy, rx + 1, ry + 1);
    this.ellipse(fill, cx, cy, rx, ry);
  }

  /** Pixel ring (circle outline) of the given thickness. */
  ring(color: string, cx: number, cy: number, r: number, thickness: number): void {
    this.ctx.fillStyle = color;
    const inner = (r - thickness) * (r - thickness);
    const outer = r * r;
    for (let y = -r; y <= r; y++) {
      for (let x = -r; x <= r; x++) {
        const d = x * x + y * y;
        if (d <= outer && d > inner) {
          this.ctx.fillRect(this.ox + Math.round(cx + x), this.oy + Math.round(cy + y), 1, 1);
        }
      }
    }
  }

  /** Bresenham line. */
  line(color: string, x0: number, y0: number, x1: number, y1: number): void {
    let x = Math.round(x0);
    let y = Math.round(y0);
    const tx = Math.round(x1);
    const ty = Math.round(y1);
    const dx = Math.abs(tx - x);
    const dy = -Math.abs(ty - y);
    const sx = x < tx ? 1 : -1;
    const sy = y < ty ? 1 : -1;
    let err = dx + dy;
    for (;;) {
      this.pixel(color, x, y);
      if (x === tx && y === ty) break;
      const e2 = 2 * err;
      if (e2 >= dy) {
        err += dy;
        x += sx;
      }
      if (e2 <= dx) {
        err += dx;
        y += sy;
      }
    }
  }
}
