import type { PlaceholderKind } from '../manifest';
import type { Painter } from './Painter';

/**
 * PIXEL placeholder drawings that remain: Gravemaw's fallback (his real sprite normally loads) and
 * the Ice / Lava tilesets (locked levels). Everything in the Forest is HD (hdDrawers.ts, rigs/). Palette order is defined per entry in manifest.ts.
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


type TileStyle = 'crypt' | 'ice' | 'forge';

/**
 * Tileset: one 16x16 tile per frame — floor, floorAlt, wall, wallTop, hazard, barrier.
 * Palette: [floor, floorAlt, wall, wallTop, hazard, barrier, accent, hazardDark].
 * Style per level (GAME_DESIGN palettes): crypt = grey stone + green moss,
 * ice = icy blue + white frost, forge = dark red stone + orange lava cracks.
 */
function tilesetDrawer(style: TileStyle): Drawer {
  return (p, frame) => {
    const base = p.c(frame);
    const accent = p.c(6);
    const hazardDark = p.c(7);
    const s = p.width;
    p.rect(base, 0, 0, s, s);
    switch (frame) {
      case 0:
      case 1: // floor: stone seams
        p.rect('rgba(0,0,0,0.18)', 0, 0, s, 1);
        p.rect('rgba(0,0,0,0.18)', 0, 0, 1, s);
        p.rect('rgba(255,255,255,0.06)', 1, 1, s - 1, 1);
        if (frame === 1) {
          if (style === 'crypt') {
            // moss tufts
            p.rect(accent, 3, 10, 4, 2);
            p.rect(accent, 4, 9, 2, 1);
            p.rect(accent, 10, 4, 3, 2);
          } else if (style === 'ice') {
            // frost glints
            p.rect(accent, 4, 5, 3, 1);
            p.rect(accent, 5, 4, 1, 3);
            p.rect(accent, 11, 11, 2, 1);
          } else {
            // glowing cracks
            p.line(accent, 2, 4, 6, 8);
            p.line(accent, 6, 8, 5, 12);
            p.line(accent, 6, 8, 11, 9);
          }
        }
        break;
      case 2: // wall: bricks
        for (let row = 0; row < 4; row++) {
          p.rect('rgba(0,0,0,0.35)', 0, row * 4 + 3, s, 1);
          const off = row % 2 === 0 ? 0 : 4;
          for (let x = off; x < s; x += 8) p.rect('rgba(0,0,0,0.35)', x, row * 4, 1, 3);
        }
        if (style === 'crypt') p.rect(accent, 0, 15, 5, 1); // moss creeping on the bricks
        if (style === 'ice') p.rect(accent, 0, 0, s, 1); // snow on the ledge
        break;
      case 3: // wall top
        p.rect('rgba(255,255,255,0.15)', 0, 0, s, 2);
        p.rect('rgba(0,0,0,0.35)', 0, s - 2, s, 2);
        break;
      case 4: // hazard: moss (unused) / ice sheet / lava
        if (style === 'ice') {
          p.rect('rgba(255,255,255,0.55)', 2, 3, 6, 1);
          p.rect('rgba(255,255,255,0.55)', 3, 4, 2, 1);
          p.rect('rgba(255,255,255,0.4)', 9, 10, 5, 1);
          p.rect(hazardDark, 0, s - 1, s, 1);
        } else if (style === 'forge') {
          // molten: dark crust islands on bright lava
          p.rect(hazardDark, 1, 2, 5, 3);
          p.rect(hazardDark, 9, 7, 5, 4);
          p.rect(hazardDark, 3, 11, 3, 3);
          p.rect('#ffe08a', 7, 3, 2, 1);
          p.rect('#ffe08a', 12, 13, 2, 1);
        } else {
          p.rect('rgba(255,255,255,0.25)', 3, 3, 4, 2);
          p.rect('rgba(0,0,0,0.2)', 6, 12, 3, 1);
        }
        break;
      case 5: // barrier (closed door)
        p.rect('rgba(0,0,0,0.4)', 0, 0, s, s);
        for (let x = 2; x < s; x += 4) p.rect(base, x, 1, 2, s - 2);
        break;
    }
  };
}

export const DRAWERS: Record<PlaceholderKind, Drawer> = {
  boss,
  tilesetIce: tilesetDrawer('ice'),
  tilesetForge: tilesetDrawer('forge'),
};
