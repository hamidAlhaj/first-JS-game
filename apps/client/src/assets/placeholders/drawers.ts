import type { PlaceholderKind } from '../manifest';
import type { Painter } from './Painter';

/**
 * The only PIXEL placeholder left: Gravemaw's fallback (his real sprite normally loads).
 * Everything else is HD (hdDrawers.ts, rigs/). Palette order is defined per entry in manifest.ts.
 */
export type Drawer = (p: Painter, frame: number) => void;

const boss: Drawer = (p) => {
  const [o, iron, rust, furnace, moss] = [p.c(0), p.c(1), p.c(2), p.c(3), p.c(4)];
  // legs
  p.outlinedRect(o, iron, 13, 36, 8, 11);
  p.outlinedRect(o, iron, 27, 36, 8, 11);
  // torso
  p.outlinedRect(o, iron, 9, 14, 30, 24);
  p.rect(rust, 9, 30, 30, 4);
  p.rect(rust, 11, 16, 4, 3);
  // arms with chain bands
  p.outlinedRect(o, iron, 2, 16, 6, 20);
  p.outlinedRect(o, iron, 40, 16, 6, 20);
  for (let y = 19; y < 36; y += 4) {
    p.rect('#b0b0b0', 2, y, 6, 1);
    p.rect('#b0b0b0', 40, y, 6, 1);
  }
  // mossy shoulders
  p.ellipse(moss, 8, 14, 6, 3);
  p.ellipse(moss, 40, 14, 6, 3);
  // head
  p.outlinedRect(o, iron, 17, 4, 14, 10);
  p.rect(furnace, 24, 8, 2, 2);
  p.rect(furnace, 28, 8, 2, 2);
  // chest furnace
  p.outlinedRect(o, '#1a1a1a', 18, 20, 12, 9);
  p.rect(furnace, 20, 22, 8, 5);
  p.rect('#d6ffe0', 22, 23, 4, 2);
};


export const DRAWERS: Record<PlaceholderKind, Drawer> = {
  boss,
};
